# Quran Translation Practice

A lightweight, self-contained web app for practicing Quranic Arabic translation across desktop and mobile.

**Live site:** https://quran.zainhussaini.com (hosted on Firebase Hosting, project `quran-translation-practice-v2`)

## Features

- **Word by Word:** Translates an ayah word-by-word with smart *waqf*-aware phrase chunking for long ayahs, strict answer checking, `Tab` / `Shift+Tab` field navigation, 3-step progressive hints (*Grammar & affixes → Root → Masked pattern*), plain-English inline notes for the top ~50 rootless words (~89% of rootless occurrences), and links to **Word Grammar**, **Quranic Corpus**, and **Arabic Almanac (Ejtaal)**.
- **Full Ayah:** Write your own translation of the full ayah, then compare side-by-side against **Sahih International**, **Ali Quli Qarai (Literal)**, and **Talal Itani (Clear Qur'an)**, plus a link to **The Clear Quran (Mustafa Khattab)** on Quran.com and an optional word-by-word breakdown.
- **Audio Only:** Listen to ayah recitations streamed from **EveryAyah** (Al-Husary, Al-Minshawi, Alafasy) with playback speed controls (`0.75×`, `1×`, `1.25×`), looping, replay, and two-step reveal (*Arabic text → Reference translations*).
- **Reading comfort:** Authentic **KFGQPC Hafs v18** Arabic text and font (`UthmanicHafs1Ver18.woff2`, bundled locally), optional surrounding context ayahs, adjustable Arabic font size, and light/dark themes.

## Repository Structure

```text
├── web/                              # Vite + React + TypeScript frontend
│   ├── index.html                    # Entry HTML (inline SVG favicon, no external fonts)
│   ├── public/
│   │   ├── data/                     # Chunked static JSON (surahs.json + surahs/1..114.json)
│   │   └── fonts/                    # UthmanicHafs1Ver18.woff2
│   └── src/
│       ├── App.tsx                   # Mode switcher, surah/ayah nav, theme & font size
│       ├── data.ts                   # Data loader, strict checker, waqf chunker, root links
│       ├── rootlessNotes.ts          # Plain-English notes for common rootless words
│       ├── types.ts                  # Shared TypeScript interfaces
│       ├── index.css                 # Vanilla CSS design tokens & responsive layout
│       └── components/               # WordByWordMode, FullAyahMode, AudioMode, WordLinks, ReferenceTranslations
├── data_scripts/
│   └── export_json.py                # Generates web/public/data/ from information.db + Hafs v18 + translations
├── raw_data/
│   ├── hafsData_v18.json             # Official KFGQPC Hafs v18 ayah text
│   └── quranic-corpus-morphology-0.4.txt
├── information.db                    # Source SQLite database (word translations & morphology)
├── firebase.json                     # Firebase Hosting config (serves web/dist)
├── .firebaserc                       # Default Firebase project (quran-translation-practice-v2)
└── .github/workflows/
    └── firebase-hosting.yml          # Auto-builds web/ and deploys on push to main
```

## Local Development

```bash
cd web
npm install
npm run dev
```

To verify the production build:

```bash
cd web
npm run build
```

## Regenerating Data

The pre-built JSON files are committed under `web/public/data/`. To regenerate them (for example, to change translations or hint formatting):

```bash
python3 data_scripts/export_json.py
```

If you change the JSON data, also bump `DATA_VERSION` in `web/src/data.ts` so returning browsers fetch the updated files immediately.

## Deployment

Every push to `main` triggers `.github/workflows/firebase-hosting.yml`, which builds `web/` and deploys `web/dist` to Firebase Hosting (`quran-translation-practice-v2`). You can also trigger a deploy manually from the GitHub **Actions** tab.

## Data Sources & Attribution

- **Arabic text & font:** KFGQPC Hafs v18 (`hafsData_v18.json` & `UthmanicHafs1Ver18.woff2`)
- **Morphology & roots:** [Quranic Arabic Corpus](https://corpus.quran.com) (version 0.4, Kais Dukes — GPL)
- **Root lexicon lookup:** [Arabic Almanac (Ejtaal)](https://ejtaal.net/aa/)
- **Full ayah translations:** [AlQuran Cloud API](https://alquran.cloud/api) (`en.sahih`, `en.qarai`, `en.itani`)
- **Recitation audio:** [EveryAyah](https://everyayah.com)
