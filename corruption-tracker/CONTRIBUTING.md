# Contributing a record

Thank you for helping keep the ledger accurate. Corrections and responses from anyone named in a record are especially welcome.

## Rules

1. **One event per record**, dated on or after 2025-01-20.
2. **At least one source you have actually opened**, linked by its exact URL. Prefer primary documents (court filings and opinions, IG/GAO reports, OGE 278e disclosures, FEC filings, Federal Register, agency releases), then established outlets. Paywalled? Link the original if you can; a syndicated or archived copy is acceptable if you credit the original outlet, e.g. `"Reuters (via Economic Times, archived)"`.
3. **Write the summary yourself** (2–5 sentences, ≤1,200 characters). Do not paste article text. Use neutral verbs: *reported, alleged, said, found, ruled*. Never state an allegation as fact.
4. **Include the response or denial** in `response` when a source reports one.
5. **Amounts and dates only if a source states them.** Use `YYYY`, `YYYY-MM` or `YYYY-MM-DD` at the precision the source gives. If you set `amount_usd`, also set `amount_label` saying what the figure is (donation, income, pledge…).
6. **Pick exactly one status**, conservatively:
   - `Allegation (reported)` — reported claims without an official finding.
   - `Documented fact (public record)` — the core event is shown by a primary record or consistent reporting by multiple established outlets.
   - `Ongoing investigation/litigation` — open lawsuit or inquiry.
   - `Official finding/ruling` — court, GAO, IG or watchdog finding.
7. Use existing names for people and organizations (check the Profiles tab) so the network and profiles link up.

## Steps

```bash
# 1. add your object to data/records.json (any position; the site sorts by date)
# 2. validate and regenerate CSV + data.js
node scripts/validate.mjs && node scripts/build-csv.mjs
# 3. open index.html and check your record in Explore / Timeline / Profiles
# 4. open a pull request with a one-line note on how you verified each source
```

## Template

```json
{
  "id": "short-kebab-slug",
  "date": "2025-06-01",
  "title": "Neutral headline describing the event",
  "category": "Ethics & Disclosures",
  "status": "Documented fact (public record)",
  "summary": "Two to five sentences in your own words...",
  "people": ["Full Name"],
  "organizations": ["Agency or Company"],
  "amount_usd": 1000000,
  "amount_label": "What the figure measures, per the source",
  "money_from": "Payer",
  "money_to": "Recipient",
  "response": "Denial or response as reported",
  "sources": [
    { "outlet": "Outlet name", "title": "Article or document title", "url": "https://...", "date": "2025-06-01", "kind": "primary|news|congressional|watchdog" }
  ],
  "tags": ["keyword"]
}
```

Allowed categories are listed in `schema.json`. Omit optional fields you cannot source; do not leave them as empty strings.

## Corrections

Open an issue with the record `id`, what is wrong, and a source. Records that cannot be sourced are removed. Status changes (e.g. an allegation that becomes an official finding, or a ruling that is reversed) should update the summary and add the new source rather than delete the old one.
