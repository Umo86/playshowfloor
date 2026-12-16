# Show Floor playtest and balance results

## How team selection changes results

In 1,000 matched five-day sales runs per line, James closed over twice as many contracts as Emily. The same James with low energy and high stress had a day with no sale about once in every five days. A second rep added capacity and cost, and the pair still lost leads.

| Sales roster | Won per show | Lost per show | Enquiry win rate | Days without a sale | Discounts per show | Contribution per show |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| James | 22.423 | 68.691 | 24.61% | 0.20% | £3,009.72 | £172,799.59 |
| Emily | 10.270 | 80.844 | 11.27% | 8.90% | £1,656.48 | £78,692.55 |
| Both | 29.043 | 62.071 | 31.88% | 0.10% | £4,210.50 | £223,185.84 |
| Exhausted James | 7.504 | 83.610 | 8.24% | 20.36% | £982.80 | £57,264.79 |

Run `node --import tsx scripts/check-sales.ts` with seeds 1 through 1,000. The comparison fixes readiness, published inventory, £350/m² pricing, £100 hourly marketing and approval of exceptions. Each group received the same 91.114 enquiries per edition on average, including a slow day and no extra retargeting campaign. Contribution deducts discounts, stand fitting and five days of Sales wages and employer costs. It excludes other event costs. The isolated neutral offer check uses 100,000 attempts each and measured 50.204% for James and 28.232% for Emily. Whole-show conversion includes unsuitable, expired and unanswered enquiries.

## How Operations changes costs

For seeds 1 through 120, the stronger Operations profile averaged £1,848.62 in negotiated savings and £1,289.50 in extras. The weaker profile averaged £234.59 in savings and £3,092.83 in extras. The test in `tests/ops.test.ts` uses the same six entry-level contracts, workload and decisions throughout. The fixed invoice test starts with £32,000, negotiates £30,400, pays £9,120 and leaves £21,280 due. Adding £2,400 makes the final cost £800 over the original budget.

## What the player can verify

- The CEO desk shows the most recent three updates. Tap a money figure for recent transactions, outstanding balances, sales results and supplier changes. Open Daily report for the marketing limit, cash reconciliation, forecast, satisfaction and a risk to watch.
- An £8,400 offer accepted at 90% cuts projected profit by £840. The buyer pays £2,268 now. A £520 fit-out leaves £1,748 more event cash. Collecting the final £5,292 creates no additional profit.
- Use `npm test` for simulation, account and save checks. After `npm run build:all`, run `node scripts/sunset.mjs`, `node scripts/website.mjs` and `node --import tsx scripts/desk-check.ts`. Browser tests use isolated saves and temporary accounts. The main flow includes a complete desktop edition, opening film and autumn renewal plus a free phone-sized start. The desk scenarios cover a routine sale, a shared lead, staff relief, sick cover, a discount, an extra invoice and a close on both screen sizes.
- The shared-lead test exposed a forecast that counted an hour of mediation as a whole edition off work. Future sales now use the staffed hours still available. Results are simulation tuning figures. Physical devices, real purchases and public hosting are outside these checks.
