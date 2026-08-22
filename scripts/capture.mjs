/**
 * Captures the real Deictic app for the demo video.
 *
 * An earlier version of this used Chrome's screencast, but that API only emits
 * a frame when the page repaints, so its timeline drifts by several seconds
 * against wall clock and camera cues cannot be placed reliably.
 *
 * Instead this drives the app through the same clicks a judge would make and
 * captures a full-page screenshot of each resulting state at 2x device pixels,
 * together with the measured document-space rectangle of the element that
 * matters at that moment. Remotion then owns all motion: it pans and zooms a
 * camera between those measured rectangles at an exact frame rate, and
 * cross-fades between states when a click changes the page.
 *
 * The imagery is still the real product, and the camera targets are still
 * measured from the real layout — the timeline is simply deterministic.
 *
 * Usage: start the app (npm run dev) and run `npm run capture`.
 * Output: demo/public/shots/ *.jpg + shots.json
 */
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const BASE = process.env.CAPTURE_URL ?? "http://localhost:3000";
const OUT_DIR = path.resolve(process.cwd(), "demo/public/shots");
/** The manifest lives in src/ so the Remotion project can import it directly. */
const MANIFEST = path.resolve(process.cwd(), "demo/src/shots.json");

/** Wide layout: two columns. */
const WIDE = { width: 1280, height: 800, deviceScaleFactor: 2 };
/** Stacked layout: below the 1000px breakpoint, panels go full width. */
const STACKED = { width: 960, height: 800, deviceScaleFactor: 2 };

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);

const findChrome = () => {
  const found = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!found) throw new Error("Set CHROME_PATH to your Chrome executable.");
  return found;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CLEAN_CSS = `
  ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
  html { scrollbar-width: none !important; }
  * { caret-color: transparent !important; }
  nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }
  /* Freeze looping animations so a still never lands on an awkward phase. */
  .target-box.is-selected { animation: none !important; }
`;

async function newPage(browser, url, viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.goto(url, { waitUntil: "networkidle0", timeout: 60_000 });
  await page.addStyleTag({ content: CLEAN_CSS });
  await page.evaluate(() => document.fonts?.ready);
  await sleep(700);
  return page;
}

/**
 * Nudges the timeline scrubber, which clears the current highlight. The demo
 * loads with the sign reference already resolved, so without this the "click
 * the reference" beat would capture no visible change.
 */
async function clearHighlight(page, valueMs) {
  await page.evaluate((value) => {
    const input = document.querySelector(".scrubber");
    if (!input) return;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, String(value));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, valueMs);
}

/** Click by visible text so the script survives markup tweaks. */
async function clickByText(page, selector, text) {
  const clicked = await page.evaluate(
    (sel, needle) => {
      const element = [...document.querySelectorAll(sel)].find((node) =>
        node.textContent?.toLowerCase().includes(needle.toLowerCase()),
      );
      if (!element) return false;
      element.click();
      return true;
    },
    selector,
    text,
  );
  if (!clicked) console.warn(`  ! no ${selector} containing "${text}"`);
  return clicked;
}

/**
 * A capture session for one beat. `shot` takes a full-page screenshot and
 * measures a focus rectangle in document space; `look` reuses the previous
 * screenshot and only records a new camera target.
 */
