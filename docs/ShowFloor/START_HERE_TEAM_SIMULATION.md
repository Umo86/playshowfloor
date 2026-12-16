# Show Floor | Give the team the keys

**Build prompt for the existing game · Career simulation update · Revision 2 · Live cash and human consequences · Based on design pack 3.4**

Use this file as the lead instruction for the next gameplay update. Read SHOW_FLOOR.md, TEAM_AND_EXHIBITORS.md and roster.json alongside it. This brief supersedes their career rules for routine quotes, scripted incidents and spending authority. Keep the eight-decision practice show as an isolated, teachable introduction. Preserve the illustrated portraits, website, accounts, film, existing careers and mobile support. Build working gameplay in the current project and run the tests. Treat the numbers here as starting values for playtesting.

## First priority • Make the passing day visible

**Review and fix the live simulation before adding more scenarios.** I should be able to sit at the CEO’s desk for one uninterrupted working minute and tell who worked, what changed, what it cost, what we expect to earn and who might need my help. Every visible update must come from actual gameplay. Never invent revenue, animate a false change or force someone to become ill just to fill a quiet period.

### What the current game does

I checked the career engine at commit 703d030. Reproduce these observations before changing it. Use a Free career with seed 123, hire Marcus, Oliver, Grace and Daniel, use the default venue and prices, accept the opening discount, keep the £800 daily ad budget and approve cover when requested. Advance in one-second steps and answer mandatory calls immediately.

| Moment | Sold | Event cash | Forecast profit | What changed |
| --- | ---: | ---: | ---: | --- |
| Opening offer | 8 | £486,100 | £173,081.93 | The offer is valued at full price. |
| Accept 90% | 9 | £487,848 | £172,241.93 | Cash rises £1,748 while forecast profit drops £840. |
| First Marketing update | 9 | £487,748 | £172,877.93 | £100 paid and 76 registrations added. |
| First full trading hour | 10 | £489,748 | £174,977.77 | A full-price sale adds £2,000 net cash after fitting. |
| Next morning | 14 | £496,008.72 | £167,651.77 | The saved report instead shows £168,451.77. |

These figures document the old build. Preserve the accounting identities when changing the sales model. Do not hard-code the sequence. Three defects to fix first follow.

1. The main header hides event cash. The day panel labels contracts as earned and committed costs as spent. A single feed message gets overwritten. Show cash and forecast together and retain the explanation.
2. The day report overstated the next morning forecast by £0, £400, £800 and £1,600 respectively when I tested those four daily marketing budgets. In `finishDay`, capture the finished day’s spend, close payroll and settlements, roll the budget and day forward, then calculate one reconciled forecast for both the report and the new day. Preserve the old spend in the report. Never reset it early or count it twice.
3. With seeds 1–30 and this team, Oliver was the first sickness case at 14:00 on day one in all 30 runs. The career’s `topic` and `ask` flow can create sickness just by asking to hear from the team. Generate incidents from simulation time and circumstances. Opening a conversation, checking a profile or dismissing a card must cause no new illness, stress or spending.

### Put the money on the desk

Keep four live indicators visible in the office, hall and decision views, including at 390 pixels wide. Use two compact rows on phones. Show **Event cash**, **Forecast profit or loss**, **Team satisfaction** and **Exhibitor satisfaction**. Show the clock, day progress and sold count nearby. Never hide the cash balance during the very decision that spends it.

- Event cash equals opening cash plus collected payments less actual outgoings. Show a signed movement with the worker’s name and reason. Tapping it reveals the last transactions, receivables, amounts owed and next payment due.
- Forecast profit equals signed income plus the expected value of remaining business and attendance less committed costs and expected costs still to come. Recalculate after each relevant transaction, missed selling hour, availability change, revised invoice or CEO decision. Remove the previous estimate before adding its replacement. Use remaining staffed selling hours, excluding closed periods.
- Show the difference from the previous forecast with its biggest cause. A full-price deal already forecast in full can leave forecast profit unchanged. Say “On target · £2,000 cash received after fitting”. A budgeted payment can reduce cash without hurting margin again. Never make both totals rise simply because a sale occurred.
- Use stable booking and invoice IDs for amendments and collection. Never match on editable text. A later £5,292 receipt on the discounted stand increases only cash and clears the receivable. An £8,400 contract renegotiated to £4,200 after a £2,520 deposit leaves £1,680 due. A full refund returns the deposit once. Apply fitting costs consistently to renewed space where the work is required.
- Keep receipts, signed sales, cash paid, committed costs and net cash movement separate. Daily opening cash plus receipts less payments must equal closing cash to the penny. Warn before cash runs out even if the forecast is profitable. Show the loss amount and one achievable recovery action when the forecast turns negative.

