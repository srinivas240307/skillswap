import { chromium } from "playwright";
let browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  let p = await browser.newPage();
  p.on("pageerror", (e) => console.log(e));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto(new URL("../SkillSwap.html", import.meta.url).href);
  await p.waitForSelector(".card", { timeout: 6000 });
  for (let width of [1440, 390]) {
    await p.setViewportSize({ width, height: 960 });
    await p.waitForTimeout(400);
    await p.screenshot({ path: "preview-" + width + ".jpg" });
  }
  p.setDefaultTimeout(2200);
  const click = async (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const modal = p.locator("dialog");
  const firstSlot = async () =>
    modal
      .locator(".actions button")
      .filter({ hasText: /AM|PM/ })
      .first()
      .click();
  const select = async (name) => {
    await p.locator(".profile").click();
    await modal.getByRole("button", { name, exact: true }).click();
  };
  const state = async () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("skillswap-v1")));
  const verify = (b) => {
    if (!b) throw Error("Invalid state");
  };
  const descriptions = await p
    .locator(".card .skillDescription")
    .allTextContents();
  verify(
    descriptions.length === 13 &&
      new Set(descriptions).size === 13 &&
      descriptions.every(Boolean),
  );
  verify((await p.locator(".picks .suggestion").count()) === 3);
  await click("See all");
  verify((await modal.locator(".suggestion").count()) > 3);
  await modal.locator(".suggestion").first().click();
  await modal.getByText("Change slot").waitFor();
  await click("Close");
  const frame = () => p.locator("canvas").evaluate((c) => c.toDataURL());
  const prior = await frame();
  await p.locator("canvas").click({ position: { x: 265, y: 94 } });
  await p.waitForTimeout(170);
  verify(prior !== (await frame()));
  await click("Pause animation");
  const still = await frame();
  await p.waitForTimeout(170);
  verify(still === (await frame()));
  await click("Play animation");
  await p.waitForTimeout(170);
  verify(still !== (await frame()));
  await click("View UI/UX Design in Figma");
  await firstSlot();
  await click("Confirm booking · 3 credits");
  const firstTimer = await modal.getByRole("timer").innerText();
  const firstClock = await p.locator(".localClock").innerText();
  await p.waitForFunction(
    (t) => document.querySelector("dialog [role=timer]").innerText !== t,
    firstTimer,
    { timeout: 3500 },
  );
  verify(firstTimer !== (await modal.getByRole("timer").innerText()));
  verify(firstClock !== (await p.locator(".localClock").innerText()));
  await click("View sessions");
  await p.reload();
  await p.locator(".upNext .timer").waitFor();
  await click("My Sessions");
  await p.getByRole("timer").first().waitFor();
  await p.waitForSelector(".panel");
  verify((await state()).log[0].amount === -3);
  await click("Marketplace");
  await click("View Python Fundamentals");
  await firstSlot();
  await click("Confirm booking · 2 credits");
  await modal.getByText(/Overlaps with/).waitFor();
  await click("Close");
  await select("Maya Chen");
  const priorTeaching = await state();
  await click("View Python Fundamentals");
  await firstSlot();
  await click("Confirm booking · 2 credits");
  await modal
    .getByText(/Overlaps with your teaching session for UI.*Figma/)
    .waitFor();
  verify(JSON.stringify(await state()) === JSON.stringify(priorTeaching));
  await click("Close");
  await select("Alex Morgan");
  console.log(
    "Figma mentor blocked from learning Python at the same time; no debit",
  );
  await click("My Sessions");
  await click("Cancel session");
  await click("Cancel & refund 3 credits");
  await click("Marketplace");
  await click("View Acoustic Guitar Basics");
  await firstSlot();
  await click("Confirm booking · 3 credits");
  await click("View sessions");
  await click("Cancel session");
  await click("Cancel & refund 1 credit");
  verify((await state()).log[0].amount === 1);
  await select("Sofia Roy");
  await click("Mentor Desk");
  verify(
    await p
      .getByRole("button", { name: /Mark session as completed/ })
      .first()
      .isDisabled(),
  );
  await select("Maya Chen");
  await click("Mentor Desk");
  await click("Cancelled");
  await p.getByText(/Cancelled sessions cannot be completed/).waitFor();
  verify(
    (await p
      .getByRole("button", { name: /Mark session as completed/ })
      .count()) === 0,
  );
  await click("Booked");
  const before = await state();
  const balance = (s, u) =>
    10 + s.log.filter((e) => e.u === u).reduce((n, e) => n + e.amount, 0);
  await click("Mark session as completed");
  await modal.getByText("+3 credits earned").waitFor();
  verify(balance(await state(), 1) === balance(before, 1) + 3);
  await modal.getByText("View ledger entry").click();
  await p.locator("button.panel").first().waitFor();
  verify((await p.locator("button.panel").count()) === 1);
  verify((await p.locator("button.panel").innerText()).includes("+3"));
  verify((await state()).log[0].type === "Earning");
  await select("Noah Patel");
  await click("My Sessions");
  await click("To review");
  await click("Give review");
  await click("4 stars");
  await modal.locator("textarea").fill("The layout exercise was very useful.");
  await click("Post review");
  await modal.getByText("Review posted").waitFor();
  await click("View offer");
  await modal.getByText("The layout exercise was very useful.").waitFor();
  await click("Close");
  verify((await p.getByText("Give review").count()) === 0);
  verify(
    (await state()).bookings.some(
      (b) => b.learner === 2 && b.rating === 4 && b.time > Date.now() - 3600000,
    ),
  );
  await click("Wallet");
  await click("Export CSV");
  await click("Mentor Desk");
  await click("Create offer");
  await modal.locator("input[name=title]").fill("Advanced CSS");
  await modal
    .locator("[name=description]")
    .fill("Build a responsive layout with CSS Grid.");
  await click("Publish offer");
  await modal
    .getByText("Add at least one time slot.", { exact: true })
    .waitFor();
  let t = new Date(Date.now() + 2 * 3600000);
  await modal
    .locator("input[name=slot]")
    .fill(
      new Date(+t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16),
    );
  await click("Publish offer");
  await p.getByText("Advanced CSS").waitFor();
  const beforeReload = await state();
  verify(beforeReload.me === 2);
  await p.reload();
  await p.locator(".card").first().waitFor();
  verify(JSON.stringify(beforeReload) === JSON.stringify(await state()));
  verify(
    (await p.locator(".profile").getAttribute("aria-label")).includes(
      "Noah Patel",
    ),
  );
  console.log(
    "12. blank slot rejected; 13. selected member, balances, bookings, reviews and offers persisted",
  );
  await click("Marketplace");
  await p.getByText("Build a responsive layout with CSS Grid.").waitFor();
  await click("View Advanced CSS");
  await modal.getByText("Build a responsive layout with CSS Grid.").waitFor();
  await click("Close");
  await click("Filters");
  await modal.locator("select").nth(1).selectOption("Advanced");
  await modal.getByText(/Show .*results/).click();
  verify((await p.locator(".card").count()) === 2);
  await click("Clear filters");
  await click("Find my match");
  await click("Close");
  await click("Leaderboard");
  await click("Marketplace");
  await click("View UI/UX Design in Figma");
  await click("+ Compare");
  await click("View Python Fundamentals");
  await click("+ Compare");
  await click("Compare (2)");
  await click("Close");
  await click("Save Acoustic Guitar Basics");
  await click("Saved skills");
  verify((await p.locator(".card").count()) === 1);
  await select("Alex Morgan");
  await click("My courses");
  verify((await p.getByText("Advanced CSS").count()) === 0);
  await select("Noah Patel");
  await click("My courses");
  const course = p
    .locator("section.course")
    .filter({ hasText: "Advanced CSS" });
  await course.getByText("Build a responsive layout with CSS Grid.").waitFor();
  await course.getByText("Edit description").click();
  await modal.locator("textarea").fill("Arrange a gallery using CSS Grid.");
  await click("Save description");
  await p.reload();
  await click("My courses");
  await course.getByText("Arrange a gallery using CSS Grid.").waitFor();
  await course.getByText("Delete course").click();
  await click("Keep course");
  await course.getByText("Delete course").click();
  await click("Confirm deletion");
  await p.reload();
  await click("My courses");
  verify((await course.count()) === 0);
  await click("Marketplace");
  verify((await p.getByText("Advanced CSS").count()) === 0);
  console.log("live clock, persistent countdown and course deletion passed");
  await p.locator(".profile").click();
  await modal.locator("select").selectOption("Light");
  await click("Reset demo");
  await click("Reset everything");
  verify((await state()).me === 0);
  // Follow the learner-facing refund links using the real clock and demo slots.
  const example = async (label) => {
    await click("Bookings & refunds");
    await modal.locator(".example").filter({ hasText: label }).first().click();
    await click("Confirm booking · 3 credits");
    await click("Cancel session");
  };
  await example("Full refund now");
  await click("Keep booking");
  await click("Bookings & refunds");
  await click("Cancel session");
  await click("Cancel & refund 3 credits");
  verify((await state()).log[0].amount === 3);
  await click("Marketplace");
  await example("Late refund now");
  await modal.screenshot({ path: "preview-refund.png" });
  await click("Cancel & refund 1 credit");
  await p.reload();
  await click("Wallet");
  await click("Refund history");
  verify((await p.locator("button.panel").count()) === 2);
  await p.getByText(/Late refund · 50% rounded down/).waitFor();
  await p.locator("button.panel").first().click();
  await modal.getByText("Slot available again").waitFor();
  await click("Close");
  await select("Leo Garcia");
  await click("View Acoustic Guitar Basics");
  await firstSlot();
  await click("Confirm booking · 3 credits");
  await click("Close");
  await select("Alex Morgan");
  await click("My Sessions");
  await p.getByText("Slot has been rebooked").waitFor();
  await click("Marketplace");
  await click("View Acoustic Guitar Basics");
  await modal.locator(".unavailable summary").click();
  await modal.getByText(/Already booked/).waitFor();
  await click("Close");
  await click("View English for Interviews");
  await modal.getByText("Fully Booked").waitFor();
  verify(
    (await modal.getByRole("button", { name: /Confirm booking/ }).count()) ===
      0,
  );
  await click("Close");
  await click("View Portrait Photography");
  verify(
    await modal.getByRole("button", { name: "Fully Booked" }).isDisabled(),
  );
  await click("Close");
  await select("Ethan Brooks");
  await click("Mentor Desk");
  await click("My courses");
  await p
    .locator("section.panel")
    .filter({ hasText: "Portrait Photography" })
    .getByText("Add slots")
    .click();
  await click("First slot in 1h");
  await click("Add availability");
  await select("Alex Morgan");
  await click("View Portrait Photography");
  await firstSlot();
  await click("Confirm booking · 3 credits");
  await click("Close");
  await click("View Portrait Photography");
  verify(
    await modal.getByRole("button", { name: "Fully Booked" }).isDisabled(),
  );
  await click("Close");
  await select("Ethan Brooks");
  await click("Mentor Desk");
  await click("My courses");
  const withdraw = () =>
    p
      .locator("section.panel")
      .filter({ hasText: "Portrait Photography" })
      .getByText("Cancel offer")
      .click();
  await withdraw();
  await click("Keep offer");
  await withdraw();
  await modal.getByText("1 active booking · 3 credits to refund").waitFor();
  await click("Confirm cancellation");
  await p.reload();
  await select("Alex Morgan");
  verify((await p.getByText("Portrait Photography").count()) === 0);
  await click("My Sessions");
  await p.getByText("Offer cancelled by mentor").waitFor();
  verify((await state()).log[0].amount === 3);
  await click("Marketplace");
  await click("Design");
  await p.locator(".search input").fill("Maya");
  await click("Filters");
  await modal.locator("select").first().selectOption("Top rated");
  await modal.locator("select").nth(1).selectOption("Beginner");
  await click("Show 1 results");
  verify((await p.locator(".card").count()) === 1);
  console.log(
    "refund hub, wallet history, rebooking, unavailable slots and combined filters passed",
  );
  await click("Clear filters");
  await click("View Startup Pitch Practice");
  await firstSlot();
  await click("Confirm booking · 1 credit");
  const session = (await state()).bookings[0];
  await modal.getByText("Switch to Noah Patel (mentor)").click();
  const complete = modal.getByRole("button", {
    name: "Mark session as completed",
  });
  verify(await complete.isDisabled());
  await p.clock.setFixedTime(new Date(session.time + 1000));
  await complete.click();
  await modal.getByText("Switch to Alex Morgan to give review").click();
  await click("5 stars");
  await modal.locator("textarea").fill("Clear feedback on the pitch.");
  await click("Post review");
  await modal.getByText("Review posted").waitFor();
  verify(
    (await state()).bookings.find((b) => b.id === session.id).rating === 5,
  );
  console.log("mentor completion to learner review passed");
} finally {
  await browser.close();
}
