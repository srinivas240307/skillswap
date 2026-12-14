# Build SkillSwap — a peer skill exchange for students

Act as a full-stack engineer and product designer. Implement a working, responsive web app in this workspace. Students teach and learn using time credits. A single demo member can be both a learner and a mentor. Make the complete exchange easy to demonstrate on a phone or laptop in a few minutes.

## Delivery priorities

This is a three-hour individual challenge. Preserve existing project conventions. For an empty project, use React, TypeScript, Vite, CSS and localStorage, with Vitest for business rules. These are suggested tools. No backend, paid services, API keys or sign-in are needed. Use original work and fictional demo data. Use one visible configuration value for the student's roll number, initially 2601010021. Display it prominently beside the SkillSwap identity on the landing page. Flag an unreplaced placeholder before submission. Never invent a roll number.

Work in order. Aim for a working core by minute 105, a tested deployment by minute 135, enhancements through minute 160 and a final verification and submission window of 20 minutes. Adapt to the time actually available. Protect the working deployment. Implement features fully, omit unfinished controls and report remaining work honestly.

The rubric awards 20 for booking, 15 each for marketplace, wallet and learner sessions, 10 each for Mentor Desk, design and demo, and 5 for deployment and submission. Prioritize correct behavior and clear explanations.

## Required user experience

Open directly on the marketplace. Keep the member selector, live credit balance and four destinations easy to reach. Use Marketplace, Wallet, My Sessions and Mentor Desk. Booking opens from an offer. Switching members must immediately update all private views, permissions and balances while keeping shared offers, availability and ratings consistent. Close stale forms on switch.

### 1. Skill Marketplace

- Seed at least 12 distinct offers across several categories. Show title, mentor name, category, level, duration, credit cost, average rating and open-slot count on every card. Show “New · 0 ratings” for unrated offers.
- Provide case-insensitive search by title or mentor, category and level filters, and sorting by cost or average rating. Combine them in one results list. Include result count, clear filters and a useful no-results message.
- Use Beginner, Intermediate or Advanced, durations of 30 or 60 minutes and costs of 1–5 whole credits. Give seeded offers several slots in the next seven days. Count only future available slots. Show “Fully Booked” and disable booking at zero. Identify “Your offer” and explain why self-booking is unavailable.

### 2. Credit Wallet

- Start each member at 10 credits. Compute balance as 10 plus all signed ledger entries. Display the starting amount separately so it is counted once.
- Show every booking debit, cancellation refund and teaching earning with timestamp, signed amount, event type, skill and related booking ID. Keep zero-credit refunds visible. Make entries traceable to a session even after cancellation. Show a running balance and an empty state for new members.
- Never pay a mentor at booking. Never issue a duplicate charge, refund or earning.

### 3. Session Booking

Show date, local start and end time, time zone, cost and projected balance before confirmation. Each slot takes one learner. Recheck the latest data and actual time when confirming. Reject each failure with a specific explanation and no state changes.

1. Insufficient balance. Show cost and available credits.
2. Taken or past slot. Explain which applies and offer another time.
3. Learner already has three active bookings. Direct them to My Sessions.
4. Learner has an overlapping session. Name it and show the conflicting interval. Compare intervals using newStart < existingEnd && existingStart < newEnd. Allow back-to-back sessions.
5. Learner owns the offer. Explain that members cannot book themselves.

On success reserve the slot, create a unique stable booking ID, snapshot cost and times, set Booked, debit the learner immediately and record the ledger entry together. Show confirmation, booking ID, remaining balance and a link to My Sessions.

### 4. My Sessions

- List booking ID, skill, mentor, time, credits and status. Only allow Booked → Cancelled or Booked → Completed. Keep history.
- Only the booking's learner may cancel a Booked session. Preview the refund and confirm. Compute again at submission using the real clock. If the preview changed, ask for confirmation of the new amount.
- At least 7,200,000 milliseconds before start, refund the full cost. Below that threshold, refund Math.floor(cost / 2). Record the refund, release the slot and update all views together. A released past slot remains unavailable. A future released slot can receive a new booking with a new ID.
- Only the original learner can rate a Completed booking, once, using an integer from 1 to 5. Recompute the offer's average from all valid ratings, update its count and persist both the rating and its connection to the booking.

### 5. Mentor Desk

- Create an offer with trimmed nonempty title and category, valid level, duration, cost and at least one valid future slot in the next seven days. Allow adding/removing multiple slots. Reject blank fields, invalid dates, duplicate slots and invalid values with inline explanations.
- List bookings on the selected mentor's offers in ascending start-time order. Show learner, skill, time, status and credits. Only that mentor can complete a Booked session, strictly after its start time. Explain disabled controls. Never complete a cancelled or already completed session.
- Completion changes status and posts the full original cost to the mentor's ledger exactly once. Refresh both members' views.

## Implementation decisions to document

The brief leaves some details open. Use the following defaults and explain them in the README.