### Make people and time feel alive

A normal working hour lasts 37.5 active seconds. Use the existing quarter-hour boundaries, roughly every 9.4 seconds, for authentic updates. Show who is pitching, following up, checking a quote, booking a speaker, spending money, on a break or away. Use small portrait pop-ups, a brief highlight on the relevant amount or stand and a readable outcome. Keep the latest three events accessible with a full daily timeline. Give each event a unique ID. Respect reduced motion and never cover an unanswered question with a report.

Show a missed opportunity as clearly as a win. If no one sells, explain whether the cause was price, demand, a missed follow-up, no suitable space or no available staff. If Marketing spends £100 without acquiring a qualified lead, show the cost and weak result. If nothing meaningful happened, show what is in progress and when it is due. Clearly distinguish playing, paused, waiting for the CEO and no staff on duty.

At each working hour, snapshot assignments before updating anyone. Apply strain to the people actually covering work. Avoid blanket penalties and roster-order effects. Track individual energy, focus, morale, motivation and stress. Make a tired salesperson miss follow-ups, a pressured coordinator need help and a rested colleague recover lost ground. Show the name and operational effect. For four normal uninterrupted working hours under the current baseline, a worker with resilience 24 or below loses two energy and one focus and gains two stress before other modifiers.

Let a worker initiate a conversation when a real threshold is crossed. Show an actual face, department, short reason, intended action, cost, expected relief and lost working time. A tired worker might say “I picked up two of Oliver’s calls. Can someone take my afternoon briefing?” Only refer to assignments that happened. Give the CEO choices such as redistribute, pay for cover or cut scope. Follow up later with the same worker and the actual result. Save snoozes and cooldowns. Rotate relevant workers instead of repeatedly suggesting tea to the same healthy person.

Keep illness, recovery and family leave separate from conduct. Only a documented conduct process can lead to dismissal. An uncovered absence blocks that person’s work. A colleague who takes it on loses time for their own tasks. At return, stop cover costs, restore availability and let Julie report the handover.

### Required proof before sign-off

Run a full five-minute day at 1× and compare it with the same seeded sequence accelerated. Show timestamped changes at opening, after a sale, after a campaign charge, during an absence and at close. Check the four marketing budgets above. Confirm cash, forecast, satisfaction and the activity timeline agree in the UI, the ledger and a restored save. Test an unsold hour, a covered absence, a negative forecast and a profitable show with a temporary cash shortage. Run 30 different seeds and prove the same worker is no longer scripted to be sick every first day. Repeat a single seed to verify reproducibility. Show the daily report’s morning and closing scores, the largest movement, one human cause and tomorrow’s most urgent risk. Prioritise cash emergencies ahead of routine morale tips.

## 1. Give the CEO a team worth managing

I’m the unpaid CEO of one exhibition. Julie Bennett, my paid Event Director, manages the day. When I hire a brilliant closer, I want to see stands selling without my help. When that same closer takes credit for a colleague’s lead and promises free power, I want the people involved to come to my table. When I hire a careful Operations manager, I want to see which costs they prevented and how much they actually saved.

The goal is to **make a profit with team satisfaction and exhibitor satisfaction both at 75% or better**. The three results can disagree. A profitable show can leave the team exhausted. An expensive rescue can keep an important exhibitor for Autumn. A loss must be possible even with cash still in the bank.

Keep the surface simple. Show event cash, forecast profit, both satisfaction scores, a live story from the team and one next action. Put analysis behind Team, Money and the daily report. Keep the current five-minute active day, automatic overnight processing, one to three hires from six candidates in each of four departments, Spring and Autumn editions, and existing Free and Pro limits.

