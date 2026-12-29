import { expect, test } from "bun:test";
import { baseAdapter } from "../src/index";

const input = { subject: "0xabc", seed: "s", fact: "github:commit:acme/app@abc1234", archetype: "crate", issuedAt: 1 };
const answering = (status: number, headers: Record<string, string> = {}) =>
  (async () => new Response("PRIVATE body", { status, headers })) as unknown as typeof fetch;
const throwing = (error: Error) =>
  (async () => {
    throw error;
  }) as unknown as typeof fetch;
const attest = (fetch: typeof globalThis.fetch) => baseAdapter({ fetch }).attester.attest(input);

test("a commit GitHub says isn't there is a refusal", async () => {
  for (const status of [404, 422])
    await expect(attest(answering(status))).rejects.toMatchObject({
      onchainFailure: "refused",
      message: "onchain-base: fact could not be verified against GitHub — refusing to attest",
    });
});

test("GitHub failing is said as such, never as a missing commit", async () => {
  const cases: [typeof fetch, string][] = [
    [answering(401), "credentials"],
    [answering(403, { "x-ratelimit-remaining": "0" }), "busy"],
    [answering(429), "busy"],
    [answering(403), "permission"],
    [answering(503), "down"],
    [throwing(new TypeError("fetch failed")), "down"],
    [throwing(new DOMException("timed out", "TimeoutError")), "timeout"],
  ];
  for (const [fetch, kind] of cases) {
    const error = await attest(fetch).then(() => undefined, (thrown: unknown) => thrown);
    expect(error).toMatchObject({ onchainFailure: kind });
    expect(String(error)).toContain("can't be checked — refusing to attest");
    expect(String(error)).not.toContain("PRIVATE");
  }
});

test("a verified commit goes on to signing, which isn't configured", async () => {
  await expect(attest(answering(200))).rejects.toMatchObject({ onchainFailure: "configuration" });
});

test("unsupported success statuses do not establish a commit lookup", async () => {
  for (const status of [202, 204, 206]) {
    const fetcher = (async () => new Response(null, { status })) as unknown as typeof fetch;
    await expect(attest(fetcher)).rejects.toMatchObject({ onchainFailure: "protocol" });
  }
});

test("malformed repository coordinates are refused before lookup", async () => {
  let calls = 0;
  const fetcher = (async () => { calls++; return new Response(null, { status: 404 }); }) as unknown as typeof fetch;
  for (const path of ["acme/extra/app", "acme/app name", "acme/.", "acme/..", "bad owner/app"])
    await expect(baseAdapter({ fetch: fetcher }).attester.attest({ ...input, fact: "github:commit:" + path + "@abc1234" }))
      .rejects.toMatchObject({ onchainFailure: "refused" });
  expect(calls).toBe(0);
});