- Treat Booked records as active until cancelled or completed. The brief makes cancellation status-based, so apply the late rule to a still-Booked session after its start. Never reopen expired times for booking.
- Track amounts held for Booked sessions and unrefunded late-cancellation amounts separately in an internal accounting record linked to each booking. A late cancellation pays no mentor. The retained portion stays in a non-spendable reserve because the brief names no recipient. Do not invent a transfer or burn credits. Verify that total member balances plus held credits plus reserve equal 10 times the number of members, including seeded history.
- Prevent a mentor from publishing overlapping availability across their offers. Avoid adding unrelated limits on legitimate bookings.
- Store timestamps as absolute instants, display local times, and check Date.now() at action time. Refresh availability on focus and as time passes. Seed dates relative to first launch or explicit reset only. Refresh must never regenerate the data or move existing times.
- Keep members, offers, slots, bookings, ledger entries, ratings and settings in a versioned store. Centralize validation and state transitions in tested functions. Persist a complete validated snapshot before showing success. Handle storage failure visibly. Recheck ownership, slot and status on every action. Guard double clicks. Refresh on changes from other tabs. Explain that localStorage is browser-local and cannot guarantee concurrent multi-device reservations.

## Design and demo quality

Use a calm campus noticeboard aesthetic with a warm off-white background, dark navy type, teal primary actions and small colorful category illustrations. Put useful results above the fold. Use a compact header, clear headings, consistent spacing, readable cards, prominent costs and recognizable status labels. Use a three-column desktop grid, two columns on tablets and one on phones. Use a side panel for booking on desktop and a full-screen mobile sheet. Avoid horizontal scrolling. Provide labelled inputs, keyboard navigation, visible focus, good contrast, readable errors, accessible dialogs, reduced motion and helpful empty states. Never rely on color alone.

Include all four recommended differentiators from the brief. Handle invalid actions consistently, keep views synchronized on member switch, add a confirmed Reset demo action and ensure accessible text and fields. Reset only SkillSwap data.

Seed at least six fictional members. Include a fresh learner with 10 credits, a fully booked offer, overlapping options from different mentors, a 3-credit slot about one hour away, another about five hours away and an already-started Booked session ready for mentor completion. Include completed and rated examples with matching ledgers. Provide a short demo guide naming the relevant members and offers. Make it possible to demonstrate every rule without waiting or changing the system clock.

## Optional features in the assessment

After the core passes, implement all five if time permits.

1. Recommend available offers in previously booked categories. Explain the match and provide a popular-offers fallback. Exclude own offers.
2. Add a weekly calendar with upcoming sessions, local times, a Today button and an accessible list alternative.
3. Export the selected member's ledger as CSV with escaped fields, safe spreadsheet text, timestamps, booking IDs, signed amounts and running balances.
4. Rank mentors by completed sessions, handle ties consistently and show ratings separately.
5. Add a persistent light, dark and system theme selector.

## Additional ideas beyond the brief

Implement in order of value as time permits. Keep the same credit rules and use real stored data throughout.

- Discovery — member-specific bookmarks, available-only and affordable-only toggles, date and duration filters, next available sort, recent searches and a side-by-side comparison of up to three offers.
- Scheduling — group slots by day, show countdowns to refund deadlines, export individual sessions as .ics files, offer “Book again” with a fresh slot and full validation, and notify interested members in-app when a saved offer reopens. Never auto-charge.
- Wallet — filter transactions by type and date, show total spent, earned and refunded, open a booking receipt, and display a reconciliation check with an explanation of held and retained credits.
- Learning — track completed learning minutes, personal weekly goals, private session notes, optional written feedback alongside the single rating and achievement badges without bonus credits.
- Teaching — mentor profiles, completed-session counts, average ratings, weekly teaching minutes, earnings by skill, reusable slot templates and the ability to add future availability to existing offers.
- Convenience — member-specific notifications with read status, quick member switching from the demo guide, copy booking ID, shareable offer links within the same demo dataset, a keyboard shortcut for search and a compact mobile filter drawer.

## Acceptance checks

Automate the domain rules with a controlled test clock. Use the real clock in the application. Run all 14 assessment scenarios and record actual results.

| Scenario | Expected result |
|---|---|
| Book a 3-credit session with 10 | 7 remaining, one debit, unique ID |
| Try a 5-credit session with 4 | Insufficient credits |
| Book own offer | Blocked |
| Book a taken slot as another learner | Blocked |
| Attempt a fourth active booking | Blocked |
| Attempt an overlapping booking | Blocked |
| Cancel a 3-credit session five hours early | Refund 3 and reopen slot |
| Cancel a 3-credit session one hour early | Refund 1 and retain 2 |
| Cancel a Completed session | Blocked |
| Mentor completes before start | Blocked |
| Mentor completes after start | Exactly one earning for full cost |
| Rate a completed booking twice | Second attempt blocked, average unchanged |
| Create offer without slots | Rejected |
| Refresh | Offers, bookings, balances, ledger and ratings persist |

Also test a past slot, exactly two hours, one millisecond below two hours, a late 1-credit cancellation, adjacent sessions, duplicate clicks, wrong-member actions, completing a cancelled session, rebooking a released slot, combined search/filter/sort, reset, and reconciliation after every transition. Test mobile and desktop navigation and keyboard access.

## Handoff

Run tests and a production build. Prepare deployable source, a README with setup and design decisions, a demo script and a short submission note listing completed features, AI tools actually used and known issues. Provide a ZIP or GitHub repository. For an authorized deployment, publish to Vercel, Netlify, GitHub Pages or equivalent. Verify the public URL in a signed-out private window, confirm the roll number and run the self-tests on the deployed app. Report actual verification results, any blockers and remaining steps. Never claim deployment, tests or submission without evidence.