### A day the player should be able to experience

This is a possible sequence from one seed. Other careers should differ.

| Time | What happens | What the player sees |
| --- | --- | --- |
| 09:15 | Marketing spends £100 of an £800 daily budget. | Grace’s portrait and the actual number of registrations. No pause. |
| 10:00 | Marcus sells a 24 m² stand at £350/m². | The stand changes colour. £8,400 signed, £2,520 received. No approval. |
| 10:30 | Oliver catches duplicated labour in a supplier quote. | “Same crew, same hours. I’ve got £1,600 off the build.” The estimate and deposit update. |
| 11:00 | George recognises a buyer James claimed as his own. | Their portraits appear together. Julie explains who sourced the lead, who closed it and what is at stake. |
| 14:00 | An employee falls ill. | If work is covered, Julie sends a return date. If the only closer is out and a major bid expires today, she requests a decision. |
| 16:00 | A late artwork change threatens a £2,400 reprint. | The CEO chooses who pays or accepts a visible service compromise. |
| 17:00 | The day closes. | Actual deals, costs, cash, margin, team strain and one priority for tomorrow. |

## 2. Decide who has authority

Check these rules whenever an employee wants to act. Use defaults immediately. A new player should never have to configure spending permissions to start.

| Owner | Do automatically | Bring to the CEO |
| --- | --- | --- |
| Sales | Prospect, qualify buyers, price published space, follow up, sign within policy and chase deposits. | A concession above 5%, a deal below the margin floor, exclusivity, special credit, a strategic cancellation or a disputed commercial promise. |
| Operations | Compare equivalent bids, negotiate, book within the approved scope, check invoices and resolve small overruns. | An unapproved extra above £750, exhausted contingency, reduced service, a threatened opening or an unaffordable commitment. |
| Marketing | Spend within the daily limit of £0, £400, £800 or £1,600. Measure qualified demand and visitor registrations separately. | A budget increase, weak results requiring a change of strategy or a substantial side event. |
| Content | Confirm speakers, arrange routine cover, run sessions, publish updates. | A lost headline speaker, a costly replacement, loss of promised content or a serious sponsor conflict. |
| Julie | Coordinate cover, mediate minor disputes, chase deadlines and report results. | Salary changes, exceptional bonuses, unresolved disputes, permanent replacements, irreversible choices or material financial exposure. |

Apply the strictest relevant rule. Escalate a new proposal that would turn a positive forecast negative, materially worsen an existing loss, break a cash commitment, risk at least five satisfaction points or jeopardise an important account. Flag a deal of £20,000 or more for review when it carries unusual terms or delivery risk. A routine full-price sale with standard terms can still close automatically.

Use a **£5,000 contingency allowance per edition** for small, unplanned costs. The allowance limits how much Julie can authorise without asking me. It adds nothing to cash or costs. Aggregate related items by root cause, even across invoices. Three £400 lines for one rush job require approval. A mandatory invoice already incurred must be recognised. Ask how to recover the money or protect the show, rather than offering a fictional option to erase it.

## 3. Make each worker behave like a person

Keep the existing five attributes, each from 5 to 40, totalling exactly 100. Do not give the player more sliders. Derive behaviour from the actual profile, live conditions, personal history and the current event. Names below illustrate the original roster. Players can customise the workers, so never tie behaviour to names or portraits.

| Trait | Strength | Concern or request it can create |
| --- | --- | --- |
| Ability | Converts complex buyers or catches costly mistakes. | A strong performer with recent wins may ask for a raise or a bigger account. |
| Drive | Starts more conversations and pushes deadlines. | A driven worker who feels overlooked may seek commission, a bonus or ownership of a deal. |
| Reliability | Meets deadlines, checks terms and updates handovers. | Low reliability can leave a quote unanswered or miss the early-order rate. High reliability can surface a warning in time to act. |
| Teamwork | Shares credit, helps colleagues and covers gaps. | A helpful person carrying too much may request headcount or time off. Low teamwork increases friction over shared work. |
| Resilience | Maintains output through a difficult build. | Sustained pressure can still produce fatigue. Lower resilience makes rest or practical help more urgent. |

