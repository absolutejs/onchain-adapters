import { defineImplementation, defineManifest } from "@absolutejs/manifest";
import { Type } from "typebox";
import type { BaseConfig } from "./index";

export const manifest = defineManifest<BaseConfig>()({
  contract: 1,
  identity: {
    accent: "#0052ff",
    category: "web3",
    description:
      "Base adapter scaffold for GitHub commit lookups. Wallets, signing, chain reads, minting and randomness are unavailable.",
    docsUrl: "https://github.com/absolutejs/onchain-adapters/tree/main/base",
    name: "@absolutejs/onchain-base",
    tagline: "Check GitHub commit lookup outcomes.",
  },
  implements: [
    defineImplementation<BaseConfig>()({
      contract: "onchain/adapters",
      factory: "baseAdapter",
      from: "@absolutejs/onchain-base",
      requires: {
        env: [
          {
            description:
              "GitHub token used when verifying commit facts — raises rate limits and allows private-repo facts",
            docsUrl: "https://github.com/settings/tokens",
            example: "ghp_xxxxxxxxx",
            key: "GITHUB_TOKEN",
            optional: true,
            secret: true,
          },
        ],
      },
      settings: Type.Object({
        contract: Type.Optional(
          Type.String({
            description:
              "Reserved for compatibility. The scaffold does not use this address.",
            examples: ["0x0000000000000000000000000000000000000000"],
            title: "Collectible contract address",
          }),
        ),
      }),
      title: "Base (L2)",
      wiring: {
        code: "baseAdapter({ githubToken: ${env.GITHUB_TOKEN}, ...${settings} })",
        imports: [
          { from: "@absolutejs/onchain-base", names: ["baseAdapter"] },
        ],
      },
    }),
  ],
  settings: Type.Object({}),
  wiring: [],
});
