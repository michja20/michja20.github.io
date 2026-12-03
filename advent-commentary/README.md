# Voices in the Wilderness

**2,000 years of Catholic commentary on the readings for the Second Sunday of Advent, Year B (6 December 2026):**
Isaiah 40:1–5, 9–11 · Psalm 85:9–14 · 2 Peter 3:8–14 · Mark 1:1–8.

This is a static web app, built for [poidh bounty #1572](https://poidh.xyz/base/bounty/1572). It runs straight from `index.html`, including over `file://`. There is no build step, no framework, no CDN and no external font, and it makes no network requests.

## Features
- **Verse Explorer.** Pick a reading, then click a verse to see every commentary on it, oldest first. Each verse shows a count badge.
- **Timeline (1st–21st c.).** Every entry is a dot placed at the author's approximate floruit, in one lane per reading. Milestones are marked: Vulgate, Catena Aurea, Douay-Rheims, Challoner, Newman, 1970 Lectionary. Click a dot to read the entry.
- **Thematic threads.** Six threads run across all four readings: Comfort · The Voice in the Wilderness · Repentance · Patience of God ("one day as a thousand years") · New Heavens & New Earth · Justice and Peace Kiss.
- **Compare.** Pick a verse and read any two voices side by side. By default it shows the oldest and the newest.
- **Filters and search.** Filter by era (5 eras), by author (24), and by type (direct quotations or summaries). Full-text search highlights matches.
- **Sources page** (`sources.html`). Lists every URL used, with its works, authors, entry counts and rights.

## Quotation vs. summary
Every entry carries at least one of these labelled blocks:
- **Direct quotation.** Copied exactly from the linked page, including the source's own typos, which are marked [sic] in a note. Bracketed words such as `[a reference to]` belong to the source translation.
- **Summary / interpretation.** The editor's paraphrase in italics. It never appears in quotation marks.
- **Note.** Editorial context, such as numbering differences or questions of attribution.

Every entry records: author, dates, era, work and translation, chapter or section, source URL, rights statement and themes.

## Sources and copyright
- **Scripture.** The text is the Douay-Rheims Bible, Challoner revision (public domain). It was taken from drbo.org (Isaias 40), Wikisource (Psalm 84 in Vulgate numbering), sacred-texts.com (2 Peter 3) and Project Gutenberg (Mark 1). The Lectionary text heard at Mass is the NABRE, © Confraternity of Christian Doctrine. It is *not* reproduced here; read it at the [USCCB page for 6 Dec 2026](https://bible.usccb.org/bible/readings/120626.cfm).
- **Psalm numbering.** The Lectionary's Ps 85:9–14 is Ps 84:9–14 in the Vulgate and Douay-Rheims. Augustine's NPNF translation labels each verse one lower again, and every Augustine entry says so.
- **Patristic and medieval texts.** These are public-domain translations:
  - Thomas Aquinas, *Catena Aurea* on Mark 1 and Luke 3 (Newman/Oxford translation, 1842–43), from ccel.org and catholic-bible-online.com
  - Ante-Nicene and Nicene & Post-Nicene Fathers (1885–1894), from newadvent.org and catholiclibrary.org
  - *Summa Theologiae* Supplement (English Dominicans, 1920), from newadvent.org
- **Papal texts** (John Paul II, Benedict XVI, Francis, Leo XIV) are © Libreria Editrice Vaticana. Each is quoted for at most one or two sentences, beside a labelled summary, with a link to vatican.va.
- **Attributions** follow the Catena exactly. "Pseudo-Jerome" means the anonymous commentary on Mark that was once credited to Jerome. "Thomas Aquinas (school of)" is used for the *Supplement*, which was completed after his death.

## Adding an entry
1. Find a **public-domain** translation online, or a short quotation from a copyrighted text. Copy the words exactly.
2. In `data.js`, add an object to `entries`:
```js
{ "id": "e84", "reading": "pet", "verses": [14],
  "author": "…", "authorId": "…", "dates": "c. 400 – 450", "year": 430, "era": "golden",
  "work": "Title (translator, series, year)", "section": "Book/ch./§", "url": "https://…",
  "rights": "Public domain …", "themes": ["patience"],
  "quote": "exact words or null", "summary": "your paraphrase or null", "note": null }
```
   - `reading` is one of `isa`, `ps`, `pet`, `mk`.
   - `era` is one of `early`, `golden`, `earlymed`, `highmed`, `modern`.
   - `themes` takes ids from `themes`.
   - `year` places the dot on the timeline.
3. Add the URL to `sources.html`.
4. Open `index.html` and check the entry.

**Known gap:** 2 Peter 3:14 has no dedicated entry yet. Contributions are welcome.

## Licence
Code, layout and the editor's summaries and notes are released under the MIT licence (see `LICENSE`). Quoted texts keep their own status as described above.