Keep a small per-worker history of wins, contribution after direct costs, workload, handovers, recognition, pay changes, broken promises, open requests and return dates. Keep a relationship score only for pairs who have actually interacted. Begin neutral. Remember how a dispute was resolved into the next edition.

Use the existing readiness calculation, one action per person per working hour, stress penalties, recovery and one-condition-at-100 limit. A tired star can underperform a rested colleague. Someone away contributes zero. Paid cover restores 85% of that role’s normal capacity and costs £180 per covered day. Never count both the absent person and the replacement as productive.

### How employees approach the CEO

At the daily review, consider eligible workers. A request needs a trigger. Weight the likely requests using the current situation.

- **Pay review.** Eligible after three successful sales, a significant verified supplier saving or two days carrying extra work. Raise the weight for high drive, contributions above target, earnings below comparable roles and unrecognised work. Reduce it after a recent raise or a promise kept. Someone asking for pay needs a credible reason they can name.
- **Help or leave.** At energy below 35, focus below 36 or stress above 72, prioritise recovery. At moderate strain suggest a chat, break, help with a deadline or recognition. A reliable worker may ask before a failure. A guarded colleague might wait until a handover slips.
- **Ideas.** A collaborative worker can offer to mentor a junior. A driven salesperson may propose a buyer breakfast. A careful Operations lead can propose consolidating freight. Attach a cost, benefit, owner and deadline.
- **Personal circumstances.** Draw short illness, recovery, family leave and planned holiday from eligible calendars. Illness and family leave are independent of personality, protected characteristics and appearance. They create a staffing problem. They are never misconduct. Do not invent allegations about real nominees.
- **Memory.** A salary request can recur only after ten working days or a promised review date. Keep at most one open compensation conversation per worker. An accepted raise carries forward. Put explicit promises in the diary, show the deadline and reopen the same conversation when it falls due. Honour boosts trust. A missed promise reduces trust and can prompt a retention conversation.

**Example • James Walker, Sales Manager**

“I closed three accounts this week and I’m covering two more while George is off. Can we talk about my pay?”

1. **Raise salary by 5%.** On £55,000, show £57,750 a year. With ten payroll days left, the extra cost is about £88.39 including the game’s 17% employer costs on a 364-day basis. Apply from the agreed date. Improve happiness and retention.
2. **Give a £950 bonus.** One immediate expense. Reward the result, leave base pay unchanged and remember the decision if others did the same work.
3. **Agree a target and review date.** No immediate expense. Track specific deals or margin. Returning with no review damages trust. Never let repeated deferral become a free morale boost.

Give each pay agreement a unique ID. If the worker leaves, close unresolved personal requests cleanly. Keep already-earned compensation in the accounts.

## 4. Let Sales handle buyers from enquiry to signature

Replace the single department-wide sale roll with a finite pool of fictional exhibitors and individual sellers. Publishing a stand makes it eligible for sale. The CEO can change prices, amend available inventory, set priorities or approve an exception. Pushing a button repeatedly cannot create a new buyer.

1. **Create demand.** Use qualified exhibitor enquiries, returning accounts, outbound prospecting and relevant marketing leads. A visitor registration is not a stand buyer. Give each prospective buyer a budget, size range, preferences, deadline and account history.
2. **Assign an owner.** Give each active salesperson one work slot per working hour. Spend it on an expiring follow-up first, then a new qualified lead if one is available. A high-drive rep can earn an extra slot with probability `clamp((Drive − 15) / 50, 0, 0.40)`. Scale opportunity volume to available inventory and the planning window. More staff cannot duplicate demand.
3. **Match a stand.** Only sell published, free, suitable space. Exclude drafts, facilities, blocked areas and other buyers’ holds. Respect the actual area, rate, premium, location and fit-out cost. Keep one live offer per buyer and one exclusive hold per stand. Revalidate after concurrent layout edits and before signing.
4. **Convert or follow up.** Resolve against the assigned person’s skill, readiness and the buyer’s commercial fit. Follow-ups consume time. A missed deadline can lose the account. Record one short reason for a lost deal. Use the same conversion model in the forecast and the live engine.
5. **Sign within authority.** Permit a concession up to 5% only when there is a buyer objection, a viable contribution margin and no exceptional promise. Start with a 20% direct margin floor after fitting, included extras and commission. Prefer asking price. A weak negotiator may concede too early. Track net margin as well as deals won.
6. **Report the result.** Attribute the lead, close and contribution to real staff. Deposit collection and balance payments update cash. Eight starter bookings and returning contracts belong to the opening book. They cannot count towards a salesperson’s new-business target.

