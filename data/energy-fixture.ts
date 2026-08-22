import type { LectureFixture, VisualTarget } from "../lib/types";
import { MEASURED_BOXES } from "./measured-boxes";

/**
 * A second STEM domain, built to the same rule as the mechanics fixture: every
 * frame offers several plausible referents so resolution has to be earned.
 */
const box = (id: string, fallback: VisualTarget["bbox"]) => MEASURED_BOXES[id] ?? fallback;

const targets: VisualTarget[] = [
  // ---- energy-circuit (12s) : "This component supplies the potential difference."
  { id: "energy-loop", type: "region", label: "circuit loop", surfaceText: "", frameId: "energy-circuit", frameTimeMs: 12000, bbox: box("energy-loop", { x: 24, y: 34, width: 52, height: 44 }) },
  { id: "energy-battery", type: "object", label: "battery source", surfaceText: "+ −", frameId: "energy-circuit", frameTimeMs: 12000, bbox: box("energy-battery", { x: 20, y: 44, width: 10, height: 17 }) },
  { id: "energy-resistor", type: "object", label: "resistor load", surfaceText: "", frameId: "energy-circuit", frameTimeMs: 12000, bbox: box("energy-resistor", { x: 68, y: 45, width: 12, height: 14 }) },

  // ---- energy-voltage (24s) : "This equation gives us the current."
  { id: "energy-voltage-equation", type: "equation", label: "V = IR", surfaceText: "V = IR", frameId: "energy-voltage", frameTimeMs: 24000, bbox: box("energy-voltage-equation", { x: 30, y: 36, width: 38, height: 17 }) },
  { id: "energy-v-term", type: "equation_term", label: "V", surfaceText: "V", frameId: "energy-voltage", frameTimeMs: 24000, bbox: box("energy-v-term", { x: 30, y: 36, width: 8, height: 17 }) },
  { id: "energy-ir-term", type: "equation_term", label: "IR", surfaceText: "IR", frameId: "energy-voltage", frameTimeMs: 24000, bbox: box("energy-ir-term", { x: 52, y: 36, width: 16, height: 17 }) },
  { id: "energy-voltage-note", type: "region", label: "across the load note", surfaceText: "across the load", frameId: "energy-voltage", frameTimeMs: 24000, bbox: box("energy-voltage-note", { x: 13, y: 68, width: 20, height: 5 }) },

  // ---- energy-current (36s) : "The arrow here shows conventional current."
  { id: "energy-current-axes", type: "region", label: "reference line", surfaceText: "", frameId: "energy-current", frameTimeMs: 36000, bbox: box("energy-current-axes", { x: 19, y: 28, width: 62, height: 58 }) },
  { id: "energy-current-arrow", type: "region", label: "conventional current arrow", surfaceText: "I →", frameId: "energy-current", frameTimeMs: 36000, bbox: box("energy-current-arrow", { x: 24, y: 34, width: 36, height: 16 }) },
  { id: "energy-current-node", type: "object", label: "junction node", surfaceText: "", frameId: "energy-current", frameTimeMs: 36000, bbox: box("energy-current-node", { x: 66, y: 51, width: 2, height: 3 }) },

  // ---- energy-power (48s) : "That equation describes the power delivered."
  { id: "energy-power-equation", type: "equation", label: "P = VI", surfaceText: "P = VI", frameId: "energy-power", frameTimeMs: 48000, bbox: box("energy-power-equation", { x: 30, y: 36, width: 38, height: 17 }) },
  { id: "energy-p-term", type: "equation_term", label: "P", surfaceText: "P", frameId: "energy-power", frameTimeMs: 48000, bbox: box("energy-p-term", { x: 30, y: 36, width: 8, height: 17 }) },
  { id: "energy-vi-term", type: "equation_term", label: "VI", surfaceText: "VI", frameId: "energy-power", frameTimeMs: 48000, bbox: box("energy-vi-term", { x: 52, y: 36, width: 16, height: 17 }) },

  // ---- energy-transfer (60s) : "This diagram shows energy leaving the source."
  { id: "energy-transfer-diagram", type: "diagram", label: "energy path diagram", surfaceText: "", frameId: "energy-transfer", frameTimeMs: 60000, bbox: box("energy-transfer-diagram", { x: 17, y: 27, width: 66, height: 60 }) },
  { id: "energy-transfer-source", type: "object", label: "source block", surfaceText: "m", frameId: "energy-transfer", frameTimeMs: 60000, bbox: box("energy-transfer-source", { x: 21, y: 47, width: 15, height: 20 }) },
  { id: "energy-transfer-arrow", type: "region", label: "energy out arrow", surfaceText: "out", frameId: "energy-transfer", frameTimeMs: 60000, bbox: box("energy-transfer-arrow", { x: 42, y: 38, width: 30, height: 22 }) },

  // ---- energy-load (72s) : "This term is the load current."
  { id: "energy-load-equation", type: "equation", label: "I_load = P/V", surfaceText: "I_load = P/V", frameId: "energy-load", frameTimeMs: 72000, bbox: box("energy-load-equation", { x: 23, y: 35, width: 52, height: 17 }) },
  { id: "energy-load-term", type: "equation_term", label: "I_load", surfaceText: "I_load", frameId: "energy-load", frameTimeMs: 72000, bbox: box("energy-load-term", { x: 23, y: 35, width: 24, height: 17 }) },
  { id: "energy-pv-term", type: "equation_term", label: "P/V", surfaceText: "P/V", frameId: "energy-load", frameTimeMs: 72000, bbox: box("energy-pv-term", { x: 58, y: 35, width: 18, height: 17 }) },
];

