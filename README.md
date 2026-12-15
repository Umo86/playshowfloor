# playshowfloor

**Show Floor** puts you in charge of an exhibition. Name the show, set the stand price and turn a booked venue into a profitable Spring or Autumn edition. Each edition has its own accounts. The event has a single name and logo.

## Play a show

1. Choose **Play free**. Pick Construction or Garden festival, check the price and projected profit, then **Book venue**. Choose **Full setup** to customise the director, team, branding, venue and budgets.
2. Choose **Sell stands** to run to the next decision. You can also advance one week or use **Play live**. The forecast includes signed business, future sales at current rates and costs through close. Later choices, interruptions and season bonuses can change it.
3. Check **View hall** for a live map. Cancellations and unpaid balances highlight the affected stand. Select a stand for its value. **Floor plan** opens the 3D build view. From there use **Floor plan** to edit dimensions and prices. When the hall approaches capacity you can lease more space.
4. Choose one contractor package or open **Compare all six services**. Mix bids for build and breakdown, signage, security, event staff, cleaning and AV. The difference from the operations allowance changes event costs once. Your choice of crew affects build-up. Marketing may suggest a side event with a partner fee, higher turnout and an energy cost. Review the bookings under **Finance → Suppliers & programme**.
5. Make the on-site calls, see profit and start the next edition. **Full report** gives more control over next season. **More → Files** switches between the simple and detailed versions during planning.

### Looking after the crew

- Each planning week contains 40 simulated working hours. One worker can take one quick action at a time. **Tea and a breather** costs £35 and adds one point each to energy and food. **Have a proper chat** lowers pressure and focus by one and adds one social point. **Recognise good work** adds one point each to morale and recognition. Use **Advance 1 hour**, live play or a time skip. Each queued action resolves once. At most one displayed stat per worker can reach 100.
- Longer actions take the week. A paid holiday restores energy and focus on return. **Office** shows the immediate and weekly impact of upgrades. These costs come out of the event budget.
- Illness, parental leave, surgery recovery and requests for higher pay can interrupt sales. Pay continues during leave under the game rules. Agency cover restores 85% of base skill for a quoted weekly fee. Longer absences carry into the next edition. **Crew** shows remaining weeks and cover costs.
- The venue, exhibitor, sponsor and supplier names are fictional. The cities are real. All prices, ratings, employment and contract terms are gameplay assumptions.

![Show Floor title screen](docs/title.png)

## Website, player accounts and community characters

With Node 24 and npm installed, start the game and website together.

```sh
npm install
npm run build:all
npm start
```