### Starting conversion model

For each unique qualified offer, use the following as a tunable baseline. Here clamp means limit the first value between the second and third. Apply each multiplier once.

```text
skill = 0.32 + 0.014 × (Ability − 20) + 0.006 × (Reliability − 20)
priceFit = clamp((marketRate / effectiveRate) ^ 1.5, 0.25, 1.20)
conversion = clamp(skill × readiness / 80 × priceFit × buyerFit × handover, 0.04, 0.85)
```

Use £350/m² as the initial benchmark, 1.0 for an ordinary suitable buyer and 1.0 for a clean handover. Apply the formula only after eligibility and budget checks. Impossible deals, absent sellers and exhausted inventory have zero chance. Model a poor handover with a lower multiplier or a lost work slot, never both for one mistake. Use drive for volume and teamwork for handovers. Avoid multiplying again by the old summed Sales capacity.

At equal price and readiness 80, James Walker has a 50.2% baseline close chance and Emily Harris 28.2%. Emily’s teamwork should still make a mixed team attractive through mentoring, recoveries and shared work. George Foster can find more buyers but rush a quote. Marcus Reed can win a deal and leave a paperwork problem. Strong sellers should win on average, weak sellers should sometimes go a full day without a sale, and an overpriced floor should challenge everyone.

**Sales exception • Stand S1**

“The buyer will sign today for £7,560. Our quote is £8,400. Can I take the discount?”

- **Accept.** Reduce forecast profit by £840 with other inputs fixed. Sign £7,560. Collect £2,268 now and leave £5,292 due. Book the £520 shell fitting once. The direct contribution before any other extras is £7,040.
- **Hold price.** Show a probability-weighted outcome. The buyer can sign at £8,400, negotiate again within the same case or walk. Do not reveal the random result in the preview.
- **Release.** Remove the live offer. Return the stand to the market at its time-weighted sales potential. The replacement buyer might never arrive.

The first discount can remain in practice. In a live career, only genuine exceptional offers get this card. Stop automatically asking the CEO for a corner deal at every launch.

## 5. Make conflict come from real work

Use one shared lead, disputed cost, missed handover or broken promise as the cause. Record both participants, what happened and the effect on the show. Increase friction for low teamwork, high stress, repeated unfairness or competing incentives. Reduce it after successful collaboration, mediation or fair recognition. Julie tries to settle minor issues first. Escalate a repeated dispute, a threatened account or a serious operational consequence.

**Two Sales staff.** George found a buyer and logged the first meeting. James took over while George was away, signed the deal and claimed all the credit. Show both portraits, the deal history and the existing commission pool, if any.

| CEO response | Immediate result | Follow-up |
| --- | --- | --- |
| Split the existing credit 40/60 | Recognise both contributions. Keep total commission fixed. | Better cooperation on the next shared lead. James may resist if he expected full credit. |
| Back the closer | James stays motivated. George loses trust. | George becomes less willing to hand over warm prospects. |
| Ask Julie to mediate and agree ownership rules | Use one working hour from each participant. Two follow-ups may be delayed. | Reduce future ownership disputes and show the result two working days later. |

**One salesperson.** Never invent a second rep. A Sales lead might offer free electricity to secure a stand. Operations finds a £1,200 charge outside the package. Ask whether to honour it, negotiate a shared cost or remove it with the buyer’s agreement. Record the actual cost, account reaction and relationship between Sales and Operations. A declined promise cannot silently become a signed commitment.

**Across departments.** Marketing may sell a packed theatre while Content has just lost the keynote. Operations may reject Sales’ plan for a late stand move. Give each side a reasonable motive and a practical resolution. Use the same worker portraits and actual affected stands or sessions. Suppress duplicate disputes for the same pair and cause for at least two working days.

