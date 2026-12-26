// Gallery screenshots against `npm start` on :3100 (headless Chromium has no motion sensor, so the helper counts).
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const out = process.argv[2] ?? "docs/screenshots";
const URL = "http://localhost:3100";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
await ctx.addInitScript(() => { window.speechSynthesis && (window.speechSynthesis.speak = () => {}); });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", e.message));
const shot = async (name, y = 0) => { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(350); await page.screenshot({ path: `${out}/${name}` }); };

await page.goto(URL); await page.waitForTimeout(500); await shot("01-landing.png");
await page.goto(`${URL}/check`); await page.waitForTimeout(400);
await page.getByLabel("Age").fill("74");
await page.getByText("I will stand right next to them").click();
await page.getByRole("button", { name: "Next: three questions" }).click();
for (const [i, v] of [[0, "No"], [1, "Yes"], [2, "Yes"]]) await page.locator("fieldset").nth(i).getByRole("button", { name: v }).click();
await shot("02-three-questions.png");
await page.getByRole("button", { name: "Next: chair stand" }).click();
await page.getByRole("button", { name: /Start: 3, 2, 1/ }).click();
await page.waitForTimeout(3300);
for (let k = 0; k < 6; k++) { await page.keyboard.press("Space"); await page.waitForTimeout(1900); }
await shot("03-chair-stand-running.png");
await page.getByText("Helper count").waitFor({ timeout: 30000 });
await page.getByRole("button", { name: "Next: balance" }).click();
for (let s = 0; s < 3; s++) {
  await page.getByRole("button", { name: /Start 10 seconds/ }).click();
  if (s < 2) { await page.waitForTimeout(10300); await page.getByRole("button", { name: "Next position" }).click(); }
}
await page.waitForTimeout(3200);
await shot("04-balance-tandem.png");
await page.getByRole("button", { name: "Feet moved or needed support" }).click();
await page.getByRole("button", { name: "Next: walking test" }).click();
await shot("05-walking-test.png");
await page.getByRole("button", { name: "Go: start timing" }).click();
await page.waitForTimeout(13200);
await page.getByRole("button", { name: "Sat back down: stop" }).click();
await page.getByRole("button", { name: "See the summary" }).click();
await page.getByText("SteadyHome fall-risk check").waitFor();
await shot("06-summary.png");
await page.goto(`${URL}/checklist`); await page.waitForTimeout(500);
for (const [k, yes] of [[0, 1], [1, 0], [2, 1], [3, 0], [4, 0], [5, 0], [6, 1], [7, 0], [8, 0], [9, 1], [10, 0], [11, 0]]) await page.getByRole("button", { name: yes ? "Yes" : "No", exact: true }).nth(k).click();
await shot("07-checklist.png", (await page.getByRole("heading", { name: /Your score/ }).evaluate((el) => el.getBoundingClientRect().top + window.scrollY)) - 470);
await page.goto(`${URL}/demo`); await page.waitForTimeout(800);
await page.selectOption("select", "10");
await page.getByRole("button", { name: "Play" }).click();
await page.waitForTimeout(8500);
await page.getByRole("button", { name: "Analyse the whole recording at once" }).click(); await page.waitForTimeout(800);
await shot("08-sensor-replay.png", 60);
await page.goto(`${URL}/accuracy`); await page.waitForTimeout(400); await shot("09-accuracy.png", 0);
// second saved check for the progress chart
const m = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
await m.goto(`${URL}/check`); await m.waitForTimeout(400);
await m.getByLabel("Age").fill("74");
await m.getByText("I will stand right next to them").click();
await m.getByRole("button", { name: "Next: three questions" }).click();
await m.screenshot({ path: `${out}/10-mobile.png` });
await page.goto(`${URL}/history`); await page.waitForTimeout(500);
await browser.close();
