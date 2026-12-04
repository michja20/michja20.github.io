# Tacit, explained on one page

A single, self-contained HTML page that explains [Tacit](https://tacit.finance/): the Bitcoin metaprotocol with hidden amounts, the Ethereum confidential pool, zero-knowledge reflection between the two chains, the Tacit chain zk-rollup, TAC, cBTC, and exactly what is hidden versus public.

Built for [poidh bounty #1578: "Build the Definitive One-Page Tacit Explainer"](https://poidh.xyz/base/bounty/1578). This is an independent project, not affiliated with Tacit. Content last verified **2026-12-03**.

## Files

| File | What |
| --- | --- |
| `index.html` | The whole site, with inline CSS and a few lines of inline JS. No external fonts, scripts, CDNs or trackers. Works from `file://`. |
| `og-image.png` | 1200×630 Open Graph image referencing bounty #1578. |
| `og-source.html` | HTML source the OG image was rendered from (Playwright/Chromium screenshot). |
| `screenshot-claim.png` | 1200×800 screenshot of the page, for the poidh claim. |

To view it, open `index.html` in a browser. To host it, serve the folder from any static host (GitHub Pages, IPFS, etc.).

**Before deploying:** change `og:image` / `twitter:image` in `index.html` to the absolute URL of `og-image.png` (for example `https://<your-host>/og-image.png`). Most social crawlers ignore relative OG image paths.

## Sources prioritized

1. **SPEC.md** (normative): https://github.com/z0r0z/tacit/blob/main/SPEC.md. Used for the envelope format, cryptography, three-layer model, and the hidden/public/trusted lists (§11).
2. **Whitepaper v1**: https://tacit.finance/tacit-v1.pdf. Used for design rationale, reflection, DeFi, gasless ops, trust and limits (§10), and covenants.
3. **Repo README and docs**: https://github.com/z0r0z/tacit, `docs/DEPLOYMENTS.md` (every contract address on the page is copied from here), and `docs/TACIT-BLOCKS.md` (the Tacit chain spec).
4. **Project app docs**: https://tacit.finance/docs/chain/, for Tacit chain fees, public/hidden at the edges, and the trust table.
5. **Secondary** (context only, labelled on the page): Bankless and DNZN research.

The repo's main branch was at commit `46f5b57f` when it was read.

Statements found only on marketing pages or secondary articles are tagged **project claim** on the page. Examples: "14,000+ wallets airdropped, no sale or VC" and the "Stage 2" rollup framing. Where sources disagree, the page says so. For example, the whitepaper gives the ops multisig as 2-of-4, while the current README says 2-of-5.

## Design choices

- **One page, progressive depth.** A four-card TL;DR, then four layer cards, then detail sections. Lists you don't need on a first read sit in `<details>` expanders.
- **Hand-made SVG architecture diagram** with a 5-step flow (issue → reflect → DeFi → Tacit chain → back to Bitcoin). The buttons highlight the relevant parts and show a plain-language caption.
- **Colour = layer**, used consistently: orange for Bitcoin, purple for the Ethereum pool, green for zk reflection, pink for the Tacit chain.
- **Hidden-vs-public table per layer**, including the often-missed points: what the prover sees, and why edge amounts can link deposits to withdrawals.
- **Every technical claim has an inline source chip** that jumps to the source list.
- **An honest limits section** taken from the project's own stated limits, plus the trust list.
- No build step, no dependencies, prints cleanly, and works on mobile (the diagram scrolls horizontally on small screens).

## License

MIT, see `LICENSE`. Facts and quotations about Tacit belong to their respective sources.
