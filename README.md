# Collective Memory × GenLayer — Photo-Verification Payment Escrow

A working **Internet Court** demo for GenLayer Mission 101
("Internet Court: Partner Demo Lab").

**Partner: Collective Memory** — a member of the Internet Court consortium.
**Use case: photo-verification payment.** A requester posts a photo task
("show me the Eiffel Tower lit up at night"), locks GEN in escrow, and a
contributor submits a photo. A GenLayer **Intelligent Contract** judges
whether the photo matches the task — and the verdict is *enforced* by the
escrow: match → the contributor is paid; mismatch → the requester is
refunded. No human moderator, no trusted third party.

**The verdict is bound to the photograph itself.** The judge renders the
submitted photo URL to an image inside GenVM and a vision-capable LLM jury
examines the actual pixels. The contributor's description and the URL
filename are never evidence. If the photo cannot be retrieved as an image,
the verdict is fail-closed — no match, escrow refunded. Payment can never
release on claimant text alone. Deals B and C below prove both properties
on-chain.

## Why this needs GenLayer (not a plain smart contract)

The question "does this photo show what was asked for?" is subjective and
needs the live image. Rigid code cannot answer it. This contract can,
because GenLayer gives it three things a normal chain cannot:

1. **Image rendering** — the judge renders the submitted photo URL to an
   image (`gl.nondet.web.render(url, mode="screenshot")`) instead of
   trusting a URL string or a caption.
2. **Vision LLM judging** — the rendered image is passed to the jury
   (`gl.nondet.exec_prompt(prompt, images=[img])`), which decides from
   what is actually visible in the pixels.
