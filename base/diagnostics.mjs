// Do not execute the caller, resolve environment variables or print option values.
const targets = [{ name: "baseAdapter", from: "@absolutejs/onchain-base" }];
function inspectOnchainBase(r, { absent, unknown }) {
  const { get, errors, warnings, pending, call } = r;
  const arg = call.argumentLiteral(0);
  if ((arg !== absent && arg !== unknown) || call.argumentCallback(0) === true)
    errors.add("Pass a BaseConfig object");
  r.callback("fetch", true);
  for (const key of ["rpcUrl", "paymasterUrl"]) {
    r.endpoint(key);
    if (r.structured(key)) errors.add("Supply a URL string for " + key);
  }
  for (const key of ["attesterPrivateKey", "githubToken"]) {
    r.optionalText(key);
    const value = get(key);
    if (r.structured(key) || (typeof value === "string" && /\s/.test(value)))
      errors.add("Supply " + key + " without whitespace");
    if (typeof value === "string")
      warnings.add("Keep " + key + " out of source");
  }
  const address = get("contract");
  if (address === unknown && !r.structured("contract")) pending.add("contract");
  else if (
    address !== absent &&
    (typeof address !== "string" ||
      !/^0x[0-9a-fA-F]{40}$/.test(address) ||
      /^0x0{40}$/.test(address))
  )
    errors.add("Supply a nonzero 20-byte contract address with a 0x prefix");
  if (
    r.prod ||
    ["rpcUrl", "contract", "attesterPrivateKey", "paymasterUrl"].some(
      (key) => get(key) !== absent && get(key) !== unknown,
    )
  )
    warnings.add(
      "Base only checks GitHub lookup status. Chain settings cannot enable wallets, signing, reads or minting",
    );
}
export default {
  contract: 1,
  check(context) {
    if (!context.reviewSource)
      return [
        {
          id: "source",
          label: "onchain-base diagnostics",
          status: "skip",
          detail: "Use Doctor 0.147.0 or later for package source checks.",
        },
      ];
    return context.reviewSource(targets, inspectOnchainBase);
  },
};