## 6. Let Operations protect or destroy the margin

Use the existing build contractor, signage, security, event staffing, cleaning and audiovisual packages. Preserve the three supplier choices, 30% deposit and the £75,000 combined standard baseline. Give Ops a named lead, an approved scope, supplier inclusions, order deadlines, a workload and authority to negotiate. Keep a recommended plan for players who prefer delegation.

- **Before signature**, capable Ops can consolidate orders, catch duplicates, secure early rates and negotiate 1–5% off an equivalent eligible scope. Use one saved negotiation result per supplier and scope. Cancelling, reopening a panel or swapping the lead cannot reroll it.
- **During delivery**, reliable staff catch wrong dimensions and missing items early. Poor handovers, late changes, high workload, an uncovered absence or fatigue can cause reprints, premium freight, extra shifts, repeat installation or late-booking fees. Record who noticed the issue and how much time remains to fix it.
- **At breakdown**, reconcile returns and overtime against actual bookings. A careful team can dispute a duplicate hire charge, obtain a documented credit or prevent a missing-equipment claim. A credit reduces that expense. Prevented spend is a separate informational measure.
- **Make supplier tiers meaningful.** Preserve base delay risks of 18%, 8% and 3% for budget, standard and premium. Specify exclusions, support hours, recovery costs and possible service effects. Check the included scope before billing overtime. Give cheaper suppliers genuine downside in tight builds. Never reward dropping essential coverage.

Start with this model for each relevant order milestone, using the assigned lead’s attributes. Higher workload comes from extra area, late sold stands and unresolved changes. Support staff reduce workload and improve handovers. An empty department receives no skill bonus and requires Julie to find cover.

```text
execution = clamp(((0.40 × Ability + 0.35 × Reliability + 0.15 × Teamwork
                  + 0.10 × Resilience) / 20) × readiness / 80, 0.45, 1.55)
load = clamp(requiredHours / availableQualifiedHours, 0.75, 1.75)
delayRisk = clamp(supplierBaseRisk × load / execution, 0.01, 0.65)
```

Handle zero available hours explicitly. Stop the uncovered task and arrange cover or escalate its deadline. Draw once per genuine milestone. Resolve prevention, mitigation or extra cost in that same case. Remove the older blanket relief charge for a cause now handled here.

**Example • Oliver Grant negotiates the build.** A £32,000 scope becomes £30,400. Pay £9,120 now with £21,280 remaining. Forecast profit rises £1,600 versus the approved baseline. Post the lower contract expense once. Do not also add £1,600 as revenue.

**Example • Late branding.** A late change puts 28 signs at risk. A reliable team catches it before print and pays £180 for amended proofs within authority. A missed deadline leads to a £2,400 rush quote. Show the CEO the full reprint, £650 replacement panels with a visible quality compromise, or an exhibitor-funded revision with a stated relationship risk. Record a single selected outcome. Never charge both the prevention and recovery paths for the same job.

## 7. Generate surprises without turning the game into a quiz

Use a seeded event scheduler. Keep the introductory practice sequence deterministic. In careers, replace fixed day-two leave, day-three withdrawals and arbitrary day-four dismissal with eligible incidents. Do not run a separate full-probability roll for every employee every hour. That would unfairly punish a larger team.

Start with two opportunity windows per working day at varying times, never both together. At each window try one eligible story with a 35% planning, 55% build, 50% open or 35% breakdown chance. Reduce the rate during long, uneventful planning periods. These values are game tuning, not real-world statistics. A window may produce good news, bad news, a suggestion or nothing. Actual contractual deadlines, supplier checks, return dates and promises run independently.

Select eligible types, then the relevant person or account. Start at weight 1. Double the weight for one clear warning sign and cap at 3. For example, a high performer with unrecognised wins is more likely to request a bonus. An overloaded, understaffed build is more likely to need help. At each day’s opening, try a single independent 8% short-illness draw across the whole team, then choose one eligible worker uniformly. Exclude workers already away or just back within two working days. Use 1% per working day for the long planning modes. Draw longer absences separately, much less often, with advance notice where appropriate. These are gameplay probabilities only. Avoid repeatedly selecting the same employee. A strong team can encounter external shocks but should be better at spotting and limiting the damage.