const targetIdsFor = (frameId: string) => targets.filter((target) => target.frameId === frameId).map((target) => target.id);
const targetById = new Map(targets.map((target) => [target.id, target]));

const reference = (id: string, phrase: string, startMs: number, endMs: number, targetId: string) => {
  const target = targetById.get(targetId);
  if (!target) throw new Error(`Energy reference ${id} points at unknown target ${targetId}.`);
  return {
    id,
    phrase,
    startMs,
    endMs,
    targetId,
    targetType: target.type,
    targetLabel: target.label,
    frameTimeMs: target.frameTimeMs,
    groundTruthBBox: target.bbox,
  };
};

export const energyFixture: LectureFixture = {
  id: "energy-transfer-01",
  title: "Energy transfer in a simple circuit",
  subtitle: "A second STEM domain with object targets and six deliberate references",
  durationMs: 84000,
  frames: [
    { id: "energy-title", timeMs: 0, title: "Energy transfer", eyebrow: "ELECTRICITY / 02", kind: "circuit", targetIds: [] },
    { id: "energy-circuit", timeMs: 12000, title: "The source", eyebrow: "CIRCUIT MODEL", kind: "circuit", targetIds: targetIdsFor("energy-circuit") },
    { id: "energy-voltage", timeMs: 24000, title: "Potential difference", eyebrow: "OHM'S LAW", kind: "voltage", targetIds: targetIdsFor("energy-voltage") },
    { id: "energy-current", timeMs: 36000, title: "Conventional current", eyebrow: "DIRECTION", kind: "current", targetIds: targetIdsFor("energy-current") },
    { id: "energy-power", timeMs: 48000, title: "Power delivered", eyebrow: "RATE OF TRANSFER", kind: "power", targetIds: targetIdsFor("energy-power") },
    { id: "energy-transfer", timeMs: 60000, title: "Energy path", eyebrow: "SYSTEM VIEW", kind: "transfer", targetIds: targetIdsFor("energy-transfer") },
    { id: "energy-load", timeMs: 72000, title: "The load current", eyebrow: "TAKEAWAY", kind: "load", targetIds: targetIdsFor("energy-load") },
  ],
  captions: [
    { id: "energy-caption-01", startMs: 8000, endMs: 16000, text: "The plus terminal sits on this component.", references: ["energy-reference-01"] },
    { id: "energy-caption-02", startMs: 20000, endMs: 28000, text: "This equation relates voltage, current, and resistance.", references: ["energy-reference-02"] },
    { id: "energy-caption-03", startMs: 32000, endMs: 40000, text: "The arrow here points the way current flows.", references: ["energy-reference-03"] },
    { id: "energy-caption-04", startMs: 44000, endMs: 52000, text: "That equation describes the power delivered.", references: ["energy-reference-04"] },
    { id: "energy-caption-05", startMs: 56000, endMs: 64000, text: "This diagram shows the whole energy path.", references: ["energy-reference-05"] },
    { id: "energy-caption-06", startMs: 68000, endMs: 76000, text: "This term is the load current.", references: ["energy-reference-06"] },
  ],
  references: [],
  targets,
};

energyFixture.references = [
  reference("energy-reference-01", "this component", 8000, 16000, "energy-battery"),
  reference("energy-reference-02", "this equation", 20000, 28000, "energy-voltage-equation"),
  reference("energy-reference-03", "here", 32000, 40000, "energy-current-arrow"),
  reference("energy-reference-04", "that equation", 44000, 52000, "energy-power-equation"),
  reference("energy-reference-05", "this diagram", 56000, 64000, "energy-transfer-diagram"),
  reference("energy-reference-06", "this term", 68000, 76000, "energy-load-term"),
];
