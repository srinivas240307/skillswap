import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(new URL("../SkillSwap.html", import.meta.url).href);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const modal = page.locator("dialog");
  const state = () => page.evaluate(() => localStorage.getItem("skillswap-v1"));
  const original = await state();
  await page.getByRole("button", { name: "Play animation" }).waitFor();
  for (const width of [
    320, 360, 390, 430, 600, 701, 768, 900, 915, 1024, 1080, 1200, 1440,
  ]) {
    await page.setViewportSize({ width, height: 850 });
    await page.evaluate(() => document.fonts.ready);
    const problems = await page.evaluate(() => {
      const issues = [];
      const pause = document.querySelector(".motion").getBoundingClientRect(),
        refund = document.querySelector(".refundLink").getBoundingClientRect();
      if (pause.left < refund.right && pause.top < refund.bottom)
        issues.push("pause overlap");
      if (document.documentElement.scrollWidth > innerWidth)
        issues.push("page overflow");
      for (const el of document.querySelectorAll(
        ".bar,.quickbar,.metric,.bottom,.heroActions,.card .content,.search,nav,.right,.wallet,.logo",
      )) {
        if (el.scrollWidth > el.clientWidth + 1)
          issues.push(el.className + " overflow");
      }
      return issues;
    });
    assert.deepEqual(
      problems,
      [],
      "Layout at " + width + "px: " + problems.join(", "),
    );
    assert.equal(
      await page.locator(".wallet + .themeToggle + .bell").count(),
      1,
    );
    if (width === 390 || width === 1440) {
      await click("Switch to light mode");
      await page.reload();
      await page.locator(".app.Light").waitFor();
      await click("Switch to dark mode");
      await page.locator(".app.Dark").waitFor();
      assert.equal(await state(), original);
    }
    await click("View XP and achievements");
    await modal.getByText("Achievements").waitFor();
    await page.keyboard.press("Escape");
    await click("Quick tour");
    if (width === 390) {
      for (const name of [
        "Select Figma",
        "Book for 3 credits",
        "Review cancellation",
        "Try full refund",
        "Complete practice session",
        "4 practice stars",
        "Finish tour",
      ])
        await click(name);
      assert.equal(await state(), original);
    } else await page.keyboard.press("Escape");
  }
  for (const [name, header] of [
    ["Credits", "Credit wallet"],
    ["Upcoming", "My Sessions"],
    ["Learning", "My Sessions"],
    ["Teaching", "Mentor Desk"],
  ]) {
    await page.locator(".metric").filter({ hasText: name }).click();
    await page.getByRole("heading", { name: header, exact: true }).waitFor();
    await click("Marketplace");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .locator(".grid .card")
    .first()
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page
    .locator(".grid .card")
    .first()
    .screenshot({ path: "preview-card.png" });
  await click("Book now");
  await modal.locator(".slotGrid button").first().click();
  await modal.getByText("Review booking").waitFor();
  await page.screenshot({ path: "preview-booking.png" });
  await click("Change slot");
  await modal.locator(".slotGrid button").nth(1).click();
  await click("Confirm booking · 3 credits");
  await modal.getByText("Booking confirmed").waitFor();
  await click("View sessions");
  await page.locator(".status.Booked").waitFor();
  await page.locator(".profile").click();
  await modal.locator("select").selectOption("Light");
  await click("Close");
  await click("Marketplace");
  await click("Quick tour");
  await page.screenshot({ path: "preview-tour.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Tour, dashboard navigation, booking steps, theme and reduced motion passed",
  );
} finally {
  await browser.close();
}
