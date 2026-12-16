# Show Floor

You’re the CEO of an exhibition. Hire a team, sell space and decide what to do when a contractor, speaker or sponsor lets you down.

Read the [team simulation brief](docs/ShowFloor/START_HERE_TEAM_SIMULATION.md) and [playtest results](docs/ShowFloor/TEAM_BALANCE.md) for the rules, example figures and test commands.

## Start playing

1. Create a CEO. Appearance is free to edit. Expand the five personality traits to redistribute the 100 points.
2. Pick a recommended employee or open a portrait to compare pay, strengths and trade-offs. Each department has six candidates and three seats. Hire one or two and continue, or hire a third to move on automatically.
3. Meet Julie and choose **Try a quick show**. Make eight decisions and try to earn £50,000. Practice uses a copy of the team and leaves the career unchanged.
4. Choose **Book venue** for the career. Sales handles leads and closes routine bookings while you play. Approve discounts, settle disputes and decide how to handle staff absence. **Hear from the team** opens a waiting proposal. Select **Activity** for the recent timeline.
5. Open **Team** to help someone or arrange cover. Open **More** for the floor plan, supplier quotes, programme, accounts, practice and settings. In the floor plan, lease room or clear unsold lots, add stands, drag them within blocks, set the dimensions and rate per m², then publish. Sales continues during planning unless paused. Booked stands are protected.
6. Watch build-up, the opening film, show days and breakdown. At close, review the profit and exhibitor comments and decide whether to carry renewals into the next Spring or Autumn edition.

Aim for a profit and at least 75% satisfaction for both the team and exhibitors. Forecast changes appear alongside decisions. Open **Improve satisfaction** at the table for recovery and exhibitor packages. See the [team and exhibitor design prompt](docs/ShowFloor/TEAM_AND_EXHIBITORS.md).

The career runs for one simulated day per five active minutes. The trading day runs from 09:00 to 17:00, then night passes automatically. Select the countdown to control Marketing or open More → Daily report. See the last 14 closes. Forecast profit accounts for staffed selling hours, callback odds, ticket demand, outstanding costs and supplier quotes. A firm offer for CEO approval enters the forecast at full price until resolved. On £8,400 a 10% concession cuts the forecast by £840. A bad edition can lose money. Meetings pause time. Free starts with £500,000. Pro starts new careers with £750,000, includes additional commercial deals and can advance to the next decision. Photo styling is a separate £6.99 purchase on the website. The preview uses an image filter with ink contours and sunset colours. It does not generate a new painted likeness.

## Passes and player choices

Open **Careers** during setup, under **More**, or at the end of an edition. The original career stays in slot 31. Slots 32 and 33 are local Pro careers, separated by website profile. Switching games saves the current one first. Free players keep access to core gameplay, CEO design, community recruits, accounts and certificates.

- Free starts at £500,000. Pro costs £14.99 once and starts new careers at £750,000. It adds fast-forwarding, sponsorships, custom workers, three save slots, international venue options, boardroom themes and commercial analytics.
- Studio is a separate £6.99 photo styling unlock. It applies the illustration filter after consent. The manual CEO editor stays free.
- Academy uses annual invoiced licences. Ten seats cost £499, 50 cost £1,499 and 100 cost £2,499. Enterprise teams can request a quote. A seat includes Pro features for the licence term. Studio remains separate. The licence owner counts towards capacity.
- In-game costs are simulated. Recognition costs £50 per worker. Rejecting help or a deal affects morale. Persistent low morale affects coworkers. On a slow sales day Marketing can offer targeted outreach for £900. The campaign creates opportunities and Sales still needs to close them.

