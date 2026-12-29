# @absolutejs/onchain-base

This Base adapter is a scaffold for [Onchain](https://github.com/absolutejs/onchain).
It checks a GitHub commit lookup's HTTP status. This does not prove authorship.
Wallet creation, signing, chain reads, minting and randomness remain unavailable
even with configuration. Use the local adapter for development.

```bash
bun add @absolutejs/onchain-base @absolutejs/onchain
```

```ts
import { createOnchain } from '@absolutejs/onchain';
import { baseAdapter } from '@absolutejs/onchain-base';

const onchain = createOnchain(baseAdapter());
```

See the [`@absolutejs/onchain` docs](https://github.com/absolutejs/onchain) for
the full provider-agnostic API. Part of
[`@absolutejs/onchain-adapters`](https://github.com/absolutejs/onchain-adapters).

## Health

With `@absolutejs/onchain` 0.2, `createOnchain` records every step of this
adapter for the `onchain_adapters` check in `@absolutejs/onchain/health`, keyed
`wallet:base`, `attest:base`, `mint:base` and `read:base`. Nothing to wire.

Each error says its kind in an `onchainFailure` property. A step that isn't
configured yet says `configuration`, which fails the check at once. The GitHub
fact check refuses to attest either way, but tells the two cases apart:
- GitHub saying the commit isn't there (404 or 422) is a refusal by the rules
  (`refused`), which isn't a failure.
- GitHub itself failing names why: `credentials` (401, check `githubToken`),
  `busy` (rate limited), `permission` (403), `down`, or `timeout`. The message
  says the fact "can't be checked" and carries no response body.

Pass `fetch` in `BaseConfig` to supply your own fetch (for tests or a proxy).
