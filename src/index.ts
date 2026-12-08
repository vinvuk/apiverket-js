export const SANDBOX_API_KEY = "sk_test_demo";
export const DEFAULT_BASE_URL = "https://apiverket.se";

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface ApiverketSourceMeta {
  name?: string;
  agency?: string;
  url?: string;
  license?: string;
  fetched_at?: string;
  cache_ttl?: number;
  freshness?: "live" | "cached" | string;
  [key: string]: unknown;
}

export interface ApiverketMeta {
  mode?: "test" | "live" | string;
  sources?: ApiverketSourceMeta[];
  warnings?: string[];
  [key: string]: unknown;
}

export interface ApiverketResponse<T = Record<string, unknown>> {
  data: T;
  meta: ApiverketMeta;
}

export interface ApiverketClientOptions {
  /**
   * Bearer API key. Defaults to `process.env.APIVERKET_API_KEY` (when running in Node)
   * or the zero-signup public sandbox key `"sk_test_demo"`.
   */
  apiKey?: string;
  /** Base API origin. Defaults to `"https://apiverket.se"`. */
  baseUrl?: string;
  /** Custom `fetch` implementation (defaults to global `fetch`). */
  fetch?: typeof globalThis.fetch;
  /** Request timeout in milliseconds (defaults to `15000`). */
  timeoutMs?: number;
}

export class ApiverketError extends Error {
  readonly statusCode: number;
  readonly code?: string;
  readonly guidance?: Record<string, unknown>;
  readonly body?: unknown;

  constructor(
    statusCode: number,
    message: string,
    options?: {
      code?: string;
      guidance?: Record<string, unknown>;
      body?: unknown;
    }
  ) {
    super(`HTTP ${statusCode}: ${message}`);
    this.name = "ApiverketError";
    this.statusCode = statusCode;
    this.code = options?.code;
    this.guidance = options?.guidance;
    this.body = options?.body;
  }
}

function defaultEnvApiKey(): string | undefined {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  return g.process?.env?.APIVERKET_API_KEY;
}

/**
 * Official zero-dependency TypeScript & JavaScript client for Apiverket (https://apiverket.se/en).
 * Works across Node.js 18+, Bun, Deno, Cloudflare Workers, and edge runtimes.
 */
export class ApiverketClient {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(options: ApiverketClientOptions = {}) {
    this.apiKey = (options.apiKey ?? defaultEnvApiKey() ?? SANDBOX_API_KEY).trim();
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.fetchImpl = options.fetch ?? globalThis.fetch;
  }

  /** Perform an authenticated GET request against any `/v1/...` Apiverket endpoint. */
  async get<T = Record<string, unknown>>(
    path: string,
    params?: QueryParams
  ): Promise<ApiverketResponse<T>> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      const text = await res.text();
      let parsed: unknown = undefined;
      try {
        parsed = text ? JSON.parse(text) : {};
      } catch {
        parsed = text;
      }

      if (!res.ok) {
        const errObj =
          parsed && typeof parsed === "object" && "error" in parsed
            ? ((parsed as { error?: Record<string, unknown> }).error ?? {})
            : {};
        const message =
          (typeof errObj.message === "string" && errObj.message) ||
          res.statusText ||
          "Apiverket request failed";
        throw new ApiverketError(res.status, message, {
          code: typeof errObj.code === "string" ? errObj.code : undefined,
          guidance:
            errObj.guidance && typeof errObj.guidance === "object"
              ? (errObj.guidance as Record<string, unknown>)
              : undefined,
          body: parsed,
        });
      }