See the [supplier and cash pressure prompt](docs/ShowFloor/SUPPLIERS_AND_CASH_PRESSURE.md) for quote and deposit timing, late fees and ten playable decisions. New sponsorship deals pay a 30% deposit. Additional hall space costs £7,400 upfront, £11,100 at close and £360 per live day for hosts. Open **Money → Decisions & outcomes** to review the trade-offs and immediate cash and forecast changes. Review each signed invoice in **Suppliers** or **Money**. The signed cost counts once and subsequent payments reduce cash owed.

## Run locally

Use Node 24 and Chrome. From the repository root run `npm ci`, `npm run build:all`, then `npm start`. Visit [the website](http://127.0.0.1:4180/) or [the game](http://127.0.0.1:4180/play/). Set PORT to use a different port. The standalone Vite build has no account service.

Guest and signed-in careers are stored locally under separate keys. Export a backup from Settings before changing devices. A previous career can still be opened separately. The new game lives in src/sunset. See the [design brief and reference sheets](docs/ShowFloor/SHOW_FLOOR.md) and [opening film workflow](cinema/README.md).

## Website and purchases

SQLite stores players, sessions, moderated submissions and purchase records. Keep SHOWFLOOR_DATA private and backed up. Use `npm run reviewer -- list` then `npm run reviewer -- grant PLAYER_ID` to authorise a reviewer. An approved submission can be selected through Design character in its department.

Checkout defaults to off. Supply PAYMENTS_ENABLED=true, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET and an HTTPS SITE_URL through the server environment. SHOWFLOOR_PRO_PENCE defaults to 1499 pence. Studio uses the existing photo product at 699 pence. Configure signed Stripe events checkout.session.completed, checkout.session.async_payment_succeeded and charge.refunded at /api/payments/webhook. Never put keys in client files. Test with a Stripe test account before enabling any live traffic. Private photo styling requires a verified receipt and consent. The server processes the original in memory. The accepted illustration is part of the device save and any manual exports.

## Academy and certificates

An organiser requests a licence in [Academy](http://127.0.0.1:4180/#academy). Use `npm run reviewer -- academy-list` to review requests. Only after verifying the invoice has been paid, use `npm run reviewer -- academy-activate PLAYER_ID INVOICE_REFERENCE [ENTERPRISE_SEATS]`. Enterprise orders require 101–1,000 seats. A renewal needs a fresh request and invoice. Use `npm run reviewer -- academy-stop PLAYER_ID` to end access. Organisers can invite members with a seven-day link and remove seats. Each member chooses whether to share their latest event report and can withdraw it.

Every final results page offers a downloadable 1600 × 840 PNG and a caption for LinkedIn. An optional public link needs a signed-in profile and a public HTTPS SITE_URL. Deploy the Node 24 server with src/sunset/certificateArt.ts and docs/ShowFloor/boardroom.png alongside both built clients. Public links use a generic seal in place of the portrait. Players must explicitly publish and can remove links from Careers. LinkedIn receives a URL only when the player opens the share dialog. No automatic post is sent. Scores are player-reported, with up to 40 points for profit margin, 25 for exhibitor satisfaction, 20 for team satisfaction and 15 for visitor turnout.

## Check changes

- `npm test` runs the simulation and server tests.
- After building, `node scripts/checkout.mjs` tests hosted checkout redirects and signed events with local test doubles. `node --import tsx scripts/desk-check.ts` exercises saved scenarios at desktop and phone widths.
- After building, run `node --import tsx scripts/incident-check.ts` to play both choices for each of the ten supplier and commercial scenarios at 1366 and 390 pixels. The check uses isolated saves, validates the preview and compares the accounts and state after reload.
- After building both clients, `npm run test:browser` checks desktop and mobile layouts, a full season with a test entitlement and an isolated practice run. `npm run test:site` checks accounts, moderation, hiring and withdrawal.
- `npm run mobile:sync` refreshes the Capacitor Android and iOS projects. Test and sign with Android Studio and Xcode respectively. Native purchases and distribution require separate store integration and testing.

The [earlier game guide](docs/previous-career.md) covers the previous save format and controls.