| Phase | Example trigger | Consequence and practical response |
| --- | --- | --- |
| Planning | A buyer misses a deposit deadline | Sales chases payment automatically. If the hold is valuable and expiring, extend it or relist. Never collect a deposit twice. |
| Planning | A confirmed exhibitor withdraws | Apply the signed terms, adjust the outstanding balance, handle any refund and let Sales seek a replacement. |
| Planning | A colleague reports illness | Set a real return date, usually 1–3 days for a short absence. Reassign leads, arrange £180/day cover or accept reduced output. |
| Planning | A key employee requests longer leave | Show dates, payroll and cover through the next edition. Offer handover time, temporary recruitment or a smaller programme. |
| Planning | A campaign produces low-quality enquiries | Marketing recommends retargeting, pausing spend or changing the offer. Measure future qualified leads. |
| Build | A delivery slot is missed | Use supplier recovery if included. Otherwise compare £1,850 evening freight with resequencing and a delay risk. |
| Build | A supplier bills for duplicated equipment | Check the actual order. An early dispute can remove £900 before payment. |
| Live | A popular session strains the entrance | Approve £1,200 for extra hosts, move available staff or accept missed meetings. Track real footfall and pressure. |
| Live | Several exhibitors report poor leads | Reroute a buyer tour, fund a demonstration or offer capped service credits. Rebooking depends on the result. |
| Breakdown | A rental item is missing | Check the return record and arrange a collection. Confirm liability before charging replacement. |
| Post-show | A buyer praises a helpful employee | Recognise the worker, record the reason and improve the chance of a renewal or referral. |

Target one or two genuinely important CEO questions per normal short-career day. Allow quiet days. Show small wins, mistakes and routine costs through the activity feed. Queue cases by deadline and consequence. Merge related items. Show one decision at a time. Never discard an urgent exception to meet a pacing target. Revalidate each case when shown. If the work was already handled, close it with an explanation.

Save each incident’s unique ID, cause, phase, owner, affected people or supplier, trigger, deadline, risk, selected outcome, financial entries and follow-up. Carry the seed, pending queue and cooldowns across reloads. A pause, preview, save import or speed change cannot trigger a fresh draw. During previews, operate on a copy. Never post money or advance the actual random stream. Use independent seeded streams for demand, staff, suppliers and buyer outcomes so an unrelated action cannot reroll a live deal.

## 8. Make consequences visible

- **Routine work.** Display the real worker’s portrait, department, short action and amount. Animate the affected stand, budget or satisfaction meter. Examples include “Marcus sold S12 · £8,400 signed” and “Claire caught duplicate hire · £900 avoided”. Keep the clock moving and group repeated messages.
- **CEO interruption.** Pause, show the actual worker beside the table, and include the other person in a conflict. Include two or three brief options and Julie’s recommendation with its reason. Reveal the immediate cash change, forecast change and relevant satisfaction changes. Label uncertain amounts as estimates. Show enough detail to understand an annual raise or multi-day commitment.
- **After the answer.** Show a short reaction, update the actual forecast and note the next action. A missed promise, lost lead or recovered client should feature the same person later. Use restrained motion, readable labels, keyboard and touch controls, reduced-motion support and no overlapping dialogs.
- **Daily close.** Keep the existing five-minute day and latest 14 reports. Show signed revenue, costs, net, cash movement and forecast. Add deals won and lost with the main reason, discounts, margin, actual Ops savings, extra spend, net budget variance, staffing gaps and one risk to act on tomorrow. Make a report easy to reopen without blocking a decision.
- **End of show.** Show realised profit or loss, satisfaction, retained accounts and three concrete reasons for the result. Tie testimonials to actual incidents. Carry forward pay changes, ongoing leave, promises, relevant relationships and renewals. A bad season must still allow a recovery attempt.

### Financial rules

Use the existing ledger as the source of truth. Use integer pence or the existing money-rounding boundary consistently. Compare agreed spending with an equivalent approved scope. Keep cash paid, contracted cost, remaining liability, expected future cost, prevented spend and negotiated savings distinct. Separate scope changes from supplier performance.

