# apiverket — Official TypeScript & JavaScript SDK for Swedish Public Data APIs

Zero-dependency TypeScript/JavaScript client for **[Apiverket](https://apiverket.se/en)** — one unified JSON REST API covering **46 Swedish public data sources (30+ government agencies and open registries, `280+` GET endpoints)** with preserved agency attribution (`meta.sources`).

Works across **Node.js 18+**, **Bun**, **Deno**, **Cloudflare Workers**, and modern edge runtimes using native `fetch`. Try every endpoint immediately without creating an account using the built-in sandbox key (`sk_test_demo`).

## Installation

```bash
npm install apiverket
```

## Quickstart (Works Out of the Box Without Signup)

```ts
import { ApiverketClient } from "apiverket";

// Reads process.env.APIVERKET_API_KEY if set, otherwise defaults to "sk_test_demo"
const client = new ApiverketClient();

// 1. Swedish company lookup (Bolagsverket & SCB Företagsregister)
const company = await client.company("556012-5790");
console.log(company.data, company.meta.sources);

// 2. Weather by Swedish city name (SMHI)
const weather = await client.weather("stockholm");
console.log(weather.data);

// 3. Hourly SE1–SE4 electricity spot prices
const se3 = await client.electricityPrices("SE3");
console.log(se3.data);

// 4. Call any of the 280+ documented endpoints directly
const elevation = await client.get("/v1/geo/elevation", {
  lat: 59.3293,
  lon: 18.0686,
});
console.log(elevation.data);
```

## Covered Swedish Public Data Sources & Government Agencies (46 Sources / 30+ Agencies)

| Agency / Source | TypeScript Call | Documentation |
| --- | --- | --- |
| **Bolagsverket & SCB Company Register** | `client.company("556012-5790")` / `client.searchCompanies("Volvo")` | [Bolagsverket API](https://apiverket.se/en/data-sources/bolagsverket) · [Guide](https://apiverket.se/guides/swedish-company-data-api) |
| **SMHI Weather, Warnings & Pollen** | `client.weather("stockholm")` / `client.get("/v1/pollen/forecast")` | [SMHI API](https://apiverket.se/en/data-sources/smhi) · [Guide](https://apiverket.se/guides/swedish-weather-api) |
| **SCB (Statistics Sweden)** | `client.population("0180")` / `client.cpi()` | [SCB API](https://apiverket.se/en/data-sources/scb) · [Guide](https://apiverket.se/guides/scb-statistics-api) |
| **Electricity Spot Prices (SE1–SE4) & Svenska kraftnät** | `client.electricityPrices("SE3")` / `client.powerGridStatus()` | [Electricity Prices API](https://apiverket.se/en/data-sources/elpriser) · [Guide](https://apiverket.se/guides/swedish-electricity-price-api) |
| **Trafikverket & Trafiklab** | `client.trainDepartures("Cst")` / `client.trafficIncidents()` | [Trafikverket API](https://apiverket.se/en/data-sources/trafikverket) · [Guide](https://apiverket.se/guides/trafikverket-train-traffic-api) |
| **Riksdagen & SFS Statutes** | `client.parliamentBills()` / `client.sfsLaws({ q: "2018:218" })` | [Riksdagen API](https://apiverket.se/en/data-sources/riksdagen) · [Guide](https://apiverket.se/guides/riksdagen-sfs-law-api) |
| **Sveriges riksbank** | `client.policyRates()` / `client.currency("EUR_SEK")` | [Riksbanken API](https://apiverket.se/en/data-sources/riksbanken) |
| **Skatteverket & EU VIES** | `client.get("/v1/tax/tables", { year: 2025 })` / `client.validateVat("SE556012579001")` | [Skatteverket API](https://apiverket.se/en/data-sources/skatteverket) · [EU VIES API](https://apiverket.se/en/data-sources/vies) |
| **Lantmäteriet** | `client.get("/v1/geo/elevation", { lat: 59.3293, lon: 18.0686 })` | [Lantmäteriet API](https://apiverket.se/en/data-sources/lantmateriet) |
| **Arbetsförmedlingen / JobTech** | `client.jobs("utvecklare", { municipality: "Stockholm" })` | [Arbetsförmedlingen API](https://apiverket.se/en/data-sources/arbetsformedlingen) |
| **Polisen & Brå** | `client.policeEvents({ location: "Stockholm" })` / `client.get("/v1/crime")` | [Polisen API](https://apiverket.se/en/data-sources/polisen) · [Brå API](https://apiverket.se/en/data-sources/bra) |
| **Kolada (290 Municipalities)** | `client.get("/v1/municipalities/0180/kpi/N01951")` | [Kolada API](https://apiverket.se/en/data-sources/kolada) |

Explore all **46 Swedish data sources** at [apiverket.se/en/data-sources](https://apiverket.se/en/data-sources) (Swedish: [apiverket.se/data-sources](https://apiverket.se/data-sources)) and the interactive OpenAPI 3.1 reference at [apiverket.se/docs](https://apiverket.se/docs).

## AI Assistants & Model Context Protocol (MCP)

Using Claude Desktop, Claude Code, Cursor, or VS Code? Connect the official MCP server alongside this SDK:

```bash
npx -y apiverket-mcp-server
```

Setup instructions: [apiverket.se/en/integrations/mcp](https://apiverket.se/en/integrations/mcp) · [github.com/vinvuk/apiverket-mcp](https://github.com/vinvuk/apiverket-mcp).

## License

MIT © Cuon Aktiebolag ([apiverket.se](https://apiverket.se/en))
