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

## Run locally

Use Node 24 and Chrome. From the repository root run `npm ci`, `npm run build:all`, then `npm start`. Visit [the website](http://127.0.0.1:4180/) or [the game](http://127.0.0.1:4180/play/). Set PORT to use a different port. The standalone Vite build has no account service.

Guest and signed-in careers are stored locally under separate keys. Export a backup from Settings before changing devices. A previous career can still be opened separately. The new game lives in src/sunset. See the [design brief and reference sheets](docs/ShowFloor/SHOW_FLOOR.md) and [opening film workflow](cinema/README.md).

## Website and purchases

SQLite stores players, sessions, moderated submissions and purchase records. Keep SHOWFLOOR_DATA private and backed up. Use `npm run reviewer -- list` then `npm run reviewer -- grant PLAYER_ID` to authorise a reviewer. An approved submission can be selected through Design character in its department.

Checkout defaults to off. Supply PAYMENTS_ENABLED=true, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET and an HTTPS SITE_URL through the server environment. Set SHOWFLOOR_PRO_PENCE in whole pence to offer Pro. Configure signed Stripe events checkout.session.completed, checkout.session.async_payment_succeeded and charge.refunded at /api/payments/webhook. Never put keys in client files. Test with a Stripe test account before enabling any live traffic. Private photo styling requires a verified receipt and consent. The server processes the original in memory. The accepted illustration is part of the device save and any manual exports.

## Check changes

- `npm test` runs the simulation and server tests.
- After building both clients, `npm run test:browser` checks desktop and mobile layouts, a full season with a test entitlement and an isolated practice run. `npm run test:site` checks accounts, moderation, hiring and withdrawal.
- `npm run mobile:sync` refreshes the Capacitor Android and iOS projects. Test and sign with Android Studio and Xcode respectively. Native purchases and distribution require separate store integration and testing.

The [earlier game guide](docs/previous-career.md) covers the previous save format and controls.
