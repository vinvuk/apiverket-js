import test from "node:test";
import assert from "node:assert/strict";
import { ApiverketClient, ApiverketError, SANDBOX_API_KEY } from "../dist/index.js";

test("defaults to sk_test_demo and normalizes Swedish org numbers", async () => {
  let seenUrl = "";
  let seenAuth = "";
  const client = new ApiverketClient({
    apiKey: SANDBOX_API_KEY,
    fetch: async (input, init) => {
      seenUrl = String(input);
      seenAuth = new Headers(init?.headers).get("authorization") ?? "";
      return new Response(
        JSON.stringify({
          meta: { mode: "test", sources: [{ agency: "Bolagsverket" }] },
          data: { org_number: "5560125790", name: "Demo AB" },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    },
  });

  const res = await client.company("556012-5790");
  assert.equal(seenUrl, "https://apiverket.se/v1/companies/5560125790");
  assert.equal(seenAuth, "Bearer sk_test_demo");
  assert.equal(res.meta.mode, "test");
  assert.equal(res.data.name, "Demo AB");
});

test("encodes query parameters and omits nullish values", async () => {
  const urls = [];
  const client = new ApiverketClient({
    apiKey: SANDBOX_API_KEY,
    fetch: async (input) => {
      urls.push(String(input));
      return new Response(JSON.stringify({ meta: {}, data: {} }), { status: 200 });
    },
  });

  await client.electricityPrices("se3");
  await client.electricityPrices("se4", { date: "2026-12-08" });
  assert.deepEqual(urls, [
    "https://apiverket.se/v1/energy/electricity/SE3",
    "https://apiverket.se/v1/energy/electricity/SE4?date=2026-12-08",
  ]);
});

test("throws structured ApiverketError on non-2xx responses", async () => {
  const client = new ApiverketClient({
    apiKey: SANDBOX_API_KEY,
    fetch: async () =>
      new Response(
        JSON.stringify({
          error: {
            code: "rate_limit_exceeded",
            message: "Daily quota reached.",
            guidance: { action: "upgrade_plan" },
          },
        }),
        { status: 429 }
      ),
  });

  await assert.rejects(
    () => client.weather("stockholm"),
    (err) => {
      assert.ok(err instanceof ApiverketError);
      assert.equal(err.statusCode, 429);
      assert.equal(err.code, "rate_limit_exceeded");
      assert.deepEqual(err.guidance, { action: "upgrade_plan" });
      return true;
    }
  );
});
