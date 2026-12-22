import test from "node:test";
import assert from "node:assert/strict";
import { login } from "../lib/service";
test("recovery requires a connected account and keeps the reset flow separate from login", async (t) => {
  delete process.env.DATABASE_URL;
  delete process.env.CENTER_GATEWAY_KEY;
  process.env.DATA_PATH = "memory://";
  const request = { action: "forgot", email: "test@example.test" };
  await assert.rejects(login(request), /Supabase/);
  process.env.SITE_URL = "https://example.test/Detski";
  process.env.SUPABASE_URL = "https://example.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "test";
  process.env.CENTER_GATEWAY_KEY = "test";
  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, init: RequestInit) => {
      const u = new URL(String(input));
      assert.equal(u.hostname, "example.test");
      calls.push(u.pathname);
      if (u.pathname === "/functions/v1/detski-center")
        return Response.json({ n: 1 });
      if (u.pathname === "/auth/v1/recover") {
        assert.ok(
          u.searchParams
            .get("redirect_to")
            ?.startsWith("https://example.test/Detski/profile/"),
        );
        assert.equal(
          JSON.parse(String(init.body)).code_challenge_method,
          "s256",
        );
        return Response.json({});
      }
      assert.equal(u.pathname, "/auth/v1/token");
      return Response.json({ message: "expired" }, { status: 400 });
    },
  );
  const result = await login(request);
  assert.ok("verifier" in result && result.verifier);
  assert.ok(!("session" in result));
  await assert.rejects(
    login({
      action: "recover",
      verifier: result.verifier,
      code: "expired",
      password: "example1234",
    }),
    /изтекъл/,
  );
  assert.ok(calls.includes("/auth/v1/token"));
});