A £1,600 saving followed by a £2,400 extra cost leaves Operations **£800 over the original budget**. A £5,000 reserve does not erase that loss. Adjust deposits against balances. Never pay twice for the same charge, staff cover, commission, withdrawal or renewal. If an outstanding liability is unavoidable, recognise it even when cash is insufficient. Show a cash warning and recovery choices. A poorly run show can end in the red without an automatic bailout being counted as profit.

## 9. Build against the current project

Read the current source first. Preserve the public career entry points and the current save and restore paths. Prefer small pure functions for lead handling, staff requests, Operations orders and case scheduling. Reuse the active simulation and ledger.

- In `src/sunset/simulation.ts`, review `hour`, `activity`, `launch`, `quoteBuyer`, `book`, `capacity`, `ask`, `topic`, `speaker`, `resolve`, `contract`, `closeDay`, `totals`, `forecastChoice`, `dailyReport`, `nextSeason` and `parseCareer`. Remove superseded rolls and duplicate postings. Keep `rehearsal` and `playPractice` isolated.
- Update `Sunset.tsx`, `StaffMoment.tsx`, `Daily.tsx` and `Floor.tsx` in that folder. Turn manual routine quoting into Sales follow-up. Highlight affected plots and accounts. Keep unrelated editing available. Update the activity feed and replace arbitrary rotating speakers with the actual person or Julie.
- Migrate existing version 31 careers safely. Preserve standing commitments and any unresolved offer. Add defaults for ownership, disputes, incident history and spending authority. Give historical deals a neutral owner if attribution is unknown. Keep approved community workers’ identity separate from fictional conduct.
- Keep the web and mobile simulation identical. Pro may accelerate time but must stop for the same consequential questions. Keep the free game fully playable. Do not introduce new paid features, real purchases, external services or a new company management layer for this update.

## 10. Prove that team selection matters

Add deterministic tests to the active simulation suite and browser checks. Run the existing build, automated tests and desktop and phone-sized browser flows. Include a short balancing report with reproducible seeds and actual outcomes.

1. **Role quality.** Run 100,000 equivalent qualified offers per example seller. At neutral fit and readiness 80, James and Emily should be within two percentage points of 50.2% and 28.2%. Across at least 1,000 matched seasons compare strong, weak, mixed and exhausted teams. Report conversion, contribution after discounts and labour, lost leads and zero-sale days. Compare the same inventory, qualified demand and prices.
2. **Autonomy.** Without CEO clicks, a healthy team can close routine deals. Zero staffed Sales means zero new closes. One buyer can never occupy two stands. No draft can sell. A two-person team cannot reach a guaranteed close merely through headcount.
3. **Price integrity.** Prove the £840 discount, £2,268 deposit and £5,292 remainder. Test both outcomes of holding firm, release, cancellation, resale, credit and an unprofitable season. Changing a forecast must never credit cash.
4. **Ops.** Compare identical orders, load and seeds for strong and weak leads. Show that strong Ops earns more equivalent-scope savings and suffers fewer avoidable overruns on average. Verify the £30,400 contract, £9,120 deposit, £21,280 balance and £800 net overrun example. Test no available Ops, no contingency, split invoices and included supplier recovery.
5. **People.** Force an absence, a 5% raise, a bonus request, a broken promise and a conflict. Test one and two salespeople, leave crossing editions, paid cover ending on return, mediation, a second dispute and both successful and unsuccessful interventions. No relationship or pay change may be applied twice.
6. **Pacing and reliability.** Identical seeds and choices must agree at identical simulated times at normal speed, after save and reload and after Pro advances. Preview choices repeatedly, double-tap answers and reload during a dispute. Verify the same cash, queue and random outcomes. The practice show cannot change career finances or employee history.
7. **Player experience.** On mobile and desktop, demonstrate a routine sale with no pause, a named employee requesting help, a two-person dispute, a supplier saving, an unexpected invoice and the following day’s report. The player should be able to explain why the forecast changed without opening a spreadsheet.

Deliver the working update, tests, short balance report and a list of anything still unverified. Keep the player’s job simple. Hire well, listen when it matters, decide how much to spend and see what the team does next.
