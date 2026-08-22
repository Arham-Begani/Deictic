/**
 * Regenerates `data/measured-boxes.ts` from the real rendered lecture frames.
 *
 * The fixture's ground-truth geometry is not hand-estimated: this script opens
 * /dev/measure in a real browser, reads the bounding box of every element that
 * carries a data-target-id, and writes those numbers to disk. The app then
 * re-measures at runtime and reports the IoU agreement, so a drift between the
 * annotation and reality shows up in the proof panel instead of hiding.
 *
 * Usage: start the app (npm run dev) and run `npm run measure`.
 */
import { writeFileSync } from "node:fs";
import { existsSync } from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const URL = process.env.MEASURE_URL ?? "http://localhost:3000/dev/measure";
const OUTPUT = path.resolve(process.cwd(), "data/measured-boxes.ts");

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

function findChrome() {
  const found = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(
      `Could not find Chrome. Set CHROME_PATH to your browser executable. Tried:\n${CHROME_CANDIDATES.join("\n")}`,
    );
  }
  return found;
}

const HEADER = `import type { BBox } from "../lib/types";

/**
 * Ground-truth geometry, measured from the rendered lecture frames rather than
 * estimated by hand.
 *
 * Regenerate with \`npm run measure\` (opens /dev/measure in a real browser and
 * rewrites this file). At runtime the viewer re-measures the live DOM and
 * reports the intersection-over-union agreement with these values, so a drift
 * between annotation and reality is visible rather than silent.
 *
 * Generated file — edit the lecture frames, not these numbers.
 */
export const MEASURED_BOXES: Record<string, BBox> = {
`;

async function main() {
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: "shell",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--force-device-scale-factor=1"],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
    await page.goto(URL, { waitUntil: "networkidle0", timeout: 60_000 });
    await page.waitForFunction(
      "window.__DEICTIC_MEASURED__ && Object.keys(window.__DEICTIC_MEASURED__).length > 40",
      { timeout: 30_000 },
    );
    // Let web fonts settle so glyph metrics are final before reading.
    await page.evaluate(() => document.fonts?.ready);
    await new Promise((resolve) => setTimeout(resolve, 600));

    const boxes = await page.evaluate(() => window.__DEICTIC_MEASURED__);
    const ids = Object.keys(boxes).sort();
    if (ids.length === 0) throw new Error("No target elements were measured.");

    const body = ids
      .map((id) => {
        const { x, y, width, height } = boxes[id];
        const round = (value) => Math.round(value * 100) / 100;
        return `  "${id}": { x: ${round(x)}, y: ${round(y)}, width: ${round(width)}, height: ${round(height)} },`;
      })
      .join("\n");

    writeFileSync(OUTPUT, `${HEADER}${body}\n};\n`, "utf8");
    console.log(`Measured ${ids.length} target elements -> data/measured-boxes.ts`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
