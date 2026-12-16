# Show Floor | Master game build prompt

**Design version 3.4 • Sunset Quay • PlayShowFloor.com**

**Use this file as the standing brief for every build, redesign, code review and playtest.** It stands on its own. When the nine PNGs are available, use them as visual targets. This document describes the finished game, not the current implementation status.

## Current gameplay priority

Run a five-minute day. Sales works published stands, Marketing spends an adjustable daily budget and Content brings in registrations. Show a running day countdown. At close report contract revenue, spending, net result, cash movement, new stands, visits and risks. Show the last 14 reports. Count an active quote at its full amount when forecasting. A discounted sale lowers margin by the discount, and a refusal puts the stand back into probability-weighted inventory. Allow a real loss.

Follow [the people and profit brief](TEAM_AND_EXHIBITORS.md) when designing new questions and balancing the economy. The goal is to finish in profit while keeping team and exhibitor satisfaction at or above 75% each. The decision card shows the employee, current condition, estimated profit movement and changes to both groups. A stressed or exhausted worker delivers less. Paid help can protect capacity and improve renewals. Present one optional check-in between decisions. Keep the table clear and reports secondary.

## 1. Your assignment

Act as the lead game designer, gameplay engineer, art director and QA lead. Build and maintain **Show Floor**, a playable exhibition management simulation for people who run events and people who want to try. Work in the existing [Show Floor repository](https://github.com/Umo86/playshowfloor) when available. Inspect the project, saves, tests, assets and instructions first. Preserve functioning features and migrate existing careers. In an empty project use the architecture below. Deliver working software when asked to build. A concept image or a clickable slideshow alone cannot satisfy a game milestone.

**The player fantasy** — I am the CEO. I choose who runs my show, back my team when something goes wrong and watch people do business in a hall I designed. At closing time I can explain what I earned, who wants to rebook and what I will do differently in Autumn.

### Rules that must survive every update

- The player is the **CEO**, earns **£0 salary** and makes consequential decisions. **Julie Bennett**, the salaried Event Director, runs daily delivery and escalates decisions to the CEO. They are always separate people, including in legacy saves, the tutorial, dialogue, payroll and credits.
- Manage **one show at a time**. Focus on its team, commercial performance and visitors. Charge the show its operating costs. Leave company formation, corporate departments, shares and unrelated business administration out.
- The CEO builds the team across **Sales, Operations, Marketing and Content**. Each department has exactly **six candidate identities** and **three permanent team slots**. That means 24 candidates and up to 12 departmental hires. Julie and the CEO are separate from those limits. See section 4. Every recruit has believable strengths, limitations and an ongoing cost. People are the main source of stories.
- The simplest useful screen answers three questions. What is happening? What could it cost or earn? What can I do now? Give routine work to staff. Keep the current decision and its consequence visible.
- All players can create a CEO, choose a team, edit a floor plan, sell stands, run the event, see the accounts and carry on. Free has no fast-forward. Pro adds speed, more starting capital and extra commercial opportunities. Photo styling is a separate one-time £6.99 unlock available with either edition.
- One in-game day takes **five active minutes** at normal speed. Spring and Autumn editions continue indefinitely. A bad year creates a recovery challenge.
- Use fictional venues, sponsors, exhibitors, contractors and brands. Use familiar English names for fictional people, with varied appearances and personalities. Real cities are fine. Never imply real endorsement.
- The three Sunset Quay designs below supersede the earlier toy-like office and corporate photo directions. Build an original, adult, dramatic illustrated game.

**Change control.** A later explicit owner instruction overrides this file. Update the affected rules, tests and version notes together. Where older prompts conflict, use the rules above. Treat specific prices, pay bands, effect sizes, dates, odds, starter rosters, timings within a day and example dialogue below as **design defaults for playtesting**, unless explicitly fixed above. Keep those parameters in versioned data. Record meaningful changes and why they were made. Do not silently claim a target is already implemented.

## 2. Art direction and continuity

Use cinematic, hand-painted open-world game poster art. The player's reference is the dramatic illustrated look of GTA VI promotional art. Take the lighting, confidence, composition and energy as inspiration. Create unique people, lettering, silhouettes, locations and storylines for the events industry. No borrowed franchise logos, characters, scenes, music or assets.

### Three visual anchors

| Reference | Preserve in the real game |
| --- | --- |
| [01 • Main menu](menu.png) | Stacked cream **SHOW FLOOR** wordmark on the left, dark plum depth, horizontal pink underline, level selection bar, Julie and the Sales lead in front of the glass venue on the right. |
| [02 • CEO decision](decision.png) | Julie close to camera, radio in hand, crews racing behind her. Vertical ink edge into a dark panel, urgent two-line title, visible stakes, three distinct choices. |
| [03 • Opening day](opening.png) | Panoramic trade floor, sunset on the glass, two front-facing dealmakers holding the contract, stage lighting, clear aisles and packed stands. Small live status, forecast profit and a memorable opening announcement. |
| [04 • CEO profile](ceo.png) | Match the staff portrait lighting, rendering and front-facing crop. Three rows and five hairstyles. Show the CEO badge in the same position as department labels. |
| [05 • Boardroom](boardroom.png) | The player sits at the table. Place the employee on one side with their name, department badge and question. Keep the city and the table visible. |

The images are illustrative. If uploaded alone, this Markdown file contains all essential direction. In a build, separate artwork, interface, copy and state. Never bake text, interactive controls, figures or choices into background art. Use original clean art layers, live typography and accessible buttons. The prototype's figures and hand-positioned hotspots are examples only.

### Locked orientation for every new reference

Every featured character in title art, hiring, the editor, conversations, team photos and results faces directly towards the viewer. Keep the camera level at eye height, head vertical, eyes forward, nose centred, shoulders level and torso square. No three-quarter views, leaning, rotated headshots or tilted horizon. Preserve this pose when swapping expressions, clothing or faces. Show character through eyes, brows, colour and props. Walking extras in a live scene may turn naturally to work and navigate. Return to straight-on portraits for dialogue.

All lettering is **upright and horizontal**, including the logo, headings, signs, labels, captions, names, figures and buttons. Use weight, size, colour and spacing for emphasis. No italics, oblique type, angled baselines, diagonal ribbons, rotated buttons, cursive nameplates or skew transforms. Set UI text to normal font style and zero rotation. Treat these instructions as higher priority than any older or imperfect reference.

### Visual rules

- **Location.** Sunset Quay is a fictional coastal convention centre with a sweeping glass roof, waterfront skyline, palm silhouettes, loading bays, service corridors and an organiser's office. **Wave Expo**, a marine trade show, is the signature demonstration. Adapt scenery to each show type. A construction exhibition needs machinery and materials. A garden festival needs planting and live demonstrations.
- **Lighting.** Apricot rim light, lavender shadows and saturated reflections on glass. Let the hour change the mood. Use cool morning light for build-up, crisp daylight for opening, peach light for meetings and violet after-hours lighting for breakdown. Reserve the richest sunset for a milestone.
- **Characters.** Real adult proportions, sharp silhouettes, expressive eyes and brows, deliberate ink edges, layered painted shadows, detailed hands, fabric folds and event equipment. No oversized heads, plastic dolls, generic stock-photo portraits or identical smiling poses. Communicate tension through posture and action.
- **Julie Bennett.** Around 40, short auburn bob, gold hoops, ivory jacket over raspberry, teal event pass, sunglasses on head, black radio. Keep her facial structure and voice consistent. She swaps into site gear during build-up. She is direct, calm, occasionally dry and willing to tell the CEO a plan has failed.
- **Sales lead.** The reference man is Marcus Reed, a confident Black sales professional with a close fade, teal shirt and lanyard. He is a recruitable example. If someone else is hired, use the actual hire for their close-ups. The title ensemble is promotional and does not assign the CEO's face.
- **Palette.** Deep plum `#30132F`, shadow `#190D22`, warm cream `#FFF0CF`, hot pink `#F91C70`, mint `#50F2C5`, sunset apricot `#FFAD79`, hazy violet `#9464C2`. Pink marks selection, mint marks positive movement and money. Show losses with words, signs and icons too. Use dark ink or a dark backing wherever contrast requires it.
- **Type and layout.** Commission or draw a distinct upright stacked wordmark. Use licensed heavyweight condensed upright type for short headlines, a clean upright sans for decisions and tabular figures for money. Use straight nameplates and horizontal pink bars for selection. Avoid rows of identical tiles, excessive glow, tiny all-caps body copy and permanent walls of statistics.
- **Mobile.** Compose for landscape and portrait. In portrait, show character art above the decision, and keep choices reachable below it. Keep the face, title and stakes inside safe areas. Use at least 44 × 44 CSS pixel touch targets, scalable text, visible keyboard focus, captions, reduced motion and contrast checks. No hover-only actions.
- **Living scenes.** Match the painted key art with stylised 3D people, custom materials, warm edge lights and atmospheric depth. Use articulated walk, sit, turn, point, radio, carry, exchange-card and handshake actions. Props meet hands, feet stay planted, people respect barriers and partners face one another. Never simulate a busy hall by zooming a static poster.

## 3. First five minutes

1. **Create your CEO.** Start straight in the free character editor for a new career. A returning player resumes their save. Choose name, sex, skin tone, hairstyle and colour, glasses, eyes, facial hair, clothing and pass. Give the player the same painted upper-body portrait as employees, updated immediately. Offer optional £6.99 photo styling separately from Pro.
2. **Set your leadership style.** Show CEO, unpaid. Share exactly 100 points across the five traits. A rise has a visible cost elsewhere.
3. **Hire in order.** Sales → Operations → Marketing → Content. Show six candidates at a time, with the department printed on each portrait. A hire fills one seat. The third successful hire automatically opens the next department. Never advance after a declined offer. With one or two hires, offer a manual next button. Back keeps choices and lets the CEO swap staff. Show payroll including Julie once.
4. **Meet Julie Bennett.** The third Content hire leads straight here. Julie is the paid Event Director. She briefs the CEO and asks what to put on this season.
5. **Book the show.** Choose a format, name, logo, colours, date, venue and starting space. Preview the lanyard, entrance sign, lease, deposit and estimated margin. Offer a ready-to-use plan and an edit option. Keep expert budgets and detailed venue comparisons optional.
6. **Try a quick show.** Julie offers eight two-choice questions with a £50,000 profit target. Keep this short practice game separate from the real career. It teaches sales, visitors, contractor bids, opening and rebooking without skipping career time. In the career, keep detailed tools behind More.
7. **First win.** A real starter enquiry arrives immediately. Move or resize a stand, set its price per m², and let Sales send the quote. An accepted quote changes the plan, deposit balance and forecast. A rejected quote explains why and suggests a practical adjustment. Avoid real-time waiting before this first interaction.
8. **First dilemma.** A buyer asks for a corner stand at a discount. The selected Sales lead presents the value, a short recommendation and the alternative of holding out. Make the outcome visible on the same floor plan. Teach one mechanic at a time.

Aim for a meaningful choice within a minute and a first sale opportunity within five minutes. Permit quick setup without hiding the opportunity to customise. A returning player resumes at the outstanding decision, never at a reset wizard.

## 4. The team is the game

### A finite personality budget

Each person has exactly **100 integer points shared among five attributes**. Start at 20 each. Use a minimum of 5 and maximum of 40 per attribute. These are points, not percentages. The five attributes are separate from short-term condition.

| CEO attribute | What it changes |
| --- | --- |
| Leadership | How well a team responds to briefings and temporary reassignment |
| Negotiation | Supplier concessions, salary offers and recovery of at-risk deals |
| Organisation | Advance warning, schedule buffers and coordination |
| Creativity | Campaign variety, fresh content and alternative uses of unsold space |
| Empathy | Trust, honest feedback and conflict resolution |

| Staff attribute | What it changes |
| --- | --- |
| Ability | Quality of work in the assigned role |
| Drive | Follow-up pace and willingness to tackle demanding targets |
| Reliability | Deadlines, consistency and handover quality |
| Teamwork | Shared leads, mentoring and ability to cover colleagues |
| Resilience | How steadily they perform under pressure and recover afterwards |

- Raising one attribute must lower one or more others by exactly as much. Allow locks, paired transfer and undo. Preview the exact before/after and the consequence in ordinary language. With no valid donor or recipient, stop the change and explain. Presets obey the same rules.
- Example CEO in the listed order — 25 / 30 / 15 / 10 / 20. Moving five from Negotiation to Empathy produces 25 / 25 / 15 / 10 / 25. No point is created.
- Permit free edits during creation. During a career, allow deliberate development between editions with a stated time or coaching cost. A course can rebalance points or unlock a specialism. Never sell additional personality points.
- Validate all five values at creation, edits, imports, loading, promotion, roster approval and server boundaries. Reject invalid new writes. For older careers back up the original, migrate deterministically, explain any adjustment and keep a restore path. Never silently use the CEO's old profile as Julie's.
- Avoid a single winning build. A brilliant closer may hoard leads or clash with a colleague. A generous teammate may need support with a demanding negotiation. A careful planner may over-check a task. Traits influence behaviour without predetermining it. Friendliness does not guarantee weak performance. Illness and parental leave are independent life events.

### Official candidate roster

Use exactly the 24 candidates below for new careers. The team artwork doubles as a casting guide. Read the upper row left to right, then the lower row left to right. Keep identifiers stable even when the CEO changes appearances or names. Do not draw replacement identities at random. The five numbers are Ability / Drive / Reliability / Teamwork / Resilience.

#### Sales • [Six front-facing portraits](sales.png)

| ID | Candidate | Specialism | Annual base | Points | Trade-off |
| --- | --- | --- | ---: | --- | --- |
| SAL01 | Marcus Reed | Sales Manager | £49,000 | 28/24/15/18/15 | Wins buyers, misses paperwork |
| SAL02 | Emily Harris | Sales Executive | £36,000 | 16/14/23/33/14 | Mentors colleagues, discounts too soon |
| SAL03 | James Walker | Sales Manager | £55,000 | 36/29/13/7/15 | Closes big deals, guards leads |
| SAL04 | Sophie Turner | Account Manager | £44,000 | 22/14/27/25/12 | Retains clients, dislikes cold calls |
| SAL05 | George Foster | Sales Executive | £31,000 | 18/32/12/18/20 | Generates leads, rushes quotes |
| SAL06 | Hannah Thompson | Partnerships Manager | £51,000 | 27/18/17/12/26 | Handles tough partners, works alone |

#### Operations • [Six front-facing portraits](operations.png)

| ID | Candidate | Specialism | Annual base | Points | Trade-off |
| --- | --- | --- | ---: | --- | --- |
| OPS01 | Oliver Grant | Operations Manager | £48,000 | 29/16/32/9/14 | Spots errors, rarely delegates |
| OPS02 | Lucy Parker | Floor Manager | £43,000 | 22/21/13/15/29 | Calm in a crisis, weak handovers |
| OPS03 | Noah Clarke | Operations Executive | £32,000 | 14/26/17/30/13 | Rallies crews, needs supervision |
| OPS04 | Claire Evans | Safety Adviser | £50,000 | 28/10/33/11/18 | Prevents rework, slows changes |
| OPS05 | Harry Hughes | Logistics Lead | £45,000 | 24/25/16/9/26 | Recovers delays, clashes with peers |
| OPS06 | Molly Baker | Operations Executive | £30,000 | 16/15/26/28/15 | Good handovers, hesitates under pressure |

#### Marketing • [Six front-facing portraits](marketing.png)

| ID | Candidate | Specialism | Annual base | Points | Trade-off |
| --- | --- | --- | ---: | --- | --- |
| MKT01 | Grace Turner | Marketing Manager | £43,000 | 27/26/10/23/14 | Original launches, misses approvals |
| MKT02 | Thomas Bennett | Campaign Manager | £47,000 | 27/19/29/10/15 | Accurate targeting, resists feedback |
| MKT03 | Charlotte Wilson | Marketing Executive | £34,000 | 17/25/12/29/17 | Builds buzz, overlooks details |
| MKT04 | Elliot Morgan | PR Lead | £48,000 | 25/16/12/21/26 | Calm with media, slow follow-up |
| MKT05 | Emma Lawson | Audience Manager | £41,000 | 23/16/26/22/13 | Loyal visitors, tires during peaks |
| MKT06 | Callum Reid | Marketing Executive | £31,000 | 15/31/13/13/28 | Relentless outreach, repeats messages |

#### Content • [Six front-facing portraits](content.png)

| ID | Candidate | Specialism | Annual base | Points | Trade-off |
| --- | --- | --- | ---: | --- | --- |
| CNT01 | Daniel Brooks | Content Producer | £42,000 | 26/12/22/26/14 | Trusted by speakers, slow to improvise |
| CNT02 | Freya Campbell | Conference Producer | £49,000 | 31/21/17/9/22 | Strong line-ups, overrules colleagues |
| CNT03 | Adam Harris | Speaker Coordinator | £32,000 | 14/18/29/27/12 | Solid admin, struggles with pressure |
| CNT04 | Alice Richardson | Stage Manager | £45,000 | 22/19/14/15/30 | Saves live sessions, neglects admin |
| CNT05 | William Mason | Programme Manager | £51,000 | 29/15/28/13/15 | Credible agenda, slow to experiment |
| CNT06 | Katie Cooper | Content Executive | £34,000 | 18/28/12/27/15 | Finds new talent, overbooks sessions |

**Roster rules.** Always show all six per department, including hired, pending, on leave and unavailable candidates. A counter such as “Sales 2/3” shows committed slots. The third hire disables further offers until a seat opens. A signed future start reserves a seat. A person on leave keeps their seat. Temporary cover substitutes for the absent person in that same seat. It can never produce a fourth contributor. A departing worker returns to the same six-person pool after their notice and any appropriate cooldown. An empty department is possible but loses its output. Have Julie explain the consequences.

Customise or replace the presentation of an existing candidate before hiring. A custom or approved community character occupies one of the six identities, never a seventh. Keep the original stable slot ID, financial history and availability. A visual change cannot refresh a cooldown or alter a contract. Providers, temporary cover and visitors are separate from the candidate pool. Migrate larger legacy rosters with a backed-up, player-confirmed selection before resuming. Retain old records and never dismiss people or create severance costs silently.

Use annual GBP gameplay bands. Executives £28k–£38k, managers £38k–£55k, exceptional commercial leads up to £65k with visible commission terms, Julie £60k–£75k. These are adjustable simulation assumptions. Show weekly and remaining-edition costs, employer overheads, bonuses, commission and cover separately. Negotiate salary, offer training, hire, promote, provide cover or replace someone. Make a low offer risk refusal. Initial hires start now. Later permanent hires need a handover or notice period, initially three weeks.

### Condition, care and consequences

Track **Energy, Happiness, Focus, Motivation and Stress** as separate 0–100 readings. High stress is bad. At most one displayed condition can read 100 per person, including after rounding. A person may have none at 100. Enforce this on every state transition. Prefer keeping the first meter to reach 100 and cap subsequent ones at 99 until it drops. Never raise stress just to enforce a cap.

Simulate gradual change by **in-game working hour**. A standard planning week has 40 working hours across five workdays. Start with Energy −1 per two worked hours and Focus −1 per three. Let overtime, workload, role mismatch and friction increase stress faster. Rest and reasonable hours help. Missed recognition, overwork and repeated broken promises linger. Cap passive recovery so holidays matter. Show the cause and trend, for example “Focus 64 ↓ 3 · covering two desks”. Keep condition details one tap away.

| Intervention | Starting cost and time | Effect to preview |
| --- | --- | --- |
| Tea and a breather | £5, one working hour | +1 Energy after the hour. Lose that hour of output. |
| Have a proper chat | One working hour | −1 Stress, −1 Focus from interrupted work, improved trust |
| Recognise good work | One working hour | +1 Happiness and +1 Motivation, smaller repeat benefit |
| Motivational talk | One team hour | +2 Motivation if trusted. An exhausted team may need rest instead. |
| Team lunch | £25 per person, one hour | +2 Happiness and improved relationships for attendees |
| Spot bonus | £250 once | +3 Motivation, short-lived. Repeated favouritism can cause friction. |
| Pay rise | Show the new annual and remaining cost | Retention improves. Future payroll increases from the agreed date. |
| Paid holiday | One working week | Recover Energy and Focus, reduce Stress on return. Pay continues and work needs cover. |
| Quiet room | £2,500 once | Reduce weekly Focus loss by 2 while used. Show who gains. |
| Better break area | £1,800 once | +2 Happiness on installation, then reduce Energy loss by 1 per working week while used. |

Only one active intervention per person. Quick actions resolve **once at the next completed working hour**, never on repeated clicks. Allow at most one quick intervention per person per working hour. Show remaining time. Do not queue duplicates, exploit pause, stack team and personal actions, or collect twice after reopening the game. Pay rises and one-time purchases require separate non-repeatable transaction IDs. Show actual effective gains after caps, cost, ongoing effect and who loses productive time before confirmation. No purchases that endlessly stack the same bonus.

### Life outside work

- A staff member can be unwell, request a raise, need surgery or recovery time, welcome a baby, take parental leave, request holiday, resign or report a conflict. Use sensitive, brief dialogue. Give an expected return range from days to months. Carry ongoing leave and approved arrangements into the next edition.
- Offer genuine trade-offs. Redistribute work and show the extra load, hire agency cover at a quoted weekly cost and about 85% effectiveness, reduce scope or recruit permanently for a vacancy. Stop temporary charges on return. Keep the employee's agreed pay during leave under these game rules.
- Persistent documented misconduct can trigger a warning, mediation, investigation or an HR decision to dismiss. Julie explains the operational gap and asks how to cover it. Separate conduct from approved absence and personal circumstances. Never make pregnancy, illness, a disability, a submitted photo or a person's background a penalty or cause for dismissal. Fictional incidents are game stories, never allegations about a real nominee.
- Record a few relationships with visible consequences. Someone mentored last Spring may cover a handover this Autumn. A closer who repeatedly kept shared leads may lose support. A hiring choice should resurface through a scene, a message and a measurable result.

## 5. Run the show

### Home screen and pacing

Default to a living office or the venue appropriate to the phase. Keep show name, edition, time to doors, available cash and forecast profit visible. Put one live objective and Julie's current message in easy reach. Use **Team**, **Floor**, **Programme** and **Money** for detail. Tap a person or stand to inspect it. A short activity feed explains sales, changed costs, staffing and results. Batch routine updates. Do not make the CEO approve every sale.

At normal speed one game day is 300 active seconds. A working hour is 37.5 seconds. Resolve the overnight interval automatically. In planning, work normally runs 09:00–17:00 Monday through Friday. Off-hours can process rest, registrations and inbound leads. On site, use shift schedules. Show both the simulated due time and real waiting time. Allow pause, save and resume. Free players can plan, recruit, negotiate, place stands and respond while the clock runs. Avoid a mandatory idle start.

For a new casual career, playtest a short, pre-booked opening edition beginning five working days before build-up with honest opening balances, some space already contracted and room to change the outcome. Preserve legacy long calendars. Offer full planning calendars for players who want to start earlier, including the existing 52-week launch and 26-week repeat seasons. Clearly disclose duration before selection. Do not silently accelerate Free. If catch-up is enabled, count only elapsed real time once, stop at the first unresolved decision and explain what happened. No unattended loss through a mandatory question. Paid fast-forward follows the same ordered simulation steps and stops for consequential calls, cash shortfalls and phase transitions.

| Stage | What the player sees | What the CEO decides |
| --- | --- | --- |
| Office planning | Calls, whiteboards, lead follow-ups, coloured stand reservations, registration trend | Pricing, team, capacity, suppliers, campaign and programme |
| Build-up, normally 3 days | Lorries arrive, crew unload, walls go up, signs hang, lighting is tested | Late freight, extra crew, missing signage and readiness |
| Live show, normally 2–4 days | Check-in queues, demos, negotiations, full theatres, quiet aisles | Redeploy staff, fix queues, support exhibitors, handle cancellations |
| Breakdown, normally 1 day | Visitors exit, lights drop, crew pack goods, walls come down, crates leave | Overtime, missing kit, damage, contractor sign-off |
| Post-show office | Final invoices, exhibitor calls, profit reveal, testimonials and rebooking | Follow-up, team changes, renewals, expansion and next edition |

Prioritise credible direct actions at all speeds. The first session must contain real negotiations and decisions even when a calendar day cannot be skipped. Never hold a player at a loading screen to simulate time.

### Four departments

| Lead | Autonomous work | Decisions worth bringing to the CEO |
| --- | --- | --- |
| Sales | Qualify leads, quote published stands, chase deposits, retain exhibitors | Bulk discount, price rise, new hall, missed payment, withdrawn exhibitor |
| Operations | Book services, coordinate build, oversee delivery and handover | Cost overruns, substitute supplier, extra staff, opening readiness |
| Marketing | Target visitors, measure qualified registrations, propose side events | Campaign spend, buyer breakfast, hosted meetings, evening reception |
| Content | Recruit speakers, manage agenda, workshops and theatres | Speaker cancellation, substitute session, theatre capacity, sponsor influence |

Let targeting produce relevant visitors rather than raw volume. Strong content attracts the right buyers. Better operations protect time on site. Sales performance depends on workable inventory and follow-up capacity. Explain these links in the outcome, using numbers when meaningful.

### Floor plan and the sales engine

- Offer a ready-made layout, automatic arrangement and a blank canvas. Switch between an accurate top-down editable plan and the same geometry in a living 3D hall. Support drag, tap-to-place, resize, rotate, duplicate, delete, multi-select, snap, undo, redo, zoom and pan. Provide numeric dimension inputs and a touch alternative to dragging.
- Define leased boundaries, stand IDs, metres, price per m², stand type and sale status. Place stages, catering, meeting zones and service points. Protect required aisles, entrances, exits and accessible paths with venue-specific game constraints. Block overlaps and out-of-bounds changes, showing the exact reason. Do not represent the editor as a certified venue plan.
- A 6 m × 4 m stand at £350/m² lists at **£8,400**. Show area, rate, expected margin and demand before publishing. Publish feeds the Sales team automatically. A draft is never sold. Distinguish draft, available, held, contracted, paid, cancelled and released. Expire holds, honour agreed prices and protect contracted space from edits without a proper amendment.
- Model demand using fit, frontage, nearby attractions, price against market, buyer budget, remaining time, team skill and available capacity. Show an explanation like “Three leads passed because this aisle is £65/m² above market.” More space costs money and can dilute traffic. Quote rent, fitting costs and extra sales needed before expansion.
- At a cancellation, missed deposit, expansion proposal, congested aisle or sell-out milestone, briefly bring the affected stand into focus. Highlight its location, value and relevant choices. Return to the previous view afterwards. The plan is always available manually. Never interrupt an active drag or steal focus repeatedly.
- Sales keep working while the CEO reviews the programme or edits unrelated stands. Validate inventory again before committing. Two buyers cannot own one stand. On build-up lock the confirmed plan, leaving explicit exceptional changes for Julie.

### Buy services, sell upgrades and deliver content

Request comparable bids for general build and breakdown, signage, security, event staff, cleaning and audiovisual production. Offer at least three credible bids per category and a recommended one-tap package. Compare scope, exclusions, fixed price, deposit, overtime, delivery risk and previous reliability. Support mixed packages. Mark mandatory coverage, and require a viable fallback if the player declines all bids. Use the selected supplier in scenes, incidents and final invoices. An allowance is a forecast until committed. Never charge both the allowance and the contract.

Offer a shell scheme, space-only and premium stand packages with visible included services, costs and resale margins. Let the CEO pay for additional space and measured upgrades. Marketing proposes a buyer breakfast, a networking reception or a hosted-buyer tour. Content proposes a keynote, practical demo or workshop. Each proposal states cost, staff required, attendee fit, expected return and the opportunity being displaced. Track capacity and actual turnout. If a session is cancelled, release committed resources and settle cancellation costs once.

## 6. Julie's calls and the drama of decisions

Write a bank of at least 25 distinct base incidents across the five stages, with multiple causes and alternate follow-ups. Gate them by real state and edition rights. Use a seeded selection, cooldowns and a recent-history filter. Aim for 8–12 substantial decisions in a short introductory show, plus player-triggered negotiations. Escalate urgent matters immediately and batch minor interruptions. Avoid simultaneous mandatory windows. Do not manufacture a problem just because a timer expired.

Each decision needs an ID, phase, eligible conditions, person or stand involved, cause, stakes, two or three viable choices, estimated cost, response time, Julie's recommendation and rationale, immediate outcome, delayed effect, resolution flag and short feed entry. Explain why an option is unavailable. The clock pauses on mandatory calls. A displayed narrative deadline never penalises someone reading slowly.

**Write like a colleague on a radio.** One fact, one consequence, one question. For example, “The speakers are here. Their slides are in a taxi. Can I swap the first two sessions?” Make the CEO's answer affect something visible. Julie can be wrong but should reason from available evidence. Avoid arbitrary lose-lose choices, constant drama and universally best paid answers.

| Call | Possible CEO responses | Follow the consequence through |
| --- | --- | --- |
| Corner exhibitor withdraws | Call the waitlist, split the stand, add meeting space | Refund terms, inventory, buyer traffic, net yield |
| Sales lead asks for more | Raise base, offer commission, set a review date | Payroll, trust, retention and a dated promise |
| Two staff fall out over leads | Mediate, clarify ownership, reassign accounts | Time lost, fairness and future handovers |
| Operations lead needs surgery | Book a temp, redistribute work, simplify the build | Cover invoice, pressure and return date |
| HR confirms a dismissal | Promote a deputy, hire externally, use interim cover | Vacancy, notice time and pipeline |
| Signage misses delivery | Reprint locally, use digital wayfinding, redirect hosts | Spend, queues and back-aisle traffic |
| A headline speaker cancels | Promote a panel, bring in a remote guest, offer a workshop | Theatre demand and speaker expenses |
| Check-in reaches 25 minutes | Open two desks for £1,200, move Sales, review in 15 minutes | Queue length, sales time and first impressions |
| The rear aisle is dead | Move a demo, redirect the tour, offer a credit | Footfall distribution, cash and renewals |
| Breakdown runs late | Pay overtime or accept a documented venue extension | Cost, fatigue and next negotiation |
| An exhibitor disputes an invoice | Verify delivery, agree a credit, arrange a payment plan | Receivables and retention |

### Signature decision • Sponsor walkout

For a paid career with a signed £42,000 headline sponsor, or a self-contained tutorial fixture, Julie calls at 07:42. “Our headline sponsor just pulled out. Doors open in 18 minutes.” Recommend calling the rival if Sales has a warm contact. Show alternative outcomes. Use the following deterministic test case with £1,064,920 of other revenue and £980,470 of total costs. Assume no fee from the departing sponsor and no other changes in this fixture.

| CEO call | Recovered revenue | Final profit | Message after the show |
| --- | ---: | ---: | --- |
| Call the rival brand | £42,000 | £126,450 | A regular exhibitor dislikes the competitor's exclusivity and wants a conversation before renewing. |
| Sell the slot at half price | £21,000 | £105,450 | A marina brings new buyers to breakfast. A supplier books four sea trials. |
| Run our own trailer | £0 | £84,450 | Smaller exhibitors gain traffic and one asks for more space. |

In a live career use actual booked amounts, sponsor clauses, negotiation ability and contact history. Reveal risk before committing. Free careers can encounter a similar dilemma over a large stand cancellation. Never generate a crisis for a contract that does not exist.

## 7. Money, opening day and the next edition

### A single set of accounts per edition

- Store integer pence and durable transaction IDs. Keep the player's **cash now**, **forecast profit** and **settled profit** distinct. A deposit is part of a sale. It is never additional revenue. Use the same ledger for the dashboard, Julie's explanations, cash history and results.
- Cash equals opening funds plus receipts and financing less cash paid and refunds. Recognised revenue includes delivered stands, eligible ticket sales, package extras, and licensed commercial deals less credits. Profit equals earned revenue minus incurred costs. Exclude starting balances, loans, repayments of principal and rescue capital from profit.
- Forecast using confirmed contracts plus realistically weighted remaining opportunities minus expected delivery costs. Never add a prospect and its converted contract. Show the two biggest assumptions and how many more typical stands cover the gap. Avoid division by zero if each further sale loses money.
- Include lease, additional floor space, general contractors, signage, security, event staff, cleaning, AV, insurance, utilities, travel, marketing, speakers, catering, commission, payroll, employer costs, cover, office rent, software, refunds where applicable, overtime and damage. Keep refunds in one category. Prorate annual pay consistently through each active period. Accrue 1/52 of annual pay per full planning week and the equivalent daily share for partial weeks. No double-charging between phases. Julie is one paid line, the CEO always £0.
- Example stand test — £8,400 agreed, 30% deposit £2,520, balance £5,880. When delivered and paid, revenue is £8,400 and receivable zero. Test cancellations before and after payment, partial refunds and bad debt. A negative cash forecast triggers a choice before insolvency.

### Opening and closing sequences

At the first actual opening of each edition show **“Your event has started”** once. Create a skippable 8–12 second sequence with a reduced-motion equivalent. Start with doors and badge scans, cut to a level wide shot of the player's own hall, follow traffic past recognisable stands, show a product demo, two professionals exchanging details and an agreement. Finish with a straight-on deal portrait. Display actual live counts, show, venue and forecast. Use an original music sting and layered crowd, radio and scanner sounds with volume controls and captions. Skipping affects presentation only.

Match turnout to demand and time. Quiet events should visibly have empty stands, slower queues and active interventions. Let the player see a campaign fill an aisle or a staffing change reduce a queue. Use realistic paths, gestures and dwell time. Animate breakdown in the reverse construction order, with carts, packs and departures. A return to the office signals closure.

Reveal **profit or loss** first, then revenue, spend, margin, attendance, sell-through, satisfaction, renewals and the three biggest reasons for the result. Give two to four short fictional testimonials from actual exhibitors, linked to their position, visits, leads, service failures or results. Sample — “The breakfast put us in front of two buyers. Save us the same corner in Autumn.” Include criticism where earned. Never invent a positive quote from a cancelled or empty stand. With no exhibitors, give Julie's operational review instead.

Keep the brand, team, relationships, pay agreements, leave, transferable upgrades, reputation, cash, plan and confirmed renewals. Reconcile deposits and reset the edition ledger, outstanding calls, elapsed phase and visitor counts correctly. Offer keep, expand, shrink or move. Validate reserved stands at a new venue. After Autumn, show a yearly comparison and offer the next Spring. Recovery after a loss can use a smaller venue, revised scope or a clearly priced rescue agreement. No forced reset.

## 8. Free and paid editions

One game and one simulation. Use a central entitlement policy enforced in both the UI and the command handlers. Default to a one-time Pro unlock unless the owner changes the purchase model. Never invent a price or pretend a checkout succeeded.

| Feature | Free | Paid / Pro |
| --- | --- | --- |
| Starting event budget, suggested | £500,000 | £750,000 |
| Design CEO and team characters manually | Yes, full editor | Yes, full editor |
| Upload an upper-body photo and turn it into a Show Floor illustration | £6.99 separately | £6.99 separately, preview before applying |
| Candidate selection and attribute limits | Six per department, hire up to three, exactly 100 points | Identical limits |
| Full show cycle, plan editor, stand pricing, standard packages, accounts, repeat seasons | Included | Included |
| Pause and normal speed | Included | Included |
| Speed controls and advance to day, week or next decision | No | Yes, stop for material decisions |
| Sell bespoke sponsorships, naming rights, premium hosted meetings and paid content deals | No | Yes, include fulfilment cost and buyer commitments |
| Marketing suggestions and normal side events | Included | Included, plus commercial partnerships |

Upgrading mid-career cannot pay the opening budget twice. Apply the extra starting funds to new careers and explain that before purchase. A refund or expired receipt must not erase a valid career. Preserve existing work, safely finish contracted commitments and gate new paid actions. Offer purchase restoration. Keep development test entitlements separate from release builds. No paid extra attribute points, hidden time skips or paid relief from personal emergencies.

## 9. Character creation, photos and the website

### Manual design is for everyone

Let Free and Pro players design their CEO and customise staff manually. Offer face shape, features, complexion, hair, facial hair, eyewear, upper-body clothing, event pass, colours and accessories. Save and preview in a straight-on roster portrait, badge and animated scene. Use one identity across screens with context-appropriate outfits. Keep job skill, salary and allocation separate from appearance. A manual character must look as polished as one made from a photo.

### Separate £6.99 photo-to-character purchase

1. Offer **Design manually** and **Style my photo**. Explain the separate £6.99 purchase before opening a file picker. For the photograph route request a single consenting adult, upright and front-facing, head, shoulders and upper torso visible, even light and a clear face. Support camera and file input on phones. Offer a sample framing guide and crop, rotate-to-upright, replace and cancel controls.
2. Verify entitlement on the service before processing. Validate actual file type, decoded dimensions and size. Normalise orientation, strip metadata, preview locally and ask permission before sending an image for processing. Explain where it goes, retention and deletion. Require permission for anyone else's likeness. Do not automatically enter private photos into the public character pool.
3. Create an original **illustrated upper-body likeness** using the same character rendering as the roster. Preserve recognisable facial structure, complexion, hair, glasses and chosen clothing. Use a level direct gaze, upright posture, squared shoulders, natural proportions and warm painted lighting. No raw photo stuck onto a cartoon body, unrelated face replacement, generated lettering or background bystanders.
4. Show original and stylised preview privately. Allow adjust crop, retry, approve, discard, switch to manual or restore previous design. Save only on approval. Remove temporary originals after processing or cancellation under the disclosed retention policy. If offline, denied, timed out or unavailable, preserve current appearance and provide the manual path. Never charge twice on a retry.
5. Derive a consistent portrait, badge and matching character material or rig appearance for the living world. Verify clean edges, skin and neck continuity, expression and movement. Never infer personality, job ability, wellbeing, role, pay or identity from the image.

**Reusable portrait direction** — “Paint this consenting adult as an original Show Floor event professional. Preserve their likeness and chosen expression. Front-facing, eye-level camera, head vertical, shoulders square, upper torso visible, eyes forward, no tilt. Crisp ink contours, sculpted natural features, coral rim light, soft lavender shadows, believable fabric and a teal lanyard. Keep hair, chin and shoulders in frame. Quiet plum and peach backdrop. No text, branding or other people.”

### PlayShowFloor.com

Provide a matching landing page, Play, registration, sign-in, account, recovery, privacy, purchase restoration and **Submit a character**. Local guest careers must work without an account. Separate private gameplay customisation from optional community submissions. Collect self or colleague, display name, job title, department, skills, portrait and permission. An optional review photo is private and never unlocks the Pro styling tool. A colleague must consent before public use. Offer review, rejection, withdrawal, removal and reporting. An approved nomination can be applied to an existing slot by choice. No public unmoderated uploads or automatic additions beyond the 24-person roster.

## 10. Engineering and delivery

- Build web-first for desktop and touch using strict TypeScript, React, Vite, Zustand, Three.js and React Three Fiber. Keep Capacitor for iOS and Android. Reuse the existing project structure, package manager and suitable assets. Keep pure game logic independent of React, rendering, billing and device time.
- Use one typed state model for career, edition, clock, roster slots, people, shifts, actions, floor geometry, inventory, contracts, ledger, decision queue, outcomes and entitlements. Use stable IDs, seeded randomness and ordered events. Persist pending decisions, resolution records, hourly limits and random state. Reopening the same question must not reroll it. Serialise overlapping commands and test double taps.
- Local guest careers need no server. Save to versioned IndexedDB or native storage with autosave, export, import validation and rollback. Preserve the current server and database for registration, moderation, purchase verification and optional cloud saves. Keep secrets and paid image processing on the server. Use authenticated private media access. Do not log photos or credentials. Document privacy choices, backup and deletion.
- Validate online purchases, profile writes, entitlements and shared scores on a trusted service. An editable local save cannot prove competitive integrity. Keep offline careers playable and separate unverified results from verified rankings. If shipping no leaderboard, omit it entirely.
- Budget scene complexity. Use instancing, animation sharing, distance-based detail and sensible crowd density. Target 60 fps on a typical laptop and 30 fps on a representative mid-range phone with 150 visible visitors. Profile real hardware and report measured results separately from targets. Provide lower detail and an accessible 2D fallback without changing outcomes.
- Store brand, style tokens, salary tables, time rules, probabilities, attribute bounds, six candidates per department and three-slot maximum centrally. Use original or appropriately licensed assets. Keep a source and licence record. Replace older “you are the Event Director”, oversized candidate pools and unrestricted review shortcuts everywhere they appear, including website copy and tests.
- First deliver a playable slice from CEO creation to departmental hiring, a priced stand, one staff problem, a supplier choice, the animated opening, results and a new season. Then deepen content and commercial options, finish the website and verify mobile builds. Preserve simple entry points throughout. Never add dead controls, simulated payment confirmations or an empty screen masquerading as a feature.

### Acceptance checklist for every release

- [ ] A fresh Free player manually designs a CEO and customises a worker, selects a team one department at a time, meets Julie, publishes a stand and receives a genuine sales response.
- [ ] Exactly six distinct candidates exist in each of four departments. A fourth hire fails on UI, direct command, delayed start, import and double tap. Three per team means twelve maximum, excluding CEO and Julie.
- [ ] All 24 initial profiles have exactly five whole numbers in range summing to 100. Sliders, locks, presets, undo, training, save migration and invalid imports preserve the budget. Nobody displays two condition readings of 100.
- [ ] Tea, chat and recognition resolve once at the correct hour. Clicks, reloads, offline catch-up and fast-forward cannot repeat them. Leave, cover, payroll and return dates work across editions.
- [ ] CEO payroll is zero, Julie is paid once and annual rates reconcile against actual time. A duplicate invoice, refund, renewal, sponsor payment or action cannot settle twice.
- [ ] One day takes 300 active seconds at 1×. Free cannot skip. Paid can skip without bypassing decisions. Identical inputs and seeds yield identical results at the same simulated time.
- [ ] Both editions offer the manual editor. Only a player with the separate photo unlock can request styling. Pro alone does not grant it. Try a valid consenting test photo, invalid file, denied camera, failure, retry, discard, approval and deletion. Declining never damages the previous character.
- [ ] Resize and reprice a stand during other sales. Verify a confirmed stand cannot be sold twice. Test a withdrawal, lease expansion, route problem, contractor delay, side event and speaker cancellation.
- [ ] Play all three sponsor fixture outcomes. Reconcile cash, revenue, costs, profit, testimonials and rebooking consequences. Verify a quieter show looks and feels quieter.
- [ ] Finish Spring, Autumn and the following Spring, including a loss and a recovery. No soft lock, repeated opening, duplicated bonus or lost reservation.
- [ ] Compare title, CEO decisions, recruitment, character creator and opening against the reference pack. Check straight-on portraits, level shoulders, horizontal text and live values in desktop, tablet, phone portrait and landscape. Verify keyboard navigation, captions, motion preferences, safe areas, long names and offline recovery.
- [ ] Run the project's unit, balance, build, browser and website checks. Exercise actual controls alongside automated tests. For the current repo start with `npm test`, `npm run balance`, `npm run build:all`, `npm run test:browser` and `npm run test:site`. Check native builds on supported hosts. Document anything not run.
- [ ] Report changed files, how to play, test results, remaining limitations, save migration and any new service dependencies. Publish only to the requested target when authorised. Verify the pushed revision before claiming success.

## 11. How to use this brief again

Upload **SHOW_FLOOR.md** as the primary instruction. When available, attach the seven PNGs in the same folder. The candidate tables are the authoritative roster. The optional [roster explorer](Roster.html) and [machine-readable roster](roster.json) mirror them. Images establish mood and composition. Live state supplies every value.

For a future build, give the coding tool this instruction.

> Read SHOW_FLOOR.md before editing. Treat its locked rules, roster and straight-on reference art as the design baseline. Inspect the existing implementation and identify gaps relevant to my request. Implement the requested scope end to end, preserve working saves and features, run the applicable acceptance checks and show what changed. Keep proposed balancing numbers configurable. If I change a rule, update the brief, data and tests together. Do not silently replace the art direction, change the player’s role or expand the team size.

**Revision 3.4.** The CEO makes decisions at the boardroom table, with the requesting worker pictured beside each question. Preserve the departmental artwork and use the same style for CEO creation. The opening film plays when the doors open, after build-up. It leads into the sponsor decision, the opening announcement and the live show. The closing report shows money earned, exhibitor reactions and a choice of renewals for the next edition.
