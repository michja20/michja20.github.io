# Public Trust Ledger — American Political Corruption Tracker

An open, source-linked database of **reported** corruption, conflicts of interest and abuses of power involving Donald Trump, his administration and Republican officials, from **Jan 20, 2025** onward. Built as an entry for [poidh.xyz bounty #1577](https://poidh.xyz/base/bounty/1577).

- **43 records**, **86 source links** (court opinions, GAO decisions, OGE disclosures, DOJ clemency warrants, the Federal Register, CRS reports, congressional letters, and reporting from AP, Reuters, NYT, WaPo, Bloomberg Government, NPR, PolitiFact and others). ProPublica, POGO and Heather Cox Richardson's *Letters from an American* are named by the bounty and are good next sources to add; no record currently cites them directly.
- Every record carries exactly one **status label** (see below) and at least one link to the original source.
- Static site: open `index.html` directly (works from `file://`) or host the folder on any static host. No build step, no external scripts/fonts, no tracking, no network calls.

## Features

| View | What it does |
|---|---|
| **Explore** | Full-text search (titles, summaries, people, orgs, outlets), filters by status / category / year, sortable table or card view, dashboard counts by status |
| **Record panel** | Summary, status definition, reported response/denial, sourced amount with from → to, everyone named, and the original sources with outlet, date and link |
| **Timeline** | Month-by-month chronology of the filtered records, colour-coded by status |
| **Network** | Hand-rolled SVG force layout of people and organizations that appear in the same records; hover to highlight, click for a profile |
| **Follow the money** | Log-scale bars of dollar figures *stated in a cited source*, with what the figure measures and the direction of flow (figures are not additive) |
| **Profiles** | Per-person / per-organization pages: records, status mix, sourced amounts, co-appearing entities, outlets cited |
| **Sources & credit** | Every outlet and public body, every link, and which record cites it |
| **About** | Methodology, status taxonomy, limitations, licence, bounty link |
| **Downloads** | `data/records.json` and `data/records.csv` from the header |

## Status taxonomy

| Status | Meaning |
|---|---|
| **Allegation (reported)** | Claims reported by credible journalists, whistleblowers or officials, not established by an official finding (including reported motives or links between events). |
| **Documented fact (public record)** | The core event is shown by a primary record (EO, clemency warrant, disclosure, filing, press release) or consistent reporting by multiple established outlets. Does not imply wrongdoing. |
| **Ongoing investigation/litigation** | An open lawsuit, IG review, congressional or judicial inquiry with no final resolution. |
| **Official finding/ruling** | A court, GAO, inspector general or watchdog made a formal finding. May still be appealed. |

Statuses are assigned conservatively; when in doubt, the lower level is used. The status describes the record's *headline claim*; the summary separates what is documented from what is alleged.

## Methodology

1. **Collect** candidate events from investigative and wire reporting (cited so far: AP, Reuters, NYT, WaPo, Bloomberg Government, NPR, PolitiFact, Government Executive, E&E News and others) and watchdog work (CREW, Democracy Defenders Fund, Public Citizen), government sources (GAO, OGE, DOJ, Federal Register, courts, CRS) and congressional oversight documents.
2. **Verify** each record against at least one source the editor actually opened or saw at that exact URL. Prefer primary documents. Partisan congressional letters are labelled `congressional` and cited for what they document.
3. **Summarize** in 2–5 original sentences with neutral wording ("reported", "alleged", "found"); no article text is copied beyond a few words; denials/responses included where the source reports them.
4. **Label** with one status; record amounts and dates only to the precision a source gives (`YYYY`, `YYYY-MM` or `YYYY-MM-DD`).
5. **Validate and publish** with the scripts below.

This is a curated sample, not a complete catalogue, and it is **not an AI news summarizer**: records are individually written and checked against their sources. Some links point to syndicated or archived copies of paywalled articles; the original outlet is always credited.

## Data & update process

```
data/records.json   canonical dataset (edit this)
schema.json         JSON Schema for a record
data/records.csv    generated
data/data.js        generated mirror so the site works from file://
scripts/validate.mjs   checks required fields, status/category enums, URL & date formats, duplicate ids, >=1 source
scripts/build-csv.mjs  regenerates records.csv and data.js
```

```bash
node scripts/validate.mjs && node scripts/build-csv.mjs
```

Requires Node 18+; no dependencies. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add or correct a record. Updates are made through this reviewed process; there is no automatic scraping. A scheduled CI job could run the validator on every pull request once the repository is hosted.

## Attribution & licence

- Code: MIT (see `LICENSE`).
- Dataset (`data/`): CC BY 4.0. Credit "Public Trust Ledger" **and** the original sources listed in each record.
- Linked articles and documents belong to their publishers. Linking does not imply endorsement by any outlet or agency. Please read and support the original reporting.

`og-image.png` (1200×630) is rendered from `scripts/og-template.html`.
