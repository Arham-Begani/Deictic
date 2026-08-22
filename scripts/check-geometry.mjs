/**
 * Regression check: target geometry must not depend on viewport width.
 *
 * The lecture frame originally used viewport-relative `clamp()` font sizes, so
 * the same equation term occupied a different percentage of the frame at
 * different window widths and the highlight drifted away from the annotation.
 * The board now renders in a fixed 1200x675 coordinate space that is scaled to
 * fit, which makes every percentage width-invariant. This asserts that.
 *
 * Usage: start the app (npm run dev) and run `npm run check:geometry`.
 */
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const URL = process.env.MEASURE_URL ?? "http://localhost:3000/dev/measure";
const WIDTHS = [760, 1000, 1280, 1600, 1920];
const REFERENCE_WIDTH = 1280;
const MIN_IOU = 0.98;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);

const iou = (a, b) => {
  const left = Math.max(a.x, b.x);
  const top = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  const intersection = Math.max(0, right - left) * Math.max(0, bottom - top);
  const union = a.width * a.height + b.width * b.height - intersection;
  return union === 0 ? 0 : intersection / union;
};

async function measureAt(browser, width) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
    await page.goto(URL, { waitUntil: "networkidle0", timeout: 60_000 });
    await page.waitForFunction(
      "window.__DEICTIC_MEASURED__ && Object.keys(window.__DEICTIC_MEASURED__).length > 40",
      { timeout: 30_000 },
    );
    await page.evaluate(() => document.fonts?.ready);
    await new Promise((resolve) => setTimeout(resolve, 500));
    return await page.evaluate(() => window.__DEICTIC_MEASURED__);
  } finally {
    await page.close();
  }
}

async function main() {
  const executablePath = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!executablePath) throw new Error("Set CHROME_PATH to your Chrome executable.");

  const browser = await puppeteer.launch({ executablePath, headless: "shell", args: ["--no-sandbox"] });
  let failed = false;

  try {
    const measurements = {};
    for (const width of WIDTHS) measurements[width] = await measureAt(browser, width);

    const reference = measurements[REFERENCE_WIDTH];
    const ids = Object.keys(reference);
    if (ids.length === 0) throw new Error("No target elements were measured.");

    for (const width of WIDTHS) {
      const scores = ids.map((id) => (measurements[width][id] ? iou(reference[id], measurements[width][id]) : 0));
      const worst = Math.min(...scores);
      const worstId = ids[scores.indexOf(worst)];
      const mean = scores.reduce((sum, value) => sum + value, 0) / scores.length;
      const ok = worst >= MIN_IOU;
      if (!ok) failed = true;
      console.log(
        `${ok ? "ok  " : "FAIL"} width ${String(width).padStart(4)}: mean IoU ${mean.toFixed(4)}, ` +
          `worst ${worst.toFixed(4)} (${worstId})`,
      );
    }
  } finally {
    await browser.close();
  }

  if (failed) {
    console.error(`\nTarget geometry drifts with viewport width (min IoU ${MIN_IOU}).`);
    process.exitCode = 1;
  } else {
    console.log(`\nTarget geometry is width-invariant across ${WIDTHS.length} viewports.`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
