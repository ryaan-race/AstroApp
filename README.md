# AstroApp

A responsive Vedic astrology web app in English, Hindi, Marathi, Tamil and Punjabi. It calculates the birth chart exactly, then lets an AI astrologer explain it and show which placements each answer used.

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:3000. Charts, panchang and daily guidance work straight away. To turn on the AI astrologer, copy `.env.example` to `.env.local` and add an [Anthropic API key](https://platform.claude.com/).

## Check it

| Command | What it checks |
| --- | --- |
| `npm test` | Calculations, AI answer rules, translations |
| `npm run typecheck` | Types |
| `npm run e2e -- --trace off` | Every screen in five languages at four sizes, plus accessibility in light and dark |

## How it fits together

- `src/lib/astro` calculates charts, dasha and panchang with the MIT-licensed `astronomy-engine`. `tests/swiss-fixtures.json` holds 80 reference charts from Swiss Ephemeris (Lahiri), and the tests allow 20 arcseconds of difference.
- `src/lib/astro/reading.ts` lists the facts an answer may cite. `src/lib/astrologer.ts` sends those facts to Claude and rejects an answer that cites none of them.
- `messages/` holds the translations. The Hindi, Marathi, Tamil and Punjabi text still needs review by native speakers.
- Birth details are kept in the browser. Asking a question sends the date, time and place to this app's server, which passes only the resulting chart facts and the conversation to Anthropic.
- The question limit (20 an hour per address) is counted per server process. Use a shared store before running several instances.

City data comes from [GeoNames](https://www.geonames.org/) (CC BY 4.0). Rebuild it with `node scripts/build-places.mjs`.
