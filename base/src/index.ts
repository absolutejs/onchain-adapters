// Base adapter scaffold. Only GitHub lookup is implemented. Supplying
// configuration alone cannot enable the missing wallet or chain operations.
import type { Attestation, Attester, MintProvider, OnchainAdapters, RandomnessProvider, WalletProvider } from "@absolutejs/onchain/adapter-kit";

export type BaseConfig = {
  rpcUrl?: string;
  contract?: string;      // soulbound ERC-721 address
  attesterPrivateKey?: string;
  paymasterUrl?: string;
  githubToken?: string;   // optional, raises rate limits / allows private-repo facts
  fetch?: typeof globalThis.fetch;
};

// `onchainFailure` says what kind of failure an error is, for `@absolutejs/onchain/health`
// (0.2+): "refused" is the rules working, anything else counts against the adapter.
type FailureKind = "busy" | "configuration" | "credentials" | "down" | "permission" | "protocol" | "refused" | "timeout";
const failure = (kind: FailureKind, message: string, options?: ErrorOptions) =>
  Object.assign(new Error(message, options), { onchainFailure: kind });

const need = (what: string): never => { throw failure("configuration", `onchain-base: ${what} not configured — this adapter is a scaffold. Use the local adapter for development.`); };

// A successful commit lookup alone does not establish authorship.
// false only when GitHub says the commit isn't there (404, 422). When GitHub can't be
// asked (outage, timeout, rate limit, refused token) this throws: still no attestation,
// but the error says GitHub failed instead of that the commit doesn't exist.
const verifyGithubFact = async (fact: string, cfg: BaseConfig): Promise<boolean> => {
  const m = fact.match(/^github:commit:([a-z0-9-]+)\/([a-z0-9_.-]+)@([0-9a-f]{7,40})$/i);
  if (!m || m[2] === "." || m[2] === "..") return false;
  const [, owner, repo, sha] = m;
  const headers: Record<string, string> = { accept: "application/vnd.github+json" };
  if (cfg.githubToken) headers.authorization = `Bearer ${cfg.githubToken}`;
  let res: Response;
  try {
    res = await (cfg.fetch ?? fetch)(`https://api.github.com/repos/${owner}/${repo}/commits/${sha}`, { headers, signal: AbortSignal.timeout(8000) });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw failure(timedOut ? "timeout" : "down", `onchain-base: GitHub ${timedOut ? "didn't answer in time" : "can't be reached"}, so the fact can't be checked — refusing to attest`, { cause: error });
  }
  void res.body?.cancel().catch(() => {});
  if (res.status === 200) return true;   // (production: also assert the commit author == the claiming identity)
  if (res.status === 404 || res.status === 422) return false;
  const kind: FailureKind =
    res.status === 401 ? "credentials"
    : res.status === 429 || (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") ? "busy"
    : res.status === 403 ? "permission"
    : res.status >= 500 ? "down"
    : "protocol";
  throw failure(kind, `onchain-base: GitHub answered HTTP ${res.status}, so the fact can't be checked — refusing to attest`);
};

export const baseAdapter = (cfg: BaseConfig = {}): OnchainAdapters => {
  const wallet: WalletProvider = {
    id: "base",
    ensureWallet: async () => need("embedded wallet provider (Coinbase Smart Wallet / Privy)"),
    addressFor: async () => null
  };
  const attester: Attester = {
    id: "base",
    attest: async (input) => {
      if (!(await verifyGithubFact(input.fact, cfg))) throw failure("refused", "onchain-base: fact could not be verified against GitHub — refusing to attest");
      return need("attester signer key (sign the verified attestation)") as unknown as Attestation;
    },
    verify: async () => need("on-chain attestation verification")
  };
  const mint: MintProvider = {
    id: "base",
    mint: async () => need("gasless soulbound mint (ERC-4337 paymaster + ERC-5484 contract)"),
    ownerOf: async () => need("contract read"),
    isSeedUsed: async () => need("contract read (usedSeed mapping)"),
    ownedBy: async () => need("contract/indexer read")
  };
  const randomness: RandomnessProvider = {
    id: "base",
    random: async () => need("Chainlink VRF")
  };
  return { wallet, attester, mint, randomness };
};
