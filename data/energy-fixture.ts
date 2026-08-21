import type { LectureFixture, VisualTarget } from "../lib/types";

const targets: VisualTarget[] = [
  { id: "energy-battery", type: "object", label: "battery source", frameId: "energy-circuit", frameTimeMs: 12000, bbox: { x: 18, y: 38, width: 19, height: 26 } },
  { id: "energy-voltage-equation", type: "equation", label: "V = IR", frameId: "energy-voltage", frameTimeMs: 24000, bbox: { x: 33, y: 35, width: 34, height: 17 } },
  { id: "energy-current-arrow", type: "region", label: "current arrow", frameId: "energy-current", frameTimeMs: 36000, bbox: { x: 27, y: 38, width: 38, height: 20 } },
  { id: "energy-power-equation", type: "equation", label: "P = VI", frameId: "energy-power", frameTimeMs: 48000, bbox: { x: 34, y: 35, width: 32, height: 17 } },
  { id: "energy-transfer-diagram", type: "diagram", label: "energy path diagram", frameId: "energy-transfer", frameTimeMs: 60000, bbox: { x: 27, y: 25, width: 47, height: 51 } },
  { id: "energy-load-term", type: "equation_term", label: "I_load", frameId: "energy-load", frameTimeMs: 72000, bbox: { x: 47, y: 34, width: 24, height: 17 } },
];

export const energyFixture: LectureFixture = {
  id: "energy-transfer-01",
  title: "Energy transfer in a simple circuit",
  subtitle: "A second STEM domain with an object target and six deliberate references",
  durationMs: 84000,
  frames: [
    { id: "energy-title", timeMs: 0, title: "Energy transfer", eyebrow: "ELECTRICITY / 02", kind: "momentum", targetIds: [] },
    { id: "energy-circuit", timeMs: 12000, title: "The source", eyebrow: "CIRCUIT MODEL", kind: "arrow", targetIds: ["energy-battery"] },
    { id: "energy-voltage", timeMs: 24000, title: "Potential difference", eyebrow: "OHM'S LAW", kind: "force", targetIds: ["energy-voltage-equation"] },
    { id: "energy-current", timeMs: 36000, title: "Conventional current", eyebrow: "DIRECTION", kind: "vector", targetIds: ["energy-current-arrow"] },
    { id: "energy-power", timeMs: 48000, title: "Power delivered", eyebrow: "RATE OF TRANSFER", kind: "delta", targetIds: ["energy-power-equation"] },
    { id: "energy-transfer", timeMs: 60000, title: "Energy path", eyebrow: "SYSTEM VIEW", kind: "net", targetIds: ["energy-transfer-diagram"] },
    { id: "energy-load", timeMs: 72000, title: "The load current", eyebrow: "TAKEAWAY", kind: "summary", targetIds: ["energy-load-term"] },
  ],
  captions: [
    { id: "energy-caption-01", startMs: 8000, endMs: 16000, text: "This component supplies the potential difference.", references: ["energy-reference-01"] },
    { id: "energy-caption-02", startMs: 20000, endMs: 28000, text: "This equation gives us the current.", references: ["energy-reference-02"] },
    { id: "energy-caption-03", startMs: 32000, endMs: 40000, text: "The arrow here shows conventional current.", references: ["energy-reference-03"] },
    { id: "energy-caption-04", startMs: 44000, endMs: 52000, text: "That equation describes the power delivered.", references: ["energy-reference-04"] },
    { id: "energy-caption-05", startMs: 56000, endMs: 64000, text: "This diagram shows energy leaving the source.", references: ["energy-reference-05"] },
    { id: "energy-caption-06", startMs: 68000, endMs: 76000, text: "This term is the load current.", references: ["energy-reference-06"] },
  ],
  references: [
    { id: "energy-reference-01", phrase: "this component", startMs: 8000, endMs: 16000, targetId: "energy-battery", targetType: "object", targetLabel: "battery source", frameTimeMs: 12000, groundTruthBBox: targets[0].bbox },
    { id: "energy-reference-02", phrase: "this equation", startMs: 20000, endMs: 28000, targetId: "energy-voltage-equation", targetType: "equation", targetLabel: "V = IR", frameTimeMs: 24000, groundTruthBBox: targets[1].bbox },
    { id: "energy-reference-03", phrase: "here", startMs: 32000, endMs: 40000, targetId: "energy-current-arrow", targetType: "region", targetLabel: "current arrow", frameTimeMs: 36000, groundTruthBBox: targets[2].bbox },
    { id: "energy-reference-04", phrase: "that equation", startMs: 44000, endMs: 52000, targetId: "energy-power-equation", targetType: "equation", targetLabel: "P = VI", frameTimeMs: 48000, groundTruthBBox: targets[3].bbox },
    { id: "energy-reference-05", phrase: "this diagram", startMs: 56000, endMs: 64000, targetId: "energy-transfer-diagram", targetType: "diagram", targetLabel: "energy path diagram", frameTimeMs: 60000, groundTruthBBox: targets[4].bbox },
    { id: "energy-reference-06", phrase: "this term", startMs: 68000, endMs: 76000, targetId: "energy-load-term", targetType: "equation_term", targetLabel: "I_load", frameTimeMs: 72000, groundTruthBBox: targets[5].bbox },
  ],
  targets,
};