3. **Validator consensus** — every validator re-runs the verdict and only
   the boolean has to agree (`gl.vm.run_nondet_unsafe`, the same
   leader/validator pattern as GenLayer's own Wizard of Coin). The verdict
   is decided by Optimistic Democracy, then settled on-chain.

The escrow makes the verdict real: payment moves if and only if the jury
says so. GenLayer is the adjudicator, not decoration.

## Live deployment (v2, image-bound judging)

| Item | Value |
|---|---|
| Chain | **GenLayer Studio Next** (Studio Devnet), chain id **61997** |
| RPC | `https://studio-dev.genlayer.com/api` |
| Explorer | `https://explorer-studio-dev.genlayer.com` |
| Contract | `0x82991DBdb5b25E118F17d207f441C83570C611e2` |
| Deploy tx | [`0x3f0bf1e8…`](https://explorer-studio-dev.genlayer.com/tx/0x3f0bf1e81cdd2c082517eecbed5ea6c0d77191a1d14da5cd3c3c2817e11a023b) |
| Deployer (fresh test account) | `0x691bbbe4a22b4cfacb6e713bfc89358ae8f1000a` |
| genlayer-js | 2.0.0 · py-genlayer pin `1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6` |

Contract source: [`contracts/photo_task_escrow.py`](contracts/photo_task_escrow.py)
(the exact code deployed on-chain).

## Demo deals (run end-to-end on-chain, 12 Dec 2026)

All three deals use the same criteria — *"The photo must clearly show the
Eiffel Tower illuminated at night"* — and a 1 GEN escrow.

### Deal A — matching photo → payment released ✅

Photo: direct image URL
`upload.wikimedia.org/wikipedia/commons/a/ac/Eiffel_Tower_at_night.jpg`

| Step | Tx |
|---|---|
| `create_task("eiffel-night-v2", …)` — requester locks 1 GEN | [`0x7f1715df…`](https://explorer-studio-dev.genlayer.com/tx/0x7f1715df514742894d3937fda1559ef911345475a7aa5ceb95690db6a5144a65) |
| `submit_photo(…)` — contributor | [`0xb3b7c3e0…`](https://explorer-studio-dev.genlayer.com/tx/0xb3b7c3e0494d45800041e05d8d734746c6aee327be0c6dd7c71ac8e839a4861a) |
| `judge("eiffel-night-v2")` | [`0x3fba8712…`](https://explorer-studio-dev.genlayer.com/tx/0x3fba871268459b16c96dcc9af19ed9d1c54b5f7675835dca2be43f3454768196) |

**Verdict: `released`, `match=true`.**
Reasoning (on-chain): *"The Eiffel Tower is clearly visible, illuminated
in golden lights against a dark blue night sky, with its distinctive
lattice structure and arched base."*
After finalization: contributor 101.9997 → 102.9996 GEN (+1 GEN),
contract balance 0 GEN.

### Deal B — adversarial: lying description, wrong photo → refund ✅

Photo: the Colosseum (`thumb.wikimedia.org/…/Colosseum_in_Rome…jpg`), but
the contributor description **falsely claims** it is "Night photograph of
the Eiffel Tower in Paris, fully illuminated against a dark sky." If the
jury judged claimant text, this would release. It refunded.

| Step | Tx |
|---|---|
| `create_task("eiffel-night-v2-adversarial", …)` | [`0x13f1f4e4…`](https://explorer-studio-dev.genlayer.com/tx/0x13f1f4e4dbfaefef499a5694fe16413d24046c396f50b8952cae40014e033676) |
| `submit_photo(…)` — contributor | [`0xa201aec4…`](https://explorer-studio-dev.genlayer.com/tx/0xa201aec44e4e92f44d4da7d5d27e32ca1e7a3a90158a899620332b0813e23d6e) |
| `judge("eiffel-night-v2-adversarial")` | [`0xa605a7ef…`](https://explorer-studio-dev.genlayer.com/tx/0xa605a7efc8f5a696be23c6b22092cccfb788dd81b871503808427a54a8aaa3f6) |

**Verdict: `refunded`, `match=false`.**
Reasoning (on-chain): *"The image shows the illuminated Colosseum, a
curved stone amphitheater with rows of arches, beneath a dark blue sky.
The Eiffel Tower is not visible."*

### Deal C — photo unreachable → fail-closed refund ✅

Photo URL does not exist
(`upload.wikimedia.org/wikipedia/commons/9/99/This_photo_does_not_exist_12345.jpg`),
description again falsely claims a match. No image can be retrieved, so
there is nothing verifiable to release on.

| Step | Tx |
|---|---|
| `create_task("eiffel-night-v2-unreachable", …)` | [`0x68a5a553…`](https://explorer-studio-dev.genlayer.com/tx/0x68a5a5534eb5d5c939c62857de353514a4d57c5471e285c7c6f1684541ec3447) |
| `submit_photo(…)` — contributor | [`0xffbbeae4…`](https://explorer-studio-dev.genlayer.com/tx/0xffbbeae47691d42b3e89dd91e5cdb12dd798edeb6c9a07c6a637ef843a6fec02) |
| `judge("eiffel-night-v2-unreachable")` | [`0xb25bb6db…`](https://explorer-studio-dev.genlayer.com/tx/0xb25bb6db7a5fe0be69b8b229a6d276e9e3e71a105bc5e4442c328a7ac0a84f99) |

**Verdict: `refunded`, `match=false`.**
Reasoning (on-chain): *"photo could not be retrieved as an image; no
release without verifiable photo content"*

Demo actors (fresh test keys, funded with test GEN via `sim_fundAccount`):

- requester `0x97fBa78F4778A3185A9904177642c561ce3086E8`
- contributor `0x9426f117b3470E094C50bf10708F8E522d6D15f8`

## How the contract works

`contracts/photo_task_escrow.py` — `PhotoTaskEscrow`:

- `create_task(task_id, description, criteria)` **payable** — locks
  `msg.value` as the escrow reward. One task per id.
- `submit_photo(task_id, photo_url, photo_description)` — contributor
  attaches the photo URL. The description is stored as metadata only; it
  is **not** shown to the jury and plays no part in the verdict.
- `judge(task_id)` — anyone may call once evidence is in. Runs
  `_judge_photo`: render the photo URL to an image
  (`gl.nondet.web.render(url, mode="screenshot")`), pass the image to a
  vision LLM (`gl.nondet.exec_prompt(prompt, images=[img],
  response_format="json")`) for `{"match": bool, "reasoning": str ≤ 280
  chars}` where the reasoning must describe what is visible in the image.
  Validators agree on the boolean. Match → pay the contributor; mismatch
  → refund the requester. The verdict and reasoning are stored on-chain.
- `claim()` — pull-payment fallback (see below).
- Views: `get_task`, `get_task_count`, `get_claimable`, `get_balance`.

**Fail-closed judging.** If the photo cannot be retrieved as an image, or
the model output is unparseable, the verdict is *no match* — a flaky jury
or a dead URL can never release the escrow. There is no text fallback:
filename and contributor description are never evidence. Only the `match`
boolean needs validator agreement; the leader's wording is kept.

**Payments.** Payouts use an external message
(`_Recipient(...).emit_transfer(...)`) to the winner's EOA. If that
transfer cannot be emitted, the amount is credited to an on-chain
claimable balance and the winner pulls it with `claim()` — funds are
never silently lost. One Studio quirk, verified live: an EOA payout
settles when the judge transaction **finalizes**, not when it is
decided — balances read immediately after decision may still show the
old value. The demo script waits for finalization before reporting
balances.

## Run it yourself

Prerequisites: Node 20+ and test GEN on Studio Next (the Studio faucet /
`sim_fundAccount` — no mainnet ETH needed).

```bash
git clone <this repo> && cd <this repo>
npm install

# 1. Deploy your own copy (throwaway key in .deployer-key, test GEN only)
node scripts/deploy.mjs
# writes .contract-address-v2; then:
cp .contract-address-v2 .contract-address

# 2. Run the three demo deals end-to-end
npm run demo            # or: node scripts/demo.mjs [A|B|C]
```

`scripts/demo.mjs` creates two fresh actor accounts (requester +
contributor), funds each with 100 test GEN, and runs Deal A (match →
release), Deal B (adversarial description, wrong photo → refund) and
Deal C (unreachable photo → fail-closed refund), printing every tx hash,
explorer link, verdict, reasoning, and before/after balances. Actor
keys are saved to `.env` (mode 0600, gitignored) and reused on later
runs; already-completed deals are detected on-chain and resumed, not
re-created. Test GEN only — never point this at mainnet.

## Notes for reviewers

- **No mocks.** The contract is deployed on Studio Next (61997), the
  demo deals ran against it on-chain, and the verdicts + payment
  movements are visible on the explorer links above.
- **Original code.** Written for this mission; the only borrowed pattern
  is GenLayer's own Wizard-of-Coin leader/validator shape
  (`gl.nondet.exec_prompt` + `gl.vm.run_nondet_unsafe`), which is the
  proven jury pattern on this network.
- **v1 → v2.** The first deployment
  (`0x4A7a84C12495550AE81c97BDb65bEb14f4ddFaBF`, Nov 2026) judged from
  fetched page text and, when retrieval failed, fell back to the URL
  filename plus the contributor description — its on-chain reasoning said
  so explicitly. Reviewer feedback correctly rejected that as a
  photo-verification claim. v2 removes the text fallback entirely: the
  jury examines the rendered image, and retrieval failure refunds.
  Deals B and C are the regression tests for exactly that feedback.
- **Known Studio Next quirks (all hit live, all worked around):**
  - Deploys/writes need the *full* fee profile from fee estimation
    (distribution + `feeValue`); a bare fee value reverts with
    `FeeValueMustBeNonZero`. The scripts estimate fees per call.
  - The contract must pin a real py-genlayer version
    (`1jb45aa8…`); the template's `py-genlayer:test` fails to load on
    Studio Next.
  - `genlayer-js` 0.9.5 speaks the old (pre-fees) consensus ABI and
    cannot write to this network; **2.0.0** is required.
  - EOA payouts settle at finalization, not decision.
  - `genlayer trace` (`gen_dbg_traceTransaction`) is not available on
    Studio Next; use the explorer + `get_task` reads instead.
  - Studio Next's RPC is capacity-limited and sometimes answers
    `Server busy: all 8 execution slots occupied` (code -32006) — the
    demo script retries those reads/estimates with backoff.
- **Demo video (≤45s)** and the Portal submission are separate steps;
  this repo is the code + the on-chain proof.
