import { loadFont as loadGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadMono } from "@remotion/google-fonts/DMMono";
import { loadFont as loadSans } from "@remotion/google-fonts/DMSans";

export const grotesk = loadGrotesk().fontFamily;
export const mono = loadMono("normal", { weights: ["400", "500"] }).fontFamily;
export const sans = loadSans("normal", { weights: ["400", "500", "700"] }).fontFamily;

/** Matches the application's palette so the video and the product read as one thing. */
export const COLOR = {
  ink: "#122025",
  inkSoft: "#5b6b6f",
  paper: "#f4f7f4",
  white: "#ffffff",
  line: "#dbe5e1",
  teal: "#0c887b",
  tealDeep: "#075c58",
  tealSoft: "#dff4ed",
  orange: "#ef8a55",
  orangeSoft: "#fff0e5",
  board: "#172d31",
  boardDeep: "#0f1c1f",
  green: "#277553",
  red: "#bc4c46",
} as const;

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Footage is recorded at 1600x900; this is where it sits on the 1920x1080 stage. */
export const STAGE = {
  x: 210,
  y: 78,
  width: 1500,
  height: 844,
} as const;
