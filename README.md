# SkillSwap · 2601010021

Open SkillSwap.html in Chrome, or run npm ci and npm run dev with Node 24. Use npm test for the 43 business rule tests. Run npm run build to generate dist/ for static hosting and SkillSwap.html for offline use. Run npm run browser with Google Chrome installed to exercise the offline app in a temporary profile and capture mobile and desktop previews.

## Demonstration

1. The top-right avatar opens the demo member switcher, appearance, guide and reset. Reset recreates fresh dates and removes all local SkillSwap demo changes. The following examples work during the first hour after reset.
2. Start as Alex. Book the first Figma slot for 3 credits. Open the balance in the header to inspect the debit and export CSV. Reload and check My Sessions.
3. Try Python at the same time for an overlap. Switch to Leo to verify the Figma slot is gone. Maya cannot book her own Figma offer. Switch back to Alex.
4. Book the first guitar slot. Alex has 4 credits. Advanced React costs 5 and should fail. Book Excel for a third booking. Try Startup Pitch Practice to see the limit.
5. Cancel Figma for 3 credits and guitar for 1. Check that their slots reopen. The retained 2 credits appear under Wallet → Details.
6. Switch to Maya and open Mentor Desk. Complete Noah's already started Figma session, check the earning, switch to Noah, then rate the completed session once in My Sessions.
7. Use Mentor Desk to create an offer. Under My courses, add availability or check earnings. Test saved skills, comparison, Smart match, calendar export, goals, notes and leaderboard.

## Design and logic

React, Vite, Manrope, Jersey 10, Lucide icons and an interactive pixel-art canvas scene. Visual inspiration from Imran Jakir's Dribbble concept at https://dribbble.com/shots/27713037-AI-Skill-Sharing-EdTech-Platform-Mobile-App-Redesign. Illustrative photos from Unsplash. Member identities and histories are fictional. AI assistance from OpenAI Codex.

model.js centralizes validation. A member starts with 10 credits. Booking debits, refunds and mentor earnings are signed ledger entries. Booked credits are held until completion or cancellation. Late refunds round down and the remainder stays in a non-spendable reserve. All Booked sessions count toward the limit until cancelled or completed. After start, a still-Booked session uses the late cancellation rule. Ratings are tied to a single completed booking. Matching ranks affordable open skills by past categories and ratings.

## Limitations and submission

This is a demo with browser-local storage, no authentication and no server. Different devices, browser profiles, file URLs and hosted origins do not share changes. Offer links require the same dataset. Use one active tab for transactions. Calendar export produces .ics files. Notifications are in-app. Reset the demo to refresh expired slots. A public URL has not been created. Publish the contents of dist/ on a static host, check the public link without sign-in and run the live self-tests before submitting.

## Refund walkthrough

Choose **Bookings & refunds** on the Marketplace. The two suggested slots use the actual clock, availability, credits and your existing schedule. Select an example, check the refund preview, confirm the booking and use **Cancel session** from the confirmation or My Sessions. **Keep booking** leaves your credits unchanged. At exactly two hours before start the full amount is still refundable. If the deadline passes while you are reviewing a cancellation, review the changed amount before confirming.

Open **Wallet → Refund history** to see the refund amount, balance, date and booking ID. Select a row for a receipt. A zero-credit refund is recorded too. Only future slots are offered again. If there are no nearby slots, create a new offer in Mentor Desk with the **First slot in 1h** shortcut, then switch to another member. Use **First slot in 5h** to test a full refund.

## Teaching and reviewing

Choose Maya Chen in the member menu and open Mentor Desk. On fresh demo data, Noah’s Figma booking has already started. Click Mark completed to see the exact wallet credit. Switch to Noah Patel and use the review prompt or My Sessions → To review. Choose stars and optionally leave feedback. The review appears under Learner reviews on the offer.

Portrait Photography starts with no slots. Its Fully Booked button stays disabled until Ethan Brooks adds availability under Mentor Desk → My courses. Booking its last available slot locks it again. New offers require at least one future time.

In Mentor Desk → My courses, Cancel offer previews the affected learners and total refund. Confirming permanently withdraws the listing and fully refunds all sessions still marked Booked, including started ones. Completed sessions, reviews, earnings and earlier cancellation records remain unchanged.

The live clock uses your browser's time zone. The countdown uses the booked start time and resumes on reload. Open My courses beside the clock to manage courses for the selected demo member. Cancel offer leaves a record in My courses. Delete course removes the listing from that page too. Both fully refund remaining bookings and preserve session and wallet history. Ownership is checked against the selected demo member. There is no account authentication.

A learner can use the demo member shortcut on a booked session to view the mentor's controls. Mark session as completed becomes available only after the start time. The payout receipt includes a shortcut to switch to the learner and give a review. The learner can also use My Sessions → To review.

Teaching and learning share one schedule. When Alex books Maya’s Figma slot, Maya cannot book Python during the same interval. If Maya books Python first, her conflicting Figma slot is unavailable until the conflict clears. Unbooked teaching availability alone does not reserve a member’s time. Back-to-back sessions are allowed.

## Self-test checklist

All 14 scenarios passed locally. Run npm test for the model checks in tests/checklist.test.js and tests/model.test.js. Run npm run build followed by npm run browser for the Chrome checks in tests/browser.mjs. Scenario 13 compares the full stored state before and after a browser reload and checks the selected member in the interface. Scenario 14 independently calculates each member's expected balance from booking history and checks it against the wallet after each transaction.

## Arcade dashboard and quick tour

Quick tour walks through a six-step practice exchange without writing to the wallet. Select the XP meter for progress and achievements. Every minute of completed learning or teaching earns one XP. Levels take 100 XP and never change spendable credits. Dashboard shortcuts lead to the wallet, booked sessions, completed learning and completed teaching.

Run npm run design after npm run build to check 13 viewport widths, reduced motion, the practice tour, dashboard, XP panel, theme and mobile booking steps in Chrome.