      if (parsed && typeof parsed === "object" && "data" in parsed) {
        const obj = parsed as { data: T; meta?: ApiverketMeta };
        return { data: obj.data, meta: obj.meta ?? {} };
      }
      return { data: parsed as T, meta: {} };
    } finally {
      clearTimeout(timer);
    }
  }

  /** Look up a Swedish company by 10-digit organization number (Bolagsverket & SCB). */
  company<T = Record<string, unknown>>(organizationNumber: string) {
    const digits = organizationNumber.replace(/\D/g, "");
    if (!digits) throw new Error("organizationNumber must contain digits");
    return this.get<T>(`/v1/companies/${digits}`);
  }

  /** Search Swedish companies by name (`/v1/companies/search`). */
  searchCompanies<T = Record<string, unknown>>(query: string, params?: QueryParams) {
    return this.get<T>("/v1/companies/search", { q: query, ...params });
  }

  /** Validate a Swedish or EU VAT number via EU VIES (`/v1/vat/validate/{vatNumber}`). */
  validateVat<T = Record<string, unknown>>(vatNumber: string) {
    const cleaned = vatNumber.replace(/[\s-]+/g, "").toUpperCase();
    return this.get<T>(`/v1/vat/validate/${encodeURIComponent(cleaned)}`);
  }

  /** Fetch current weather and forecast from SMHI by Swedish city name. */
  weather<T = Record<string, unknown>>(city = "stockholm") {
    return this.get<T>(`/v1/weather/${encodeURIComponent(city.trim())}`);
  }

  /** Fetch hourly Swedish day-ahead electricity spot prices (`SE1`–`SE4`). */
  electricityPrices<T = Record<string, unknown>>(
    area: "SE1" | "SE2" | "SE3" | "SE4" | string = "SE3",
    params?: { date?: string }
  ) {
    return this.get<T>(
      `/v1/energy/electricity/${encodeURIComponent(area.trim().toUpperCase())}`,
      params
    );
  }

  /** Fetch live national transmission-grid status from Svenska kraftnät (`/v1/power-grid/status`). */
  powerGridStatus<T = Record<string, unknown>>() {
    return this.get<T>("/v1/power-grid/status");
  }

  /** Fetch official SCB population statistics for a 4-digit Swedish municipality code. */
  population<T = Record<string, unknown>>(municipalityCode = "0180") {
    return this.get<T>(`/v1/population/${encodeURIComponent(municipalityCode.trim())}`);
  }

  /** Fetch Consumer Price Index (CPI/KPI) inflation series from SCB (`/v1/prices/cpi`). */
  cpi<T = Record<string, unknown>>(params?: QueryParams) {
    return this.get<T>("/v1/prices/cpi", params);
  }

  /** Fetch Riksbank policy rate and interest-rate overview (`/v1/rates`). */
  policyRates<T = Record<string, unknown>>() {
    return this.get<T>("/v1/rates");
  }

  /** Fetch SEK exchange rate for a currency pair from Sveriges riksbank (`/v1/currencies/{pair}`). */
  currency<T = Record<string, unknown>>(pair = "EUR_SEK") {
    return this.get<T>(`/v1/currencies/${encodeURIComponent(pair.trim().toUpperCase())}`);
  }

  /** Fetch live train departures from Trafikverket by station signature (e.g. `Cst`, `G`, `M`). */
  trainDepartures<T = Record<string, unknown>>(stationSignature = "Cst", params?: QueryParams) {
    return this.get<T>(
      `/v1/transport/trains/${encodeURIComponent(stationSignature.trim())}`,
      params
    );
  }

  /** Fetch road traffic incidents and roadworks from Trafikverket Datex (`/v1/transport/traffic`). */
  trafficIncidents<T = Record<string, unknown>>(params?: QueryParams) {
    return this.get<T>("/v1/transport/traffic", params);
  }

  /** Search Swedish government bills (propositioner) from Sveriges riksdag. */
  parliamentBills<T = Record<string, unknown>>(params?: QueryParams) {
    return this.get<T>("/v1/parliament/bills", params);
  }

  /** Search the Swedish Code of Statutes (Svensk författningssamling, SFS). */
  sfsLaws<T = Record<string, unknown>>(params?: QueryParams) {
    return this.get<T>("/v1/parliament/sfs", params);
  }

  /** Fetch public incident notices from the Swedish Police Authority (`Polisen`). */
  policeEvents<T = Record<string, unknown>>(params?: QueryParams) {
    return this.get<T>("/v1/police/events", params);
  }

  /** Search active Swedish job postings from Arbetsförmedlingen Platsbanken. */
  jobs<T = Record<string, unknown>>(query: string, params?: QueryParams) {
    return this.get<T>("/v1/jobs/search", { q: query, ...params });
  }
}