Open [Show Floor](http://127.0.0.1:4180/) or [play directly](http://127.0.0.1:4180/play/). Rebuild after editing either client. You can play as a guest. To nominate a character, register with a display name, email address and password of 12 to 128 characters. Sessions last seven days. There is no email verification or password recovery in this local version.

1. Open **Submit a character** and choose **Myself** or **A colleague**. Enter a name, job title, department and one to six skills. Choose a portrait and attach a JPG, PNG or WebP photo up to 5 MB and 25 megapixels. Get permission before submitting a colleague.
2. By default only the submitter and reviewers see the resized review photo. Review removes the photo. To show the face in the game, explicitly enable sharing and position the crop. In this mode the browser sends just the crop. Once approved, signed-in players can see the 256px version on the character. Declining or withdrawing a nomination removes the crop. Older review photos remain private.
3. On the server, run `npm run reviewer -- list` to find a trusted registered player by ID. Run `npm run reviewer -- grant PLAYER_ID` with that number, then refresh **My account**. Use `npm run reviewer -- revoke PLAYER_ID` to remove access. The list contains private account details. No one gets review privileges automatically.
4. Under **Review submissions**, approve or decline other players’ nominations. Reviewers cannot approve their own entries. Signed-in players can hire approved characters under **Team → Community characters** during setup or in the office. A player can withdraw their entries from **My account**. Existing hires remain in saved games and revert to the illustrated portrait on reload. The community face is referenced by ID. The image is never embedded in an exported career.

Accounts and nominations are stored in SQLite in the private `.showfloor` directory. Set `SHOWFLOOR_DATA` to use another persistent directory outside the web roots, including for reviewer commands. Keep the database and its backups private. The website uses separate browser saves for each player and for guests. Signing in on another device does not transfer a career. Use **Files** to export and import saves.

The server binds to `127.0.0.1:4180` by default. The optional `HOST` and `PORT` environment variables change the listener. For a hosted installation, use HTTPS with `NODE_ENV=production` and preserve the public Host header. Before accepting public submissions, arrange reviewer coverage, a privacy notice, backup retention and account recovery.

![Office preview](docs/office.png)

## A career across the seasons

The first Spring show starts with 52 planning weeks. After that you get 26 weeks for each Autumn and Spring edition. There is no final year. Open **More → Career** or tap the season goal in the detailed office to see your target, past results and career totals.

- Bring in visitors in Spring and sell floor space in Autumn. Sign at least one exhibitor and reach the target to earn a bonus at settlement. Targets and rewards grow over the first nine years.
- In the full report, compare venues that can fit the current floor. Pick a date, check the effect on turnout, then keep renewals or reopen every stand. The booking preview accounts for hire and exhibitor deposits. Selecting **Start** confirms your choice and autosaves the new edition.
- The brand, cash, reputation, team, relationships, office, budgets, hall upgrades and custom plan carry forward. Renewals keep their positions and prices. Other designed stands return to Sales at their saved rates, including stands left unsold at build-up.
- Autumn closes the year with a comparison of both editions and their combined profit, attendance and stand sales. Continue into the next Spring, even after cancellation or a credit crisis. A recovery partner provides capital for a reputation cost when funds after booking would fall below £80,000.

![Annual review and next season booking](docs/year-review.png)

## Standalone game

Use Node 24 and npm. No keys, login or network services are needed to play.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. For production run `npm run build`. The resulting standalone game is in `dist`. Run `npm run offline` to make a self-contained `outputs/Office Review.html`. Open it in Chrome or Edge.

## Test

- After building both clients, run `npm run test:site` with Chrome installed. The test uses a temporary database, two fictional accounts and a generated image to check registration, nominations, review, hiring, sign-in, guest saves and withdrawal.

- `npm test` runs the formula, seeded replay, save migration, access, office and prototype regression tests. The career suite simulates 40 consecutive shows and checks season changes, financial settlement, failures, venue changes and floor plans.
- `npm run balance` runs 300 seasons per strategy. The first table isolates the supplied equations. The extended tables exercise the earlier simulation prototype and include additional costs, team and event effects.
- With Chrome installed, run `npm run offline` followed by `npm run test:browser`. Run `node scripts/simple.mjs` to check hourly care, holiday returns, the floor map, mixed supplier bids, marketing suggestions, settlement and Autumn reload at desktop and phone sizes. Run `node scripts/quick.mjs` to check Quick build separately. Run `node scripts/business.mjs` to verify the animated photo, cropping, cancellation, early payment and cost ledger. Run `node scripts/conduct.mjs` to check a hearing, staff dismissal and director replacement across a reload. Run `node scripts/continuity.mjs` to check cancellation, recovery capital and custom plan retention across import, reload and export. The main test plays through Spring and Autumn at 1366px and 375px, reloads the annual review and opens the following Spring. Captures go under work.

## Build while Sales works

Select **Quick build** to start with a booked venue and the default team. For a custom show, use **Play free** and choose **Build show** in the office. Answer the first briefing to start the clock.

- Tap a light tile to reserve a stand or place a facility. **Auto-place** picks an available site. The darker lanes stay clear.
- Sales fills your reserved plot first and collects a £950 fit-out fee. Your active team also sells other stands each week. The first buyer arrives after six simulation seconds. Office, hall and skipped weeks use the same buyer opportunities. More expensive stands attract fewer buyers. Buyers skip unaffordable plots and will pay at most 2.5 times the reference rate. The editor flags rates above this limit.
- Buy a sales hub for more booking opportunities, a stage for turnout, a café for weekly income or a garden for exhibitor satisfaction. Upgrade each to level three. All prices use the show's in-game cash.
- **Expand** adds 1,000 sqm up to the venue limit. The button shows the amount due now. The remaining hire follows the venue instalment dates. Sales milestones pay growth awards.
- To change the roster or run to the next decision, return to **Office**. The weekly clock continues in the builder until a decision is due.

## Design a floor plan

Open **Build show → Floor plan** or choose **Quick build** from the title screen. To plan before the first sale, close the opening briefing and open **Floor plan**. Sales pause while the editor is open.

Drag a new stand onto a light block, tap an empty spot or use **Auto-place**. Move a stand by dragging it. Pull the red corner to resize, or enter width and depth in whole metres from 2 to 12. Set a price per square metre for that stand. You can duplicate stands and apply one price to all unsold stands. The dark corridors must stay clear. Zoom and scroll to reach the rest of the hall.

**Publish** spends £520 in show cash per new stand. Editing a published stand costs nothing. The team then sells only your published stands, including when skipping weeks. A 6 × 5 m stand at £425/m² books for £12,750. The £950 fit-out fee is accounted for separately. Blue stands are locked bookings. Amber stands can be edited or removed. Green marks facilities. **Fill space** previews the number and price of new 4 × 4 m stands, then places them in a single undoable batch. Reopen the editor to add more after selling out. Cancelling discards unpublished edits.

Run `node scripts/layout.mjs` after the offline build to exercise desktop and touch gestures, pricing, sales and reloads.

## Choose your director and team

Start with **Play free → Full setup**. Pick a portrait, enter your name or use **Customise character** to change your appearance and two specialities. To put your face on the figure, select **Customise character → Use a face photo**. Adjust zoom and position, then press **Save character**. The face moves with the head. This local crop is included in your game and exported saves. You can change or remove it in the same editor. The next step is **Choose your team**. Switch departments to compare candidates and weekly wages. Hire or remove people and open **Traits** beside anyone you have picked. A starting roster is suggested, and **Quick build** still skips setup.

Each person has 100 points of their own. Drag a slider to move whole points between unlocked traits. Each can hold up to 40, and you can lock up to three. Choosing Balanced, Driven, Planner or Mentor replaces the allocation and releases the locks. The preview shows a director’s effect on each department or a team member’s adjusted skill in their current job.

| Trait | Effect |
| --- | --- |
| Drive | Improves output, especially in Sales. A relentless pace can increase pressure. |
| Organisation | Improves planning and delivery, particularly in Operations. |
| Sociability | Helps Sales win exhibitors and Marketing reach visitors. |
| Empathy | Strengthens work relationships, supports morale and reduces conflict. |
| Composure | Helps people keep their energy under pressure and on site. |

**Team** shows the director’s pressure. Select a person to check theirs. Overtime adds pressure and time off relieves it. At 100, a conduct complaint can reach the director’s desk during planning. HR offers coaching or a written warning. Coaching moves points towards empathy and composure. A repeat incident after a warning can lead to a supervised improvement plan or dismissal. A dismissed employee leaves the hiring list until the next edition. If the board dismisses the director, appoint a successor to continue the same show.

![Choosing the director and assigning points](docs/director.png)

## Detailed office controls

Complete the six setup steps. Ask Julie for advice at each step. Try her suggested peak week or department budgets and undo her suggestions before booking. Select your director in the office to change your appearance later. The default 5,000 sqm hire yields 2,400 sqm of stand space. The rest covers circulation and services. Hire includes build-up, open and breakdown days.

A working week lasts 40 seconds. Play continues across quiet weeks. You can pause, accelerate, advance one week or run to the next decision. A call can arrive halfway through a week. Live play and skips stop for the same calls. You can close the call to inspect the team, plan or accounts while time is paused. Select a colleague in the room or on the roster to check needs, coach them or adjust assignments. The office shows the director and up to seven colleagues, or four colleagues in low detail.

### Managing the show budget

- **Finance → Running costs** shows weekly bills, amounts paid this edition and commitments through opening. The event budget includes the director’s salary at £66,500 a year. A new employee starts on the agreed date. People on leave stay on payroll. A person who leaves stops drawing salary. Notice payments and agency fees are separate expenses.
- **Office space** includes eight desks. Extra desks add two places. A larger studio adds six places and increases rent and utilities. Each overflow desk costs £95 a week. Software, phones, utilities and support also change with headcount. The office prices are game assumptions. Commission and sales travel are part of the Sales budget.
- **Cash before opening** estimates the lowest planning balance using signed invoices, café income, venue instalments, departmental spend and staff and office costs. The closing forecast also estimates future sales and show income. Once per edition before week 12, you can bring in up to five balances by offering a 2% discount. Their deposits stay intact and the discounted balances are marked paid.
- **Opening the next edition** carries your current staff and salaries forward and resets the cost ledger. Older saves keep the previous cash and total spend. The new itemised history starts when the updated game takes over.

Annual base salaries are rounded to £500 within a range set by role and skill. The bands use [Live Recruitment’s UK event salary survey](https://www.live-recruitment.co.uk/salary-checker) as a reference. Similar roles use estimated bands. The simulation uses 52 weekly payments, [employer National Insurance](https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027) at 15% above £5,000 and an [employer pension contribution](https://www.gov.uk/workplace-pensions/what-you-your-employer-and-the-government-pay) of 3% on pay between £6,240 and £50,270. It keeps the same assumptions across seasons and omits tax reliefs and individual exceptions.

Files has autosave, one manual slot, JSON import/export, low detail, sound and units. Saves stay on the current device. Browser storage is specific to the origin or local file. Export before moving files or clearing browser data. Mobile builds also write an app-private copy. Save format 2 migrates earlier format 1 data. Saves without a season enter the Spring launch, retaining any Spring date and otherwise using April. An older save that already discarded unsold plots at build-up cannot recover them. Keep a backup of any prototype save that used content outside this review.

## Running the detailed show

During planning, a cancellation can reopen the exact stand on your plan. Negotiate a waiting-list sale, refund the payment or keep a cancellation fee. Credit control can flag a missing balance in week 11. A payment plan pays out in week 8. A hosted sponsorship creates a job for the first afternoon. Deferring freight moves the problem to the first day of build-up. Check **Your decisions** or **Finance** for outstanding commitments.

A rival can approach your staff with a pay rise. An HR dismissal can leave a real vacancy. Arrange immediate cover through an agency, wait for a replacement or run a smaller team. During planning, staff may request holidays or need time off. Anyone away needs cover to maintain output. Overwork can lead to sick leave. The office roster shows who is available.

- **Build-up** runs for three days. Arrange access, cover sickness and complete the stand checks. Splitting the checks can leave gaps on the final day.
- **Event days** each have a morning and afternoon call. Check the crew rota and visitor count before advancing. Drag to orbit the hall and pinch or scroll to zoom.
- **Breakdown** covers removal and handover. Keeping staff late affects their energy and the debrief.
- **Post-show** returns to the office. Decide how the team recovers and how to approach renewals, then open results and review the decision log.

In 3D, watch contractors fit out plots and dismantle them. Select **Full hall** to see all crews or **Follow crew** to track a working plot. Tap a waiting plot to put it first in the next round. Select a visitor for their needs. The animation can be paused, accelerated or replayed without awarding extra sales. Advancing the turn finishes the remaining work immediately. The animation restarts on reload.

The game waits for an answer at each stop. Closing the panel lets you inspect the situation. Select **Decide** to return. The current shift and decisions persist across reloads.

## Edit the game

- Change the display title in `app.json`. The mobile sync script updates native display names.
- Edit `src/data/entitlements.ts` for the current Free feature split and allowed show and venue indices. Components query `can(feature)`. This review has no purchase state or unlock switches in browser storage. Dormant prototype modules are retained for comparison. Their old timing, commercial rules and tests do not define access in the review.
- Edit `src/data/venues.ts` for fictional venue names, sizes, hall counts and hire rates. Keep indices stable for saved games. The five ratings describe transport, hotels, prestige, loading access and local audience. Use an original sketch in VenuePicker.tsx. Preserve existing indices or supply a save migration.
- Append typed entries in `src/data/cards.ts`. Set phase, inclusive remaining-week or day bounds, optional condition and two or three choices. A numeric condition addresses an operations channel. Set cash, turnout, morale and score effects. The prototype card engine lives in `src/engine/live.ts` and is disconnected from the office checkpoint.
- Edit `src/data/config.ts` for balance, `src/engine/formulas.ts` for isolated business equations and `src/engine/game.ts` for the weekly model. The engine contains no scene or React dependencies. Rerun the test and balance commands after changing the model.
- See `src/models.ts`, `src/World.tsx` and `src/engine/office.ts` for character construction, animation and navigation. `node scripts/icons.mjs` regenerates native artwork with Chrome installed.

## Mobile

React, TypeScript, Zustand, Tailwind, Three.js and React Three Fiber share one game across web and Capacitor 8. Run `npm run mobile:sync` after web changes. Use `npm run android` with Android Studio and the SDK or `npm run ios` with Xcode on macOS. Set the signing team and confirm the provisional identifier before distributing. On Unix the Gradle wrapper may need execute permission. See [environment setup](https://capacitorjs.com/docs/v8/getting-started/environment-setup) and the [Filesystem plugin guidance](https://capacitorjs.com/docs/v8/apis/filesystem).

The offline game needs no credentials. The optional account service runs separately from the native app. Checkout and cloud saves remain disabled. See DECISIONS.md and CREDITS.md.