async function session(browser, beat, url, viewport, run) {
  console.log(`capturing ${beat}…`);
  const page = await newPage(browser, url, viewport);
  const shots = [];
  let shotIndex = 0;
  let lastImage = null;
  let pageSize = null;

  const measure = async (selector, pad) => {
    const rect = await page.evaluate(
      (sel, padding) => {
        const element = document.querySelector(sel);
        if (!element) return null;
        const box = element.getBoundingClientRect();
        const padX = box.width * padding;
        const padY = box.height * padding;
        return {
          x: box.left + window.scrollX - padX,
          y: box.top + window.scrollY - padY,
          width: box.width + padX * 2,
          height: box.height + padY * 2,
        };
      },
      selector,
      pad,
    );
    if (!rect) throw new Error(`focus target not found in ${beat}: ${selector}`);
    return rect;
  };

  const capture = async () => {
    shotIndex += 1;
    const file = `${beat}-${String(shotIndex).padStart(2, "0")}.jpg`;
    // Scroll to the top so full-page capture starts from a known origin.
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(160);
    await page.screenshot({ path: path.join(OUT_DIR, file), fullPage: true, type: "jpeg", quality: 92 });
    pageSize = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    lastImage = file;
    return file;
  };

  /** New page state: re-screenshot, then look at `selector`. */
  const shot = async (selector, { pad = 0.04, durationInFrames = 100 } = {}) => {
    const file = await capture();
    shots.push({ image: `shots/${file}`, rect: await measure(selector, pad), durationInFrames });
  };

  /** Same page state: move the camera to a different element. */
  const look = async (selector, { pad = 0.04, durationInFrames = 100 } = {}) => {
    if (!lastImage) throw new Error(`look() before shot() in ${beat}`);
    shots.push({ image: `shots/${lastImage}`, rect: await measure(selector, pad), durationInFrames });
  };

  try {
    await run({ page, shot, look });
  } finally {
    await page.close();
  }

  return { beat, pageSize, shots };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  for (const file of readdirSync(OUT_DIR)) {
    try {
      unlinkSync(path.join(OUT_DIR, file));
    } catch {
      console.warn(`  ! could not remove ${file}`);
    }
  }

  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: "shell",
    args: ["--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1"],
  });

  const beats = [];

  try {
    // 1. The barrier: a plain caption with an unresolvable "this".
    beats.push(
      await session(browser, "01-problem", `${BASE}/demo`, WIDE, async ({ shot, look }) => {
        await shot(".lecture-stage", { pad: 0.06, durationInFrames: 140 });
        await look(".caption-comparison .caption-card", { pad: 0.12, durationInFrames: 160 });
      }),
    );

    // 2. The resolution: click the reference chip, watch the target light up.
    beats.push(
      await session(browser, "02-resolve", `${BASE}/demo`, WIDE, async ({ page, shot, look }) => {
        // Start unresolved so the click has something to change.
        await clearHighlight(page, 30500);
        await sleep(400);
        await shot(".caption-comparison", { pad: 0.05, durationInFrames: 110 });
        await clickByText(page, ".caption-reference", "this");
        await sleep(500);
        await shot(".caption-card.resolved", { pad: 0.1, durationInFrames: 110 });
        await look(".lecture-stage", { pad: 0.05, durationInFrames: 140 });
      }),
    );

    // 3. The reasoning: the ranked candidate list, including what was rejected.
    beats.push(
      await session(browser, "03-inspect", `${BASE}/demo`, WIDE, async ({ page, shot, look }) => {
        await shot(".candidate-table", { pad: 0.06, durationInFrames: 150 });
        await page.evaluate(() => {
          const rows = [...document.querySelectorAll(".candidate-row")];
          rows[1]?.click();
        });
        await sleep(500);
        await shot(".candidate-table", { pad: 0.06, durationInFrames: 110 });
        await look(".lecture-stage", { pad: 0.05, durationInFrames: 130 });
      }),
    );

    // 4. A different phrase type, resolved by a spatial cue.
    beats.push(
      await session(browser, "04-second-example", `${BASE}/demo`, WIDE, async ({ page, shot, look }) => {
        await page.evaluate(() => {
          const buttons = [...document.querySelectorAll(".timeline-button")];
          buttons[6]?.click(); // "Now divide by this value below the line."
        });
        await sleep(600);
        await shot(".caption-comparison", { pad: 0.05, durationInFrames: 130 });
        await look(".lecture-stage", { pad: 0.05, durationInFrames: 130 });
        await look(".candidate-table", { pad: 0.06, durationInFrames: 140 });
      }),
    );

    // 5. The proof: run verification and show every number recalculating.
    beats.push(
      await session(browser, "05-proof", `${BASE}/demo`, STACKED, async ({ page, shot }) => {
        await shot(".proof-panel .proof-content", { pad: 0.03, durationInFrames: 120 });
        await clickByText(page, ".proof-actions .button", "Run verification");
        await sleep(1400);
        await shot(".proof-panel .proof-content", { pad: 0.03, durationInFrames: 150 });
      }),
    );

    // 6. The anti-hardcode check: move the target, re-resolve from scratch.
    beats.push(
      await session(browser, "06-adversarial", `${BASE}/demo`, STACKED, async ({ page, shot, look }) => {
        await shot(".adversarial-compare", { pad: 0.09, durationInFrames: 130 });
        await clickByText(page, ".proof-actions .button", "Run adversarial");
        await sleep(1400);
        await shot(".adversarial-panel .proof-content", { pad: 0.03, durationInFrames: 150 });
      }),
    );

    // 7. The second domain, proving the engine is not lecture-specific.
    beats.push(
      await session(browser, "07-lab", `${BASE}/lab`, WIDE, async ({ shot, look }) => {
        await shot(".lecture-stage", { pad: 0.05, durationInFrames: 130 });
        await look(".candidate-table", { pad: 0.06, durationInFrames: 140 });
      }),
    );

    writeFileSync(MANIFEST, `${JSON.stringify({ beats }, null, 2)}\n`, "utf8");

    console.log(`\nCaptured to ${OUT_DIR}`);
    for (const beat of beats) {
      const frames = beat.shots.reduce((sum, shot) => sum + shot.durationInFrames, 0);
      console.log(
        `  ${beat.beat}: ${beat.shots.length} shots, ${frames} frames, page ${beat.pageSize.width}x${beat.pageSize.height}`,
      );
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
