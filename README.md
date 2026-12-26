# Invoicer-by-PineWeb
An open source tool that helps SME's with invoicing. Free to use, forever.

## Rekvizīti

**[Atvērt programmu / Open the app](https://mrkikuts.github.io/Invoicer-by-PineWeb/)**

Bezmaksas rēķinu izrakstīšana maziem uzņēmumiem. [English below](#english)

Savus datus (nosaukumu, reģistrācijas numuru, IBAN, logotipu) ievadi vienreiz. Pēc tam katram rēķinam vajag tikai saņēmēju, pakalpojumu un cenu, un PDF ir gatavs.

- **Bez konta un servera.** Dati glabājas tavā pārlūkā.
- **Mazāk rakstīšanas.** Numurs, termiņš, kopsumma un summa vārdiem aizpildās paši. Klienti tiek atcerēti.
- **PVN.** Der gan PVN maksātājiem (21, 12, 5, 0%), gan tiem, kas nav reģistrēti.
- **Dizains.** Pieci izkārtojumi, gatavi krāsu salikumi un krāsas no tava logotipa vai paletes attēla.
- **MI režīms.** Ielīmē saraksti ar klientu, un MI aizpilda rēķinu. Tu pārbaudi un lejupielādē.

### MI režīms

| Veids | Kas vajadzīgs |
| --- | --- |
| Ar savu MI čatu | ChatGPT, Claude, Gemini vai cits čats. Nokopē uzdevumu uz čatu un atbildi atpakaļ. |
| Ar API atslēgu | Claude atslēga vai jebkurš ar OpenAI saderīgs API, arī lokāls modelis. Viss notiek ar vienu pogu. |

MI tikai nolasa tekstu. Summas un PVN rēķina programma, un rēķins nekad netiek izrakstīts bez tavas pārbaudes. Ielīmētais teksts nonāk pie tevis izvēlētā MI pakalpojuma.

### Svarīgi

- **Taisi rezerves kopijas** (Mani dati → Rezerves kopija) un glabā PDF failus. Iztīrot pārlūka datus, pazūd arī programmā saglabātais.
- PDF **nav strukturēts e-rēķins** (XML). Tādi saskaņā ar [VID](https://www.vid.gov.lv) informāciju uzņēmumu savstarpējos norēķinos būs obligāti no 2028. gada 1. janvāra. Valsts iestādēm e-rēķinu prasības jau ir spēkā.
- Vienam rēķinam ir viena PVN likme. Valūta ir EUR.
- Šis nav juridisks vai grāmatvedības padoms. Rēķina apakšas tekstu par parakstu var mainīt sadaļā „Mani dati”; ja šaubies, pajautā grāmatvedim.

## English

Free invoice generator for small businesses in Latvia. The interface and the invoices are in Latvian. Enter your company details once, then add a recipient, items and prices, and download the PDF. There is no account and no backend: data stays in the browser's `localStorage`.

Five invoice designs come with ready-made colourways. Brand colours can also be picked out of a logo or a picture of a colour palette. This happens in the browser, and text colours adjust so that any brand colour stays readable.

AI mode turns a pasted conversation into a draft invoice, either by copy and paste through any AI chat, or directly with a Claude key or an OpenAI-compatible endpoint. The model only extracts facts. The app validates the answer, does the arithmetic and asks the user to check it.

### Run it

Needs Node.js 22.12 or newer.

```bash
git clone https://github.com/mrkikuts/Invoicer-by-PineWeb.git
cd Invoicer-by-PineWeb
npm install
npm run dev
```

`npm test` runs the tests. `npm run build` writes a static site to `dist/`, which any static host can serve, from any folder. Every push to `main` is tested and published to GitHub Pages by `.github/workflows/pages.yml`. In a fork, first choose Settings → Pages → Source → GitHub Actions.

### Where things are

| Path | What |
| --- | --- |
| `src/lib/invoice.ts` | Data types, totals, numbering, validation |
| `src/lib/words.ts` | Amounts in Latvian words |
| `src/lib/ai.ts` | Prompt, answer validation, AI providers |
| `src/lib/color.ts` | Colours from a picture, readable text colours |
| `src/pdf/designs.tsx` | The invoice designs. The on-screen preview is drawn from the same PDF |

To add a colourway, add a line to `COLORWAYS` in `src/lib/design.ts`. To add a design, add its name to `TEMPLATES` there and its layout to `DESIGNS` in `src/pdf/designs.tsx`.

### Privacy and security

- AI keys stay in the browser: until the tab closes by default, or in `localStorage` if the user ticks the box. They are sent only to the chosen provider and are never in backup files.
- Anyone who can run code on the page's origin can read what it stores, so host it on its own domain or subdomain.
- Some OpenAI-compatible services block requests from browsers (CORS). Use the chat route for those.
- Claude defaults to `claude-opus-5-6`, which requires 30-day data retention at Anthropic. The model can be changed in the AI settings.
- Never commit real invoices or backups. `.gitignore` excludes `*.pdf` and backup files.

MIT licence. The bundled Inter typeface is under the SIL Open Font License.
