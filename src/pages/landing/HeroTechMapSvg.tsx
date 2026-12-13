import { useEffect, useRef } from "react";

/* ============================================================================
   ULTRA-OPTIMIZED ISOMETRIC 3D CITY CANVAS ENGINE
   - 1 <canvas> DOM node (replaces 2,000+ SVG nodes & 130+ SVG blur filters)
   - Zero React re-renders after mount (all route picking & animation in rAF)
   - Static city + bloomed yellow windows baked ONCE to an offscreen canvas
     after the 1.25s building-rise intro -> < 0.5ms/frame steady-state cost
   - Zero CSS blur() filters on cloud layers (pure soft radial-gradients)
   ============================================================================ */
const WORLD_W = 1440;
const WORLD_H = 860;

const CYCLE_DURATION = 11.0;
const T_FADE_IN = 0.6;
const T_FLIGHT_START = 0.7;
const T_FLIGHT_END = 6.9;
const T_HOLD_END = 9.4;
const T_FADE_OUT = 10.6;
const INTRO_DONE_TIME = 1.25; // Seconds until all buildings finish rising and bake to offscreen cache

const CYAN = "#02A9D9";
const RED = "#EF4444";
const RED_SOFT = "#F87171";
const BG_MAP = "#05080E";

/* ---------------- TUNABLE WINDOW & BEACON CONSTANTS ---------------- */
const WINDOW_AMBER = "#FBBF24";          // Warm amber window light
const WINDOW_COOL_WHITE = "#FDE047";     // Warm golden-yellow secondary shade (no white)
const WINDOW_AMBER_RATIO = 0.68;         // 68% warm amber, 32% cool white
const FACE_LEFT_BRIGHTNESS = 0.68;       // SW face (shaded side) brightness multiplier
const FACE_RIGHT_BRIGHTNESS = 1.0;       // SE face (lit side) brightness multiplier
const WINDOW_LOW_OPACITY_MIN = 0.18;     // Softer low-opacity tier
const WINDOW_LOW_OPACITY_MAX = 0.34;
const WINDOW_BRIGHT_CHANCE = 0.14;       // 14% of lit windows at accent brightness
const WINDOW_BRIGHT_OPACITY_MIN = 0.46;  // Subtle accent lights, clearly below cyan route & drone
const WINDOW_BRIGHT_OPACITY_MAX = 0.62;
const WINDOW_GLOW_PAD_CELL = 0.14;       // Subtle tight glow so sharp window edges stay crisp
const WINDOW_GLOW_PAD_Z = 0.5;           // Glow quad vertical expansion (px)
const WINDOW_GLOW_OPACITY_MULT = 0.15;   // Subtle glow opacity relative to sharp window
const WINDOW_FADE_SUBSET = 0.02;         // ~2% of lit windows slowly fade on/off
const WINDOW_FADE_MIN_SEC = 2.0;         // Slow fade half-cycle min (seconds)
const WINDOW_FADE_MAX_SEC = 4.0;         // Slow fade half-cycle max (seconds)
const BEACON_COUNT = 6;                  // Only the 6 tallest buildings get red beacons
const BEACON_PERIOD_SEC = 2.0;           // Blink cycle (~2 seconds)

const TILE_W = 104;
const TILE_H = 52;
const ORIGIN_X = 720;
const ORIGIN_Y = 20;
const FLIGHT_ALTITUDE = 30; // Clean parallel cruise altitude above streets (with vertical takeoff/landing)

interface Pt {
  x: number;
  y: number;
}

const iso = (u: number, v: number, z = 0): Pt => ({
  x: ORIGIN_X + (u - v) * TILE_W,
  y: ORIGIN_Y + (u + v) * TILE_H - z,
});

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

/* ---------------- 6 PRE-BAKED ORTHOGONAL ISOMETRIC FLIGHT CORRIDORS ---------------- */
type UV = [number, number];

// Desktop pure orthogonal (u or v) street corridors framing the centered logo
const ROUTE_WAYPOINTS: UV[][] = [
  [[1, 6], [1, 1], [6, 1]],         // Upper-left sweeping L-arc
  [[7, 2], [7, 7], [2, 7]],         // Lower-right sweeping L-arc
  [[2, 1], [7, 1], [7, 6]],         // Upper-right sweeping L-arc
  [[6, 7], [1, 7], [1, 2]],         // Lower-left sweeping L-arc
  [[1, 5], [1, 1], [5, 1]],         // West-to-North corridor
  [[7, 3], [7, 7], [3, 7]],         // East-to-South corridor
];

// Mobile (< 768px) vertical-space corridors (upper sky y~124-228 & lower city y~644-748)
// Keeps the drone on-screen ~95% of its flight while staying completely clear of the logo & buttons
const MOBILE_ROUTE_WAYPOINTS: UV[][] = [
  [[0, 2], [2, 2], [2, 0]],         // Upper skyline V-sweep (left -> center -> right)
  [[2, 0], [2, 2], [0, 2]],         // Upper skyline V-sweep (right -> center -> left)
  [[1, 3], [1, 1], [3, 1]],         // Upper skyline peak arc (left -> top -> right)
  [[5, 7], [7, 7], [7, 5]],         // Lower skyline V-sweep (left -> bottom -> right)
  [[7, 5], [7, 7], [5, 7]],         // Lower skyline V-sweep (right -> bottom -> left)
  [[6, 8], [6, 6], [8, 6]],         // Lower skyline peak arc (left -> mid-low -> right)
];

/* ---------------- PRECOMPUTED STATIC CITY DATA (GENERATED ONCE AT MODULE LOAD) ---------------- */
interface PrismGeom {
  left: [Pt, Pt, Pt, Pt];
  right: [Pt, Pt, Pt, Pt];
  top: [Pt, Pt, Pt, Pt];
}

interface WindowQuad {
  pts: [Pt, Pt, Pt, Pt];
  glowPts: [Pt, Pt, Pt, Pt];
  color: string;
  opacity: number;
  partIdx: number;
  lit: boolean;
  mobileKeep: boolean;
  fadePeriodSec?: number;
  fadePhase?: number;
}

interface RooftopBeacon {
  x: number;
  y: number;
  phase: number;
  edgeFade: number;
}

interface AntennaDetail {
  base: Pt;
  tip: Pt;
  crossY?: number;
}

interface BuildingData {
  parts: PrismGeom[];
  windows: WindowQuad[];
  roofRails: [Pt, Pt, Pt, Pt][];
  hvacUnits: PrismGeom[];
  antennas: AntennaDetail[];
  height: number;
  topCenter: Pt;
  riseDelaySec: number;
  baseY: number;
  edgeFade: number;
}

interface StreetTree {
  x: number;
  y: number;
  scale: number;
  edgeFade: number;
}

interface StreetLamp {
  x: number;
  y: number;
  edgeFade: number;
}

const PARK_BLOCKS = new Set(["1,4", "2,2", "5,1", "6,5", "2,6", "5,6"]);

function pointInQuad(p: Pt, q: [Pt, Pt, Pt, Pt]): boolean {
  let pos = 0;
  let neg = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) & 3];
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (cross > 0) pos++;
    else if (cross < 0) neg++;
    if (pos > 0 && neg > 0) return false;
  }
  return true;
}

const CITY_DATA = (() => {
  let seed = 137;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const makeBox = (u: number, v: number, du: number, dv: number, z0: number, z1: number): PrismGeom => {
    const p10 = iso(u + du, v, z0);
    const p11 = iso(u + du, v + dv, z0);
    const p01 = iso(u, v + dv, z0);
    const t00 = iso(u, v, z1);
    const t10 = iso(u + du, v, z1);
    const t11 = iso(u + du, v + dv, z1);
    const t01 = iso(u, v + dv, z1);
    return {
      left: [t01, t11, p11, p01],
      right: [t10, t11, p11, p10],
      top: [t00, t10, t11, t01],
    };
  };

  const rawBuildings: { u: number; v: number; du: number; dv: number; h: number; dist: number }[] = [];
  const streetTrees: StreetTree[] = [];

  for (let u = -2; u <= 10; u++) {
    for (let v = -2; v <= 10; v++) {
      if (PARK_BLOCKS.has(`${u},${v}`)) continue;
      const distFromCenter = Math.hypot(u + 0.5 - 4, v + 0.5 - 4);
      if (distFromCenter > 6.8) continue;

      const blockFade = 1 - smoothstep(4.6, 6.6, distFromCenter);
      const isPlaza = distFromCenter < 1.35;
      const count = isPlaza ? 1 : rand() > 0.36 ? 2 : 1;

      // Strict non-overlapping sub-plots inside each 1x1 block (guaranteed 0.08 alley gap)
      const plots: { bu: number; bv: number; du: number; dv: number }[] = [];
      if (count === 1) {
        const du = 0.42 + rand() * 0.28;
        const dv = 0.42 + rand() * 0.28;
        const bu = u + 0.14 + rand() * (0.72 - du);
        const bv = v + 0.14 + rand() * (0.72 - dv);
        plots.push({ bu, bv, du, dv });
      } else if (rand() > 0.5) {
        // Split cleanly along U: [0.12..0.46] and [0.54..0.88]
        const du1 = 0.28 + rand() * 0.06;
        const dv1 = 0.46 + rand() * 0.24;
        const du2 = 0.28 + rand() * 0.06;
        const dv2 = 0.46 + rand() * 0.24;
        plots.push({ bu: u + 0.12, bv: v + 0.13 + rand() * (0.74 - dv1), du: du1, dv: dv1 });
        plots.push({ bu: u + 0.54, bv: v + 0.13 + rand() * (0.74 - dv2), du: du2, dv: dv2 });
      } else {
        // Split cleanly along V: [0.12..0.46] and [0.54..0.88]
        const du1 = 0.46 + rand() * 0.24;
        const dv1 = 0.28 + rand() * 0.06;
        const du2 = 0.46 + rand() * 0.24;
        const dv2 = 0.28 + rand() * 0.06;
        plots.push({ bu: u + 0.13 + rand() * (0.74 - du1), bv: v + 0.12, du: du1, dv: dv1 });
        plots.push({ bu: u + 0.13 + rand() * (0.74 - du2), bv: v + 0.54, du: du2, dv: dv2 });
      }

      for (const p of plots) {
        const isTallTower = !isPlaza && distFromCenter > 2.2 && distFromCenter < 5.2 && rand() > 0.58;
        const h = isPlaza
          ? 12 + rand() * 10
          : isTallTower
            ? 48 + rand() * 36
            : 18 + rand() * 28;

        const anchor = iso(p.bu + p.du * 0.5, p.bv + p.dv * 0.5, 0);
        if (anchor.x < -120 || anchor.x > WORLD_W + 120 || anchor.y < -80 || anchor.y > WORLD_H + 140) {
          continue;
        }

        rawBuildings.push({ u: p.bu, v: p.bv, du: p.du, dv: p.dv, h, dist: distFromCenter });
      }

      // Sprinkle sidewalk trees on corners of select blocks
      if (blockFade > 0.35 && rand() < 0.55) {
        const corner = rand() > 0.5 ? iso(u + 0.08, v + 0.92, 0) : iso(u + 0.92, v + 0.08, 0);
        if (corner.x > -40 && corner.x < WORLD_W + 40 && corner.y > -40 && corner.y < WORLD_H + 40) {
          streetTrees.push({ x: corner.x, y: corner.y, scale: 0.78 + rand() * 0.4, edgeFade: blockFade });
        }
      }
    }
  }
  rawBuildings.sort((a, b) => a.u + a.v - (b.u + b.v));

  // Subtle street lamps near major arterial intersections
  const streetLamps: StreetLamp[] = [];
  const majors = [1, 4, 7];
  for (const mu of majors) {
    for (const mv of majors) {
      const dist = Math.hypot(mu - 4, mv - 4);
      const fade = 1 - smoothstep(4.6, 6.6, dist);
      const pt = iso(mu + 0.11, mv + 0.11, 0);
      if (pt.x > 0 && pt.x < WORLD_W && pt.y > 0 && pt.y < WORLD_H) {
        streetLamps.push({ x: pt.x, y: pt.y, edgeFade: fade });
      }
    }
  }

  let windowCounter = 0;

  /**
   * Populate a face's isometric grid with grouped short runs along each row (~35% lit overall).
   * Some floors stay mostly dark while others have short lit runs of 2-4 consecutive windows.
   */
  const populateFaceRowRuns = (
    cols: number,
    floors: number,
    faceMult: number,
    edgeFade: number,
    partIdx: number,
    makeQuads: (
      col: number,
      floor: number
    ) => { pts: [Pt, Pt, Pt, Pt]; glowPts: [Pt, Pt, Pt, Pt] },
    out: WindowQuad[]
  ) => {
    for (let f = 0; f < floors; f++) {
      // Floor-level activity: ~42% dark floors, ~40% partial short runs, ~18% mostly lit floors -> ~35% overall
      const floorRoll = rand();
      const rowColor = rand() < WINDOW_AMBER_RATIO ? WINDOW_AMBER : WINDOW_COOL_WHITE;
      const litCols = new Uint8Array(cols);

      if (floorRoll >= 0.42) {
        if (floorRoll > 0.82) {
          // Mostly lit floor with occasional dark gap
          for (let c = 0; c < cols; c++) {
            if (rand() < 0.78) litCols[c] = 1;
          }
        } else {
          // 1 or 2 short contiguous runs (2-4 windows) along the row
          const runCount = cols >= 5 && rand() < 0.45 ? 2 : 1;
          for (let r = 0; r < runCount; r++) {
            const runLen = Math.min(cols, 2 + Math.floor(rand() * 3));
            const startCol = Math.floor(rand() * Math.max(1, cols - runLen + 1));
            for (let c = startCol; c < startCol + runLen; c++) {
              litCols[c] = 1;
            }
          }
        }
      }

      for (let c = 0; c < cols; c++) {
        const { pts, glowPts } = makeQuads(c, f);
        windowCounter++;

        if (!litCols[c]) {
          // Dark unlit recessed window pane so every building shows a complete architectural grid
          out.push({
            pts,
            glowPts,
            color: "#04070D",
            opacity: 0.78 * edgeFade,
            partIdx,
            lit: false,
            mobileKeep: windowCounter % 2 === 0,
          });
          continue;
        }

        const isBright = rand() < WINDOW_BRIGHT_CHANCE;
        const baseOp = isBright
          ? WINDOW_BRIGHT_OPACITY_MIN + rand() * (WINDOW_BRIGHT_OPACITY_MAX - WINDOW_BRIGHT_OPACITY_MIN)
          : WINDOW_LOW_OPACITY_MIN + rand() * (WINDOW_LOW_OPACITY_MAX - WINDOW_LOW_OPACITY_MIN);
        const color = rand() < 0.82 ? rowColor : rand() < WINDOW_AMBER_RATIO ? WINDOW_AMBER : WINDOW_COOL_WHITE;
        const isFading = rand() < WINDOW_FADE_SUBSET && edgeFade > 0.45;

        out.push({
          pts,
          glowPts,
          color,
          opacity: baseOp * faceMult * edgeFade,
          partIdx,
          lit: true,
          mobileKeep: windowCounter % 2 === 0,
          fadePeriodSec: isFading
            ? WINDOW_FADE_MIN_SEC + rand() * (WINDOW_FADE_MAX_SEC - WINDOW_FADE_MIN_SEC)
            : undefined,
          fadePhase: isFading ? rand() * Math.PI * 2 : undefined,
        });
      }
    }
  };

  const scatterWindows = (
    u: number,
    v: number,
    du: number,
    dv: number,
    z0: number,
    z1: number,
    edgeFade: number,
    partIdx: number,
    out: WindowQuad[]
  ) => {
    const span = z1 - z0;
    const floors = Math.floor((span - 4) / 5.4);
    if (floors <= 0 || edgeFade <= 0.2) return;
    const winH = 1.65;

    // SW (left) face — shaded side (FACE_LEFT_BRIGHTNESS)
    const colsL = Math.max(2, Math.floor(du * 13));
    const vWall = v + dv;
    populateFaceRowRuns(
      colsL,
      floors,
      FACE_LEFT_BRIGHTNESS,
      edgeFade,
      partIdx,
      (c, f) => {
        const z = z0 + 3.5 + f * 5.4;
        const u0 = u + ((c + 0.28) / colsL) * du;
        const u1 = u + ((c + 0.72) / colsL) * du;
        const gPad = (WINDOW_GLOW_PAD_CELL / colsL) * du;
        return {
          pts: [iso(u0, vWall, z), iso(u1, vWall, z), iso(u1, vWall, z + winH), iso(u0, vWall, z + winH)],
          glowPts: [
            iso(u0 - gPad, vWall, z - WINDOW_GLOW_PAD_Z),
            iso(u1 + gPad, vWall, z - WINDOW_GLOW_PAD_Z),
            iso(u1 + gPad, vWall, z + winH + WINDOW_GLOW_PAD_Z),
            iso(u0 - gPad, vWall, z + winH + WINDOW_GLOW_PAD_Z),
          ],
        };
      },
      out
    );

    // SE (right) face — brighter side (FACE_RIGHT_BRIGHTNESS)
    const colsR = Math.max(2, Math.floor(dv * 13));
    const uWall = u + du;
    populateFaceRowRuns(
      colsR,
      floors,
      FACE_RIGHT_BRIGHTNESS,
      edgeFade,
      partIdx,
      (c, f) => {
        const z = z0 + 3.5 + f * 5.4;
        const v0 = v + ((c + 0.28) / colsR) * dv;
        const v1 = v + ((c + 0.72) / colsR) * dv;
        const gPad = (WINDOW_GLOW_PAD_CELL / colsR) * dv;
        return {
          pts: [iso(uWall, v0, z), iso(uWall, v1, z), iso(uWall, v1, z + winH), iso(uWall, v0, z + winH)],
          glowPts: [
            iso(uWall, v0 - gPad, z - WINDOW_GLOW_PAD_Z),
            iso(uWall, v1 + gPad, z - WINDOW_GLOW_PAD_Z),
            iso(uWall, v1 + gPad, z + winH + WINDOW_GLOW_PAD_Z),
            iso(uWall, v0 - gPad, z + winH + WINDOW_GLOW_PAD_Z),
          ],
        };
      },
      out
    );
  };

  const buildings: BuildingData[] = rawBuildings.map((b) => {
    const shapeRoll = rand();
    const edgeFade = 1 - smoothstep(4.6, 6.6, b.dist);
    const riseDelaySec = clamp01(b.dist / 5.5) * 0.46 + rand() * 0.14;
    const baseAnchor = iso(b.u + b.du * 0.5, b.v + b.dv * 0.5, 0);

    const parts: PrismGeom[] = [];
    const windows: WindowQuad[] = [];
    const roofRails: [Pt, Pt, Pt, Pt][] = [];
    const hvacUnits: PrismGeom[] = [];
    const antennas: AntennaDetail[] = [];
    let topCenter = iso(b.u + b.du * 0.5, b.v + b.dv * 0.5, b.h);

    const addRoofRail = (ru: number, rv: number, rdu: number, rdv: number, rz: number) => {
      const m = 0.08;
      roofRails.push([
        iso(ru + rdu * m, rv + rdv * m, rz + 1.2),
        iso(ru + rdu * (1 - m), rv + rdv * m, rz + 1.2),
        iso(ru + rdu * (1 - m), rv + rdv * (1 - m), rz + 1.2),
        iso(ru + rdu * m, rv + rdv * (1 - m), rz + 1.2),
      ]);
    };

    const addRoofProps = (ru: number, rv: number, rdu: number, rdv: number, rz: number) => {
      addRoofRail(ru, rv, rdu, rdv, rz);
      if (rdu > 0.24 && rdv > 0.24 && rand() < 0.65) {
        // Compact rooftop HVAC / mechanical box
        const hu = rdu * (0.22 + rand() * 0.14);
        const hv = rdv * (0.20 + rand() * 0.14);
        const ou = ru + rdu * (0.18 + rand() * 0.35);
        const ov = rv + rdv * (0.18 + rand() * 0.35);
        hvacUnits.push(makeBox(ou, ov, hu, hv, rz, rz + 3.2 + rand() * 2.5));
      }
      if (rz > 28 && rand() < 0.48) {
        // Rooftop antenna mast (with optional cross-arm on tall towers)
        const au = ru + rdu * (0.25 + rand() * 0.5);
        const av = rv + rdv * (0.25 + rand() * 0.5);
        const mastH = rz > 50 ? 12 + rand() * 10 : 7 + rand() * 6;
        const basePt = iso(au, av, rz);
        const tipPt = iso(au, av, rz + mastH);
        antennas.push({
          base: basePt,
          tip: tipPt,
          crossY: mastH > 12 ? tipPt.y + 4.5 : undefined,
        });
      }
    };

    if (b.h > 44 && shapeRoll > 0.78) {
      const podH = b.h * 0.28;
      parts.push(makeBox(b.u, b.v, b.du, b.dv, 0, podH));
      scatterWindows(b.u, b.v, b.du, b.dv, 0, podH, edgeFade, 0, windows);
      addRoofRail(b.u, b.v, b.du, b.dv, podH);

      const twU = b.du * 0.40;
      const twV = b.dv * 0.42;
      const hA = b.h;
      const hB = b.h * (0.76 + rand() * 0.18);
      parts.push(makeBox(b.u + b.du * 0.05, b.v + b.dv * 0.06, twU, twV, podH, hA));
      scatterWindows(b.u + b.du * 0.05, b.v + b.dv * 0.06, twU, twV, podH, hA, edgeFade, 1, windows);
      addRoofProps(b.u + b.du * 0.05, b.v + b.dv * 0.06, twU, twV, hA);
      parts.push(makeBox(b.u + b.du * 0.54, b.v + b.dv * 0.50, twU, twV, podH, hB));
      scatterWindows(b.u + b.du * 0.54, b.v + b.dv * 0.50, twU, twV, podH, hB, edgeFade, 2, windows);
      addRoofProps(b.u + b.du * 0.54, b.v + b.dv * 0.50, twU, twV, hB);
      topCenter = iso(b.u + b.du * 0.25, b.v + b.dv * 0.27, hA);
    } else if (b.h > 32 && shapeRoll > 0.54) {
      const midH = b.h * 0.52;
      parts.push(makeBox(b.u, b.v, b.du, b.dv, 0, midH));
      scatterWindows(b.u, b.v, b.du, b.dv, 0, midH, edgeFade, 0, windows);
      addRoofRail(b.u, b.v, b.du, b.dv, midH);

      const u2 = b.u + b.du * 0.06;
      const v2 = b.v + b.dv * 0.06;
      const du2 = b.du * 0.58;
      const dv2 = b.dv * 0.62;
      parts.push(makeBox(u2, v2, du2, dv2, midH, b.h));
      scatterWindows(u2, v2, du2, dv2, midH, b.h, edgeFade, 1, windows);
      addRoofProps(u2, v2, du2, dv2, b.h);
      topCenter = iso(u2 + du2 * 0.5, v2 + dv2 * 0.5, b.h);
    } else if (b.h > 26 && shapeRoll > 0.34) {
      const midH = b.h * 0.6;
      parts.push(makeBox(b.u, b.v, b.du, b.dv, 0, midH));
      scatterWindows(b.u, b.v, b.du, b.dv, 0, midH, edgeFade, 0, windows);
      addRoofRail(b.u, b.v, b.du, b.dv, midH);

      const shrink = 0.6;
      const u2 = b.u + b.du * (1 - shrink) * 0.5;
      const v2 = b.v + b.dv * (1 - shrink) * 0.5;
      parts.push(makeBox(u2, v2, b.du * shrink, b.dv * shrink, midH, b.h));
      scatterWindows(u2, v2, b.du * shrink, b.dv * shrink, midH, b.h, edgeFade, 1, windows);
      addRoofProps(u2, v2, b.du * shrink, b.dv * shrink, b.h);
    } else if (b.du > 0.36 && b.dv > 0.36 && shapeRoll > 0.14) {
      // Strictly non-overlapping L-shaped dual cuboid
      const hBack = b.h;
      const hWing = b.h * (0.55 + rand() * 0.25);
      parts.push(makeBox(b.u, b.v, b.du * 0.50, b.dv, 0, hBack));
      scatterWindows(b.u, b.v, b.du * 0.50, b.dv, 0, hBack, edgeFade, 0, windows);
      addRoofProps(b.u, b.v, b.du * 0.50, b.dv, hBack);
      parts.push(makeBox(b.u + b.du * 0.50, b.v + b.dv * 0.38, b.du * 0.50, b.dv * 0.62, 0, hWing));
      scatterWindows(b.u + b.du * 0.50, b.v + b.dv * 0.38, b.du * 0.50, b.dv * 0.62, 0, hWing, edgeFade, 1, windows);
      addRoofRail(b.u + b.du * 0.50, b.v + b.dv * 0.38, b.du * 0.50, b.dv * 0.62, hWing);
      topCenter = iso(b.u + b.du * 0.25, b.v + b.dv * 0.5, hBack);
    } else {
      parts.push(makeBox(b.u, b.v, b.du, b.dv, 0, b.h));
      scatterWindows(b.u, b.v, b.du, b.dv, 0, b.h, edgeFade, 0, windows);
      addRoofProps(b.u, b.v, b.du, b.dv, b.h);
    }

    return {
      parts,
      windows,
      roofRails,
      hvacUnits,
      antennas,
      height: b.h,
      topCenter,
      riseDelaySec,
      baseY: baseAnchor.y,
      edgeFade,
    };
  });

  // Select ONLY the 6 tallest visible buildings for slow-blinking red rooftop beacons (zero blue dots)
  const beacons: RooftopBeacon[] = buildings
    .filter((b) => b.edgeFade > 0.48)
    .sort((a, b) => b.height - a.height)
    .slice(0, BEACON_COUNT)
    .map((b, idx) => ({
      x: b.topCenter.x,
      y: b.topCenter.y,
      phase: (idx / BEACON_COUNT) * Math.PI * 2,
      edgeFade: b.edgeFade,
    }));

  const roadLines: { a: Pt; b: Pt; major: boolean }[] = [];
  for (let u = -2; u <= 10; u++) {
    roadLines.push({ a: iso(u, -3, 0), b: iso(u, 11, 0), major: u === 1 || u === 4 || u === 7 });
  }
  for (let v = -2; v <= 10; v++) {
    roadLines.push({ a: iso(-3, v, 0), b: iso(11, v, 0), major: v === 1 || v === 4 || v === 7 });
  }

  const parks = Array.from(PARK_BLOCKS).map((key) => {
    const [u, v] = key.split(",").map(Number);
    const pad = 0.12;
    return {
      pts: [
        iso(u + pad, v + pad, 0),
        iso(u + 1 - pad, v + pad, 0),
        iso(u + 1 - pad, v + 1 - pad, 0),
        iso(u + pad, v + 1 - pad, 0),
      ] as [Pt, Pt, Pt, Pt],
      trees: [
        iso(u + 0.34, v + 0.38, 0),
        iso(u + 0.64, v + 0.45, 0),
        iso(u + 0.46, v + 0.68, 0),
      ],
    };
  });

  // Filter fading windows (~2% subset) once at module load so none bleed through foreground buildings
  const visibleFadingWindows: WindowQuad[] = [];
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    for (let wi = 0; wi < b.windows.length; wi++) {
      const w = b.windows[wi];
      if (w.fadePeriodSec === undefined) continue;
      const cx = (w.pts[0].x + w.pts[2].x) * 0.5;
      const cy = (w.pts[0].y + w.pts[2].y) * 0.5;
      const center = { x: cx, y: cy };
      let occluded = false;
      for (let pi = w.partIdx + 1; pi < b.parts.length; pi++) {
        const part = b.parts[pi];
        if (pointInQuad(center, part.top) || pointInQuad(center, part.left) || pointInQuad(center, part.right)) {
          occluded = true;
          break;
        }
      }
      if (!occluded) {
        for (let j = i + 1; j < buildings.length; j++) {
          const front = buildings[j];
          for (let pi = 0; pi < front.parts.length; pi++) {
            const part = front.parts[pi];
            if (
              pointInQuad(center, part.top) ||
              pointInQuad(center, part.left) ||
              pointInQuad(center, part.right)
            ) {
              occluded = true;
              break;
            }
          }
          if (occluded) break;
        }
      }
      if (!occluded) visibleFadingWindows.push(w);
    }
  }

  return { buildings, fadingWindows: visibleFadingWindows, beacons, roadLines, parks, streetTrees, streetLamps };
})();

interface TrafficCar {
  axis: "u" | "v";
  lane: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
  body: string;
  angleRad: number;
}

const TRAFFIC_CARS: TrafficCar[] = [
  { axis: "u", lane: 1, dir: 1,  speed: 0.42, offset: 0.12, body: "#1E293B" },
  { axis: "u", lane: 1, dir: -1, speed: 0.36, offset: 0.65, body: "#334155" },
  { axis: "u", lane: 4, dir: 1,  speed: 0.48, offset: 0.30, body: "#1E293B" },
  { axis: "u", lane: 7, dir: -1, speed: 0.40, offset: 0.48, body: "#334155" },
  { axis: "u", lane: 7, dir: 1,  speed: 0.34, offset: 0.85, body: "#1E293B" },
  { axis: "v", lane: 1, dir: 1,  speed: 0.38, offset: 0.22, body: "#334155" },
  { axis: "v", lane: 1, dir: -1, speed: 0.44, offset: 0.74, body: "#1E293B" },
  { axis: "v", lane: 4, dir: -1, speed: 0.41, offset: 0.52, body: "#334155" },
  { axis: "v", lane: 7, dir: 1,  speed: 0.46, offset: 0.15, body: "#1E293B" },
  { axis: "v", lane: 7, dir: -1, speed: 0.35, offset: 0.68, body: "#334155" },
].map((c) => {
  const deg =
    c.axis === "u"
      ? c.dir > 0
        ? 153.4
        : -26.6
      : c.dir > 0
        ? 26.6
        : -153.4;
  return { ...c, axis: c.axis as "u" | "v", dir: c.dir as 1 | -1, angleRad: (deg * Math.PI) / 180 };
});

/* ---------------- SMOOTH ISOMETRIC ROUTE SAMPLER ---------------- */
interface SampledIsoPoint {
  gx: number;
  gy: number;
  ax: number;
  ay: number;
  z: number;
  angleRad: number;
  dist: number;
}

interface SampledRoute {
  pts: SampledIsoPoint[];
  airLength: number;
  startIso: Pt;
  endIso: Pt;
  groundPath: Path2D | null;
}

function buildIsoRoute(nodes: UV[]): SampledRoute {
  const uvPts: { u: number; v: number }[] = [{ u: nodes[0][0], v: nodes[0][1] }];
  const cornerR = 0.62; // Wide, graceful cinematic banking radius at every 90° street turn

  for (let i = 1; i < nodes.length - 1; i++) {
    const [au, av] = nodes[i - 1];
    const [bu, bv] = nodes[i];
    const [cu, cv] = nodes[i + 1];

    const v1u = bu - au;
    const v1v = bv - av;
    const l1 = Math.hypot(v1u, v1v);
    const v2u = cu - bu;
    const v2v = cv - bv;
    const l2 = Math.hypot(v2u, v2v);

    const r = Math.min(cornerR, l1 * 0.42, l2 * 0.42);
    const inU = bu - (v1u / l1) * r;
    const inV = bv - (v1v / l1) * r;
    const outU = bu + (v2u / l2) * r;
    const outV = bv + (v2v / l2) * r;

    const prev = uvPts[uvPts.length - 1];
    const segSteps = Math.max(10, Math.round(Math.hypot(inU - prev.u, inV - prev.v) * 16));
    for (let s = 1; s <= segSteps; s++) {
      const f = s / segSteps;
      uvPts.push({ u: prev.u + (inU - prev.u) * f, v: prev.v + (inV - prev.v) * f });
    }
    for (let s = 1; s <= 18; s++) {
      const t = s / 18;
      const mt = 1 - t;
      uvPts.push({
        u: mt * mt * inU + 2 * mt * t * bu + t * t * outU,
        v: mt * mt * inV + 2 * mt * t * bv + t * t * outV,
      });
    }
  }

  const [lastU, lastV] = nodes[nodes.length - 1];
  const prev = uvPts[uvPts.length - 1];
  const lastSteps = Math.max(10, Math.round(Math.hypot(lastU - prev.u, lastV - prev.v) * 16));
  for (let s = 1; s <= lastSteps; s++) {
    const f = s / lastSteps;
    uvPts.push({ u: prev.u + (lastU - prev.u) * f, v: prev.v + (lastV - prev.v) * f });
  }

  const pts: SampledIsoPoint[] = [];
  let airAccum = 0;

  // Clean vertical takeoff from start pad -> razor-straight parallel cruise at FLIGHT_ALTITUDE -> vertical landing
  const startG = iso(uvPts[0].u, uvPts[0].v, 0);
  const endG = iso(uvPts[uvPts.length - 1].u, uvPts[uvPts.length - 1].v, 0);
  const vertSteps = 8;

  // 1) Vertical takeoff straight up from origin pad
  for (let s = 0; s < vertSteps; s++) {
    const z = (FLIGHT_ALTITUDE * s) / vertSteps;
    const ay = startG.y - z;
    if (pts.length > 0) airAccum += Math.abs(ay - pts[pts.length - 1].ay);
    pts.push({ gx: startG.x, gy: startG.y, ax: startG.x, ay, z, angleRad: 0, dist: airAccum });
  }

  // 2) Perfectly parallel constant-altitude cruise along the isometric street corridor
  for (let i = 0; i < uvPts.length; i++) {
    const g = iso(uvPts[i].u, uvPts[i].v, 0);
    const a = iso(uvPts[i].u, uvPts[i].v, FLIGHT_ALTITUDE);
    if (pts.length > 0) {
      airAccum += Math.hypot(a.x - pts[pts.length - 1].ax, a.y - pts[pts.length - 1].ay);
    }
    pts.push({ gx: g.x, gy: g.y, ax: a.x, ay: a.y, z: FLIGHT_ALTITUDE, angleRad: 0, dist: airAccum });
  }

  // 3) Vertical landing straight down onto destination pad
  for (let s = 1; s <= vertSteps; s++) {
    const z = FLIGHT_ALTITUDE * (1 - s / vertSteps);
    const ay = endG.y - z;
    airAccum += Math.abs(ay - pts[pts.length - 1].ay);
    pts.push({ gx: endG.x, gy: endG.y, ax: endG.x, ay, z, angleRad: 0, dist: airAccum });
  }

  // Compute smooth horizontal cruise heading (using ground vector so takeoff/landing stays upright)
  for (let i = 0; i < pts.length; i++) {
    const pA = pts[Math.max(0, i - 2)];
    const pB = pts[Math.min(pts.length - 1, i + 2)];
    const dx = pB.gx - pA.gx;
    const dy = pB.gy - pA.gy;
    pts[i].angleRad = Math.hypot(dx, dy) > 0.1 ? Math.atan2(dy, dx) : pts[Math.max(0, i - 1)].angleRad;
  }

  let groundPath: Path2D | null = null;
  if (typeof Path2D !== "undefined") {
    groundPath = new Path2D();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) groundPath.moveTo(pts[i].gx, pts[i].gy);
      else groundPath.lineTo(pts[i].gx, pts[i].gy);
    }
  }

  return {
    pts,
    airLength: Math.max(airAccum, 1),
    startIso: iso(nodes[0][0], nodes[0][1], 0),
    endIso: iso(lastU, lastV, 0),
    groundPath,
  };
}

// Pre-bake all desktop & mobile routes ONCE at module load
const PREBAKED_ROUTES: SampledRoute[] = ROUTE_WAYPOINTS.map((wps) => buildIsoRoute(wps));
const PREBAKED_MOBILE_ROUTES: SampledRoute[] = MOBILE_ROUTE_WAYPOINTS.map((wps) => buildIsoRoute(wps));

function pickNextRouteIndex(prevIdx: number, count: number, alternateHalves: boolean): number {
  if (alternateHalves && count >= 2) {
    // Strictly alternate between upper-skyline routes (first half) and lower-skyline routes (second half)
    const half = Math.floor(count / 2);
    const inUpper = prevIdx < half;
    const base = inUpper ? half : 0;
    const len = inUpper ? count - half : half;
    return base + Math.floor(Math.random() * len);
  }
  let next = Math.floor(Math.random() * count);
  if (next === prevIdx) next = (next + 1) % count;
  return next;
}

/** Zero-allocation route sampler: mutates `out` in place and returns the segment start index */
function sampleRoutePointInto(route: SampledRoute, frac: number, out: SampledIsoPoint): number {
  const target = clamp01(frac) * route.airLength;
  const pts = route.pts;
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].dist < target) lo = mid + 1;
    else hi = mid;
  }
  if (lo === 0) {
    const p0 = pts[0];
    out.gx = p0.gx; out.gy = p0.gy;
    out.ax = p0.ax; out.ay = p0.ay;
    out.z = p0.z; out.angleRad = p0.angleRad; out.dist = 0;
    return 0;
  }
  const a = pts[lo - 1];
  const b = pts[lo];
  const segLen = b.dist - a.dist;
  const k = segLen > 0.0001 ? clamp01((target - a.dist) / segLen) : 0;
  out.gx = a.gx + (b.gx - a.gx) * k;
  out.gy = a.gy + (b.gy - a.gy) * k;
  out.ax = a.ax + (b.ax - a.ax) * k;
  out.ay = a.ay + (b.ay - a.ay) * k;
  out.z = a.z + (b.z - a.z) * k;
  out.angleRad = b.angleRad;
  out.dist = target;
  return lo - 1;
}

/* ---------------- CANVAS DRAWING HELPERS ---------------- */
function drawQuad(ctx: CanvasRenderingContext2D, q: [Pt, Pt, Pt, Pt]) {
  ctx.beginPath();
  ctx.moveTo(q[0].x, q[0].y);
  ctx.lineTo(q[1].x, q[1].y);
  ctx.lineTo(q[2].x, q[2].y);
  ctx.lineTo(q[3].x, q[3].y);
  ctx.closePath();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  // Soft ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.beginPath();
  ctx.ellipse(x + 1.2 * sc, y + 0.8 * sc, 5.2 * sc, 2.6 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  // Short trunk
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1.2 * sc;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 4.2 * sc);
  ctx.stroke();
  // Layered dark-emerald isometric canopy
  ctx.fillStyle = "#0F2F2E";
  ctx.beginPath();
  ctx.ellipse(x, y - 5.2 * sc, 4.4 * sc, 3.0 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(24, 198, 162, 0.26)";
  ctx.beginPath();
  ctx.ellipse(x - 0.8 * sc, y - 6.6 * sc, 3.0 * sc, 2.0 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Fast road draw-in for the first ~0.55s of the intro before switching to the cached groundCanvas */
function drawAnimatedGround(ctx: CanvasRenderingContext2D, introTime: number) {
  ctx.fillStyle = BG_MAP;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Roads draw quickly across the isometric grid (0.0s -> 0.50s, slightly staggered)
  ctx.lineCap = "round";
  const roads = CITY_DATA.roadLines;
  for (let i = 0; i < roads.length; i++) {
    const r = roads[i];
    const stagger = (i % 13) * 0.016;
    const prog = easeOutCubic(clamp01((introTime - stagger) / 0.36));
    if (prog <= 0.005) continue;

    const ex = r.a.x + (r.b.x - r.a.x) * prog;
    const ey = r.a.y + (r.b.y - r.a.y) * prog;

    ctx.beginPath();
    ctx.moveTo(r.a.x, r.a.y);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = r.major ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.06)";
    ctx.lineWidth = r.major ? 14 : 9;
    ctx.stroke();

    ctx.strokeStyle = "#0A101B";
    ctx.lineWidth = r.major ? 11.5 : 7;
    ctx.stroke();

    if (r.major) {
      ctx.save();
      ctx.setLineDash([6, 10]);
      ctx.strokeStyle = "rgba(255,255,255,0.065)";
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Parks, trees & street lamps fade in softly as the roads finish drawing (0.28s -> 0.60s)
  const propsAlpha = smoothstep(0.28, 0.60, introTime);
  if (propsAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = propsAlpha;
    for (const pk of CITY_DATA.parks) {
      drawQuad(ctx, pk.pts);
      ctx.fillStyle = "#091819";
      ctx.fill();
      ctx.strokeStyle = "rgba(24, 198, 162, 0.16)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      for (const tr of pk.trees) {
        drawTree(ctx, tr.x, tr.y, 1.0, 0.9 * propsAlpha);
      }
    }
    for (const st of CITY_DATA.streetTrees) {
      drawTree(ctx, st.x, st.y, st.scale, st.edgeFade * 0.85 * propsAlpha);
    }
    ctx.restore();
  }
}

function drawStaticGround(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = BG_MAP;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Park blocks with subtle footpaths & isometric trees
  for (const pk of CITY_DATA.parks) {
    drawQuad(ctx, pk.pts);
    ctx.fillStyle = "#091819";
    ctx.fill();
    ctx.strokeStyle = "rgba(24, 198, 162, 0.16)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Subtle cross-walkway inside park
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo((pk.pts[0].x + pk.pts[1].x) * 0.5, (pk.pts[0].y + pk.pts[1].y) * 0.5);
    ctx.lineTo((pk.pts[2].x + pk.pts[3].x) * 0.5, (pk.pts[2].y + pk.pts[3].y) * 0.5);
    ctx.moveTo((pk.pts[1].x + pk.pts[2].x) * 0.5, (pk.pts[1].y + pk.pts[2].y) * 0.5);
    ctx.lineTo((pk.pts[3].x + pk.pts[0].x) * 0.5, (pk.pts[3].y + pk.pts[0].y) * 0.5);
    ctx.stroke();

    for (const tr of pk.trees) {
      drawTree(ctx, tr.x, tr.y, 1.0, 0.9);
    }
  }

  // Dark isometric street grid
  ctx.lineCap = "round";
  for (const r of CITY_DATA.roadLines) {
    ctx.beginPath();
    ctx.moveTo(r.a.x, r.a.y);
    ctx.lineTo(r.b.x, r.b.y);
    ctx.strokeStyle = r.major ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.06)";
    ctx.lineWidth = r.major ? 14 : 9;
    ctx.stroke();

    ctx.strokeStyle = "#0A101B";
    ctx.lineWidth = r.major ? 11.5 : 7;
    ctx.stroke();

    if (r.major) {
      ctx.save();
      ctx.setLineDash([6, 10]);
      ctx.strokeStyle = "rgba(255,255,255,0.065)";
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sidewalk trees
  for (const st of CITY_DATA.streetTrees) {
    drawTree(ctx, st.x, st.y, st.scale, st.edgeFade * 0.85);
  }

  // Subtle street lamps at major arterial corners
  for (const sl of CITY_DATA.streetLamps) {
    ctx.save();
    ctx.globalAlpha = sl.edgeFade;
    // Soft warm amber light pool on asphalt
    ctx.fillStyle = "rgba(251, 191, 36, 0.09)";
    ctx.beginPath();
    ctx.ellipse(sl.x, sl.y, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Thin lamp post
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(sl.x, sl.y);
    ctx.lineTo(sl.x, sl.y - 8);
    ctx.stroke();
    // Tiny amber bulb
    ctx.fillStyle = "#FDE68A";
    ctx.beginPath();
    ctx.arc(sl.x, sl.y - 8.2, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawWindowWithGlow(ctx: CanvasRenderingContext2D, w: WindowQuad, alphaMult = 1) {
  if (!w.lit) {
    // Dark unlit recessed window grid pane (no expensive 0.35px stroke!)
    const a = w.opacity * alphaMult;
    if (a <= 0.01) return;
    ctx.globalAlpha = a;
    ctx.fillStyle = w.color;
    drawQuad(ctx, w.pts);
    ctx.fill();
    return;
  }

  const sharpAlpha = w.opacity * alphaMult;
  if (sharpAlpha <= 0.004) return;
  ctx.fillStyle = w.color;
  // Faint soft glow: larger, much lower-opacity copy behind the sharp window
  ctx.globalAlpha = sharpAlpha * WINDOW_GLOW_OPACITY_MULT;
  drawQuad(ctx, w.glowPts);
  ctx.fill();
  // Crisp bright sharp window core
  ctx.globalAlpha = sharpAlpha;
  drawQuad(ctx, w.pts);
  ctx.fill();
}

function drawBuildings(
  ctx: CanvasRenderingContext2D,
  introTime: number | null,
  includeStaticWindows: boolean,
  isMobileViewport: boolean
) {
  ctx.lineJoin = "round";

  for (let i = 0; i < CITY_DATA.buildings.length; i++) {
    const b = CITY_DATA.buildings[i];
    let riseProgress = 1;
    if (introTime !== null) {
      const raw = (introTime - b.riseDelaySec) / 0.65;
      if (raw <= 0) continue;
      riseProgress = easeOutCubic(clamp01(raw));
    }

    ctx.save();
    ctx.globalAlpha = b.edgeFade * riseProgress;
    if (riseProgress < 1) {
      const ty = (1 - riseProgress) * 26;
      const sy = 0.14 + 0.86 * riseProgress;
      ctx.translate(0, b.baseY + ty);
      ctx.scale(1, sy);
      ctx.translate(0, -b.baseY);
    }

    for (let pi = 0; pi < b.parts.length; pi++) {
      const part = b.parts[pi];
      drawQuad(ctx, part.left);
      ctx.fillStyle = pi === 0 ? "#080D16" : "#090F1A";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 0.7;
      ctx.stroke();

      drawQuad(ctx, part.right);
      ctx.fillStyle = pi === 0 ? "#0C1322" : "#0E1627";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 0.7;
      ctx.stroke();

      drawQuad(ctx, part.top);
      ctx.fillStyle = pi === 0 ? "#121C30" : "#142036";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.11)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Draw each part's windows right after its solid faces so intra-building wings occlude cleanly during intro
      if (includeStaticWindows && introTime !== null && b.windows.length > 0 && riseProgress > 0.35) {
        const winFade = clamp01((riseProgress - 0.35) / 0.65);
        for (let wi = 0; wi < b.windows.length; wi++) {
          const w = b.windows[wi];
          if (w.partIdx !== pi) continue;
          if (isMobileViewport && !w.mobileKeep) continue;
          drawWindowWithGlow(ctx, w, winFade);
        }
      }
    }

    // Rooftop parapet rails
    ctx.globalAlpha = b.edgeFade * riseProgress;
    for (let ri = 0; ri < b.roofRails.length; ri++) {
      drawQuad(ctx, b.roofRails[ri]);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }

    // Compact rooftop HVAC / mechanical units
    for (let hi = 0; hi < b.hvacUnits.length; hi++) {
      const u = b.hvacUnits[hi];
      drawQuad(ctx, u.left);
      ctx.fillStyle = "#090F1A";
      ctx.fill();
      drawQuad(ctx, u.right);
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      drawQuad(ctx, u.top);
      ctx.fillStyle = "#1E293B";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }

    // Rooftop antennas / comm masts
    for (let ai = 0; ai < b.antennas.length; ai++) {
      const ant = b.antennas[ai];
      ctx.strokeStyle = "rgba(148, 163, 184, 0.50)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(ant.base.x, ant.base.y);
      ctx.lineTo(ant.tip.x, ant.tip.y);
      if (ant.crossY !== undefined) {
        ctx.moveTo(ant.tip.x - 3.2, ant.crossY);
        ctx.lineTo(ant.tip.x + 3.2, ant.crossY);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(226, 232, 240, 0.65)";
      ctx.beginPath();
      ctx.arc(ant.tip.x, ant.tip.y, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

/**
 * Draw all static building windows in strict back-to-front painter's order into the pre-rendered city layer,
 * erasing any earlier lights behind each foreground cuboid so back-building windows never bleed through.
 */
function drawAllStaticLights(ctx: CanvasRenderingContext2D, isMobileViewport: boolean) {
  for (let i = 0; i < CITY_DATA.buildings.length; i++) {
    const b = CITY_DATA.buildings[i];

    for (let pi = 0; pi < b.parts.length; pi++) {
      const part = b.parts[pi];

      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#000000";
      drawQuad(ctx, part.left);
      ctx.fill();
      drawQuad(ctx, part.right);
      ctx.fill();
      drawQuad(ctx, part.top);
      ctx.fill();
      ctx.restore();

      for (let wi = 0; wi < b.windows.length; wi++) {
        const w = b.windows[wi];
        if (w.partIdx !== pi) continue;
        if (isMobileViewport && !w.mobileKeep) continue;
        // On desktop, leave the ~2% slowly fading subset out of the static bake; on mobile, bake them statically
        if (!isMobileViewport && w.fadePeriodSec !== undefined) continue;
        drawWindowWithGlow(ctx, w, 1);
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** Slow-blinking red aviation beacons on the 6 tallest buildings (~2s period, frozen under reduced motion) */
function drawRooftopBeacons(ctx: CanvasRenderingContext2D, timeSec: number, isStatic: boolean) {
  const omega = (Math.PI * 2) / BEACON_PERIOD_SEC;
  for (let i = 0; i < CITY_DATA.beacons.length; i++) {
    const bc = CITY_DATA.beacons[i];
    const blink = isStatic ? 0.72 : 0.14 + 0.86 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * omega + bc.phase), 2);
    const alpha = blink * bc.edgeFade;

    // Soft red glow halo
    ctx.globalAlpha = alpha * 0.28;
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(bc.x, bc.y, 4.4, 0, Math.PI * 2);
    ctx.fill();

    // Crisp beacon core
    ctx.globalAlpha = alpha * 0.92;
    ctx.fillStyle = RED_SOFT;
    ctx.beginPath();
    ctx.arc(bc.x, bc.y, 1.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawIsoDrone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  radarPulse: number,
  isStatic: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  // Expanding cyan radar ring
  if (!isStatic) {
    ctx.beginPath();
    ctx.arc(0, 0, 14 + radarPulse * 24, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(2, 169, 217, ${(1 - radarPulse) * 0.32})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Keep 3D isometric quadcopter upright with subtle horizontal flip & gentle bank
  const flipX = Math.cos(angleRad) < 0 ? -1 : 1;
  const bankRad = Math.sin(angleRad) * 0.085;
  ctx.scale(flipX, 1);
  ctx.rotate(bankRad);

  // Radiant holographic cyan bloom aura
  const aura = ctx.createRadialGradient(0, -2, 0, 0, -2, 28);
  aura.addColorStop(0, "rgba(224, 242, 254, 0.45)");
  aura.addColorStop(0.35, "rgba(56, 189, 248, 0.25)");
  aura.addColorStop(0.7, "rgba(2, 169, 217, 0.09)");
  aura.addColorStop(1, "rgba(2, 169, 217, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(0, -2, 28, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm red medical payload glow underneath the belly
  const redGlow = ctx.createRadialGradient(0, 10, 0, 0, 10, 11);
  redGlow.addColorStop(0, "rgba(239, 68, 68, 0.72)");
  redGlow.addColorStop(0.5, "rgba(239, 68, 68, 0.22)");
  redGlow.addColorStop(1, "rgba(239, 68, 68, 0)");
  ctx.fillStyle = redGlow;
  ctx.beginPath();
  ctx.arc(0, 10, 11, 0, Math.PI * 2);
  ctx.fill();

  // Twin arched isometric landing skids
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "rgba(56, 189, 248, 0.52)";
  ctx.beginPath();
  ctx.moveTo(-6, 1);
  ctx.lineTo(-9, 10);
  ctx.lineTo(3, 15);
  ctx.lineTo(6, 7);
  ctx.stroke();

  ctx.strokeStyle = "rgba(125, 211, 252, 0.85)";
  ctx.beginPath();
  ctx.moveTo(-3, 3);
  ctx.lineTo(-6, 12);
  ctx.lineTo(8, 17);
  ctx.lineTo(11, 8);
  ctx.stroke();

  // Suspended red-glowing medical payload pod
  ctx.strokeStyle = "#7DD3FC";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(0, 8.2);
  ctx.stroke();

  ctx.fillStyle = "rgba(42, 10, 16, 0.9)";
  ctx.strokeStyle = RED_SOFT;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.roundRect(-3.8, 7.4, 7.6, 5.2, 1.2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(0, 10, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FECACA";
  ctx.beginPath();
  ctx.arc(0, 10, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // 4 Isometric arms
  ctx.strokeStyle = "#7DD3FC";
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(0, -1); ctx.lineTo(-15, -7.5);
  ctx.moveTo(0, -1); ctx.lineTo(15, -7.5);
  ctx.moveTo(0, 0);  ctx.lineTo(-13, 5.5);
  ctx.moveTo(0, 0);  ctx.lineTo(13, 5.5);
  ctx.stroke();

  // Sculpted glowing cyan-white hull
  ctx.beginPath();
  ctx.moveTo(0, -7.5);
  ctx.lineTo(10, -2.5);
  ctx.lineTo(9, 2.5);
  ctx.lineTo(0, 5.5);
  ctx.lineTo(-9, 2.5);
  ctx.lineTo(-10, -2.5);
  ctx.closePath();
  ctx.fillStyle = "rgba(2, 169, 217, 0.42)";
  ctx.fill();
  ctx.strokeStyle = "#E0F2FE";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = "rgba(224, 242, 254, 0.72)";
  ctx.beginPath();
  ctx.ellipse(0, -2.2, 6.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.beginPath();
  ctx.ellipse(0, -2.5, 3.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4 Raised motor pods + isometric rotor discs
  const motorPos = [
    [-15, -9.5],
    [15, -9.5],
    [-13, 3.5],
    [13, 3.5],
  ];
  for (let i = 0; i < motorPos.length; i++) {
    const [mx, my] = motorPos[i];
    ctx.strokeStyle = "#BAE6FD";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx, my + 2);
    ctx.lineTo(mx, my - 1.5);
    ctx.stroke();

    ctx.fillStyle = "rgba(2, 169, 217, 0.18)";
    ctx.strokeStyle = "rgba(186, 230, 253, 0.82)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(mx, my - 1.8, 9.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(mx - 8, my - 1.8);
    ctx.lineTo(mx + 8, my - 1.8);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(mx, my - 1.8, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  ripple: number,
  variant: "blue" | "red"
) {
  ctx.save();
  ctx.translate(x, y);

  const isBlue = variant === "blue";
  const rgb = isBlue ? "2, 169, 217" : "239, 68, 68";
  const softRgb = isBlue ? "56, 189, 248" : "248, 113, 113";
  const solid = isBlue ? CYAN : RED;

  // Soft marker glow
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
  glow.addColorStop(0, `rgba(${rgb}, 0.45)`);
  glow.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (ripple > 0 && ripple < 1) {
    const sc = 0.5 + ripple * 2.7;
    ctx.strokeStyle = `rgba(${rgb}, ${(1 - ripple) * 0.88})`;
    ctx.lineWidth = 1.7 / sc;
    ctx.save();
    ctx.scale(sc, sc);
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = BG_MAP;
  ctx.strokeStyle = active ? `rgba(${rgb}, 0.96)` : `rgba(${softRgb}, 0.65)`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = active ? solid : `rgba(${rgb}, 0.78)`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Floating holographic healthcare '+' beacon projecting up from the destination marker */
function drawHealthcareHoloCross(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  arrived: boolean,
  isStatic: boolean
) {
  const bobY = isStatic ? 0 : Math.sin(timeSec * 2.4) * 2.2;
  const hoverY = y - 24 + bobY;
  const pulse = isStatic ? 1 : 0.84 + 0.16 * Math.sin(timeSec * 3.2);
  const intensity = (arrived ? 1 : 0.76) * pulse;

  ctx.save();

  // Soft upward holographic projection cone from pad to floating cross
  const cone = ctx.createLinearGradient(x, y, x, hoverY - 6);
  cone.addColorStop(0, `rgba(239, 68, 68, ${(0.24 * intensity).toFixed(3)})`);
  cone.addColorStop(0.65, `rgba(248, 113, 113, ${(0.09 * intensity).toFixed(3)})`);
  cone.addColorStop(1, "rgba(239, 68, 68, 0)");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + 6, y);
  ctx.lineTo(x + 12, hoverY - 4);
  ctx.lineTo(x - 12, hoverY - 4);
  ctx.closePath();
  ctx.fill();

  // Soft red holographic bloom behind the '+'
  const aura = ctx.createRadialGradient(x, hoverY, 0, x, hoverY, 15);
  aura.addColorStop(0, `rgba(254, 202, 202, ${(0.45 * intensity).toFixed(3)})`);
  aura.addColorStop(0.45, `rgba(239, 68, 68, ${(0.28 * intensity).toFixed(3)})`);
  aura.addColorStop(1, "rgba(239, 68, 68, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, hoverY, 15, 0, Math.PI * 2);
  ctx.fill();

  // Floating holographic medical '+' shape (arms: 6.5px half-span, 2.4px half-thickness)
  const s = 6.5;
  const w = 2.3;
  ctx.beginPath();
  ctx.moveTo(x - w, hoverY - s);
  ctx.lineTo(x + w, hoverY - s);
  ctx.lineTo(x + w, hoverY - w);
  ctx.lineTo(x + s, hoverY - w);
  ctx.lineTo(x + s, hoverY + w);
  ctx.lineTo(x + w, hoverY + w);
  ctx.lineTo(x + w, hoverY + s);
  ctx.lineTo(x - w, hoverY + s);
  ctx.lineTo(x - w, hoverY + w);
  ctx.lineTo(x - s, hoverY + w);
  ctx.lineTo(x - s, hoverY - w);
  ctx.lineTo(x - w, hoverY - w);
  ctx.closePath();

  ctx.fillStyle = `rgba(239, 68, 68, ${(0.34 * intensity).toFixed(3)})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(254, 202, 202, ${(0.92 * intensity).toFixed(3)})`;
  ctx.lineWidth = 1.05;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Faint holographic scanline accents across the cross
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.32 * intensity).toFixed(3)})`;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x - s + 1, hoverY - 1.5);
  ctx.lineTo(x + s - 1, hoverY - 1.5);
  ctx.moveTo(x - s + 1, hoverY + 1.5);
  ctx.lineTo(x + s - 1, hoverY + 1.5);
  ctx.stroke();

  ctx.restore();
}

let hasPlayedCityIntro = false;

const HeroTechMapSvg = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skipIntro = useRef(hasPlayedCityIntro).current;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mq.matches;

    // Offscreen pre-baked caches (ground baked once for instant 60fps intro; full city+bloom baked once after intro)
    const groundCanvas = document.createElement("canvas");
    const staticCanvas = document.createElement("canvas");
    let groundBaked = false;
    let staticBaked = false;

    let dpr = 1;
    let cssW = 1440;
    let cssH = 860;
    let isMobileViewport = window.innerWidth < 768;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    const bakeGround = () => {
      // Bake at exact physical screen pixels (1:1 blit -> zero bilinear upscaling blur!)
      groundCanvas.width = canvas.width;
      groundCanvas.height = canvas.height;
      const gctx = groundCanvas.getContext("2d", { alpha: false });
      if (!gctx) return;
      gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gctx.fillStyle = BG_MAP;
      gctx.fillRect(0, 0, cssW, cssH);
      gctx.translate(offsetX, offsetY);
      gctx.scale(scale, scale);
      drawStaticGround(gctx);
      groundBaked = true;
    };

    const bakeStaticCity = () => {
      if (!groundBaked) bakeGround();
      staticCanvas.width = canvas.width;
      staticCanvas.height = canvas.height;
      const sctx = staticCanvas.getContext("2d", { alpha: false });
      if (!sctx) return;
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.drawImage(groundCanvas, 0, 0);

      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.translate(offsetX, offsetY);
      sctx.scale(scale, scale);
      drawBuildings(sctx, null, false, isMobileViewport);

      // Bake all static windows at exact 1:1 physical screen pixels so every pane is razor sharp!
      const lightsCanvas = document.createElement("canvas");
      lightsCanvas.width = canvas.width;
      lightsCanvas.height = canvas.height;
      const lctx = lightsCanvas.getContext("2d");
      if (lctx) {
        lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        lctx.translate(offsetX, offsetY);
        lctx.scale(scale, scale);
        drawAllStaticLights(lctx, isMobileViewport);

        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.drawImage(lightsCanvas, 0, 0);
      }

      staticBaked = true;
    };

    // Pre-bake sprites ONCE onto tiny offscreen canvases (1 drawImage per frame, zero per-frame gradients!)
    const DRONE_SPRITE_W = 84;
    const DRONE_SPRITE_H = 76;
    const MARKER_W = 60;
    const MARKER_H = 34;
    const CLOUD_W = 240;
    const CLOUD_H = 110;

    const droneSprite = document.createElement("canvas");
    const blueMarkerSprite = document.createElement("canvas");
    const redMarkerSprite = document.createElement("canvas");
    const cloudSprite = document.createElement("canvas");
    let spritesBaked = false;

    const bakeSprites = () => {
      // Drone sprite
      droneSprite.width = Math.round(DRONE_SPRITE_W * dpr);
      droneSprite.height = Math.round(DRONE_SPRITE_H * dpr);
      const dctx = droneSprite.getContext("2d");
      if (dctx) {
        dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawIsoDrone(dctx, DRONE_SPRITE_W * 0.5, DRONE_SPRITE_H * 0.5, 0, 0, true);
      }

      // Blue origin marker sprite
      blueMarkerSprite.width = Math.round(MARKER_W * dpr);
      blueMarkerSprite.height = Math.round(MARKER_H * dpr);
      const bctx = blueMarkerSprite.getContext("2d");
      if (bctx) {
        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawMarker(bctx, MARKER_W * 0.5, MARKER_H * 0.5, true, 0, "blue");
      }

      // Red destination marker sprite
      redMarkerSprite.width = Math.round(MARKER_W * dpr);
      redMarkerSprite.height = Math.round(MARKER_H * dpr);
      const rctx = redMarkerSprite.getContext("2d");
      if (rctx) {
        rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawMarker(rctx, MARKER_W * 0.5, MARKER_H * 0.5, true, 0, "red");
      }

      // Soft multi-lobe moonlit cloud puff sprite (replaces 2 full-viewport CSS compositor layers)
      cloudSprite.width = CLOUD_W;
      cloudSprite.height = CLOUD_H;
      const cctx = cloudSprite.getContext("2d");
      if (cctx) {
        cctx.clearRect(0, 0, CLOUD_W, CLOUD_H);
        const lobes = [
          { x: 115, y: 56, rx: 95, ry: 40, a: 0.16 },
          { x: 158, y: 48, rx: 68, ry: 30, a: 0.12 },
          { x: 74,  y: 62, rx: 62, ry: 28, a: 0.11 },
        ];
        for (const l of lobes) {
          cctx.save();
          cctx.translate(l.x, l.y);
          cctx.scale(1, l.ry / l.rx);
          const g = cctx.createRadialGradient(0, 0, 0, 0, 0, l.rx);
          g.addColorStop(0, `rgba(186, 214, 240, ${l.a})`);
          g.addColorStop(0.5, `rgba(148, 184, 214, ${(l.a * 0.35).toFixed(3)})`);
          g.addColorStop(1, "rgba(5, 8, 14, 0)");
          cctx.fillStyle = g;
          cctx.beginPath();
          cctx.arc(0, 0, l.rx, 0, Math.PI * 2);
          cctx.fill();
          cctx.restore();
        }
      }

      spritesBaked = true;
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      cssW = Math.max(1, rect.width);
      cssH = Math.max(1, rect.height);
      isMobileViewport = window.innerWidth < 768;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = Math.max(cssW / WORLD_W, cssH / WORLD_H);
      offsetX = (cssW - WORLD_W * scale) * 0.5;
      offsetY = (cssH - WORLD_H * scale) * 0.5;
      groundBaked = false;
      staticBaked = false;
      spritesBaked = false;
      // Bake upfront so there is ZERO 1-frame hitch at t = INTRO_DONE_TIME
      bakeStaticCity();
      bakeSprites();
    };

    resize();

    const getActivePool = () => (isMobileViewport ? PREBAKED_MOBILE_ROUTES : PREBAKED_ROUTES);
    let routeIdx = Math.floor(Math.random() * getActivePool().length);
    let route = getActivePool()[routeIdx];

    // Pre-allocated scratch points for zero-GC per-frame route sampling
    const headPt: SampledIsoPoint = { gx: 0, gy: 0, ax: 0, ay: 0, z: 0, angleRad: 0, dist: 0 };
    const tailPt: SampledIsoPoint = { gx: 0, gy: 0, ax: 0, ay: 0, z: 0, angleRad: 0, dist: 0 };

    const cloudBanks = [
      { y: 120, w: 520, h: 210, speed: 34, offset: 0.08, alpha: 0.95 },
      { y: 210, w: 420, h: 170, speed: 24, offset: 0.52, alpha: 0.80 },
      { y: 560, w: 560, h: 220, speed: 28, offset: 0.30, alpha: 0.90 },
      { y: 660, w: 460, h: 185, speed: 21, offset: 0.76, alpha: 0.82 },
    ];

    let inView = true;
    let tabVisible = !document.hidden;
    let totalTime = skipIntro ? INTRO_DONE_TIME : 0;
    let lastCycle = 0;
    let lastNow = performance.now();
    let rafId = 0;

    // Mark intro played so navigating away and returning skips the build-in animation
    hasPlayedCityIntro = true;

    const render = (timeSec: number, isStatic: boolean) => {
      if (!staticBaked) bakeStaticCity();
      if (!spritesBaked) bakeSprites();

      // 1) City layer: fast rising cuboids during intro (no 1,000 per-window fills!),
      //    cross-fading smoothly into the already-baked 1:1 staticCanvas (zero hitch at 1.25s!)
      if (!isStatic && timeSec < INTRO_DONE_TIME) {
        if (timeSec < 0.62) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = BG_MAP;
          ctx.fillRect(0, 0, cssW, cssH);
          ctx.save();
          ctx.translate(offsetX, offsetY);
          ctx.scale(scale, scale);
          drawAnimatedGround(ctx, timeSec);
        } else {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(groundCanvas, 0, 0);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.save();
          ctx.translate(offsetX, offsetY);
          ctx.scale(scale, scale);
        }
        drawBuildings(ctx, timeSec, false, isMobileViewport);

        // Smoothly cross-fade in the pre-baked lit skyline over 0.90s -> 1.25s
        const cityFade = smoothstep(0.90, INTRO_DONE_TIME, timeSec);
        if (cityFade > 0.01) {
          ctx.restore();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = cityFade;
          ctx.drawImage(staticCanvas, 0, 0);
          ctx.globalAlpha = 1;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.save();
          ctx.translate(offsetX, offsetY);
          ctx.scale(scale, scale);
        }
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(staticCanvas, 0, 0);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        // 2) ~2% slowly fading windows (2-4s smooth fade, desktop only, frozen under reduced motion)
        if (!isMobileViewport) {
          const faders = CITY_DATA.fadingWindows;
          for (let i = 0; i < faders.length; i++) {
            const w = faders[i];
            const period = w.fadePeriodSec ?? 3.0;
            const mult = isStatic
              ? 1
              : 0.5 + 0.5 * Math.cos((timeSec * Math.PI) / period + (w.fadePhase ?? 0));
            drawWindowWithGlow(ctx, w, mult);
          }
          ctx.globalAlpha = 1;
        }

        // 2b) Slow-blinking red rooftop beacons on the 6 tallest buildings (~2s period)
        drawRooftopBeacons(ctx, timeSec, isStatic);
      }

      // 3) Tiny isometric cars gliding smoothly along avenues
      if (!isStatic) {
        for (let i = 0; i < TRAFFIC_CARS.length; i++) {
          const car = TRAFFIC_CARS[i];
          const raw = (timeSec * car.speed + car.offset * 10) % 10;
          const pos = car.dir > 0 ? -0.5 + raw : 9.5 - raw;
          const laneOff = car.dir > 0 ? 0.032 : -0.032;
          const ptCar =
            car.axis === "u"
              ? iso(car.lane + laneOff, pos, 0)
              : iso(pos, car.lane + laneOff, 0);

          ctx.save();
          ctx.translate(ptCar.x, ptCar.y);
          ctx.rotate(car.angleRad);
          ctx.fillStyle = "rgba(0,0,0,0.55)";
          ctx.fillRect(-4.5, -2.2, 9, 4.4);
          ctx.fillStyle = car.body;
          ctx.fillRect(-4, -1.9, 8, 3.8);
          ctx.fillStyle = "#1E293B";
          ctx.fillRect(-1.8, -1.3, 3.4, 2.6);
          ctx.fillStyle = "#FEF3C7";
          ctx.fillRect(3.3, -1.5, 1.1, 1.0);
          ctx.fillRect(3.3, 0.5, 1.1, 1.0);
          ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
          ctx.fillRect(-4.2, -1.4, 0.9, 0.9);
          ctx.fillRect(-4.2, 0.5, 0.9, 0.9);
          ctx.restore();
        }
      }

      // 4) Randomly selected cyan drone flight corridor + pre-baked markers + isometric drone
      const droneElapsed = timeSec - INTRO_DONE_TIME;
      const t = isStatic ? 8.0 : droneElapsed % CYCLE_DURATION;
      const routeOpacity = isStatic
        ? 1
        : droneElapsed < 0
          ? 0
          : t < T_FADE_IN
            ? smoothstep(0, T_FADE_IN, t)
            : t > T_HOLD_END
              ? 1 - smoothstep(T_HOLD_END, T_FADE_OUT, t)
              : 1;

      if (routeOpacity > 0.005) {
        const flightProgress = isStatic
          ? 1
          : easeInOutSine(clamp01((t - T_FLIGHT_START) / (T_FLIGHT_END - T_FLIGHT_START)));
        const index = sampleRoutePointInto(route, flightProgress, headPt);

        ctx.save();
        ctx.globalAlpha = routeOpacity;

        // Pre-baked Path2D dashed ground shadow path (1 stroke call!)
        if (route.groundPath) {
          ctx.save();
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = "rgba(2, 169, 217, 0.24)";
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke(route.groundPath);
          ctx.restore();
        }

        // Seamless disappearing gradient trail behind the drone
        const trailLenFrac = 0.28;
        const headDist = isStatic ? route.airLength : clamp01(flightProgress) * route.airLength;
        const catchup = isStatic ? 0 : smoothstep(T_FLIGHT_END, T_FLIGHT_END + 1.0, t);
        const tailDist = isStatic
          ? Math.max(0, route.airLength * (1 - trailLenFrac))
          : Math.max(0, headDist - route.airLength * trailLenFrac * (1 - catchup));

        if (headDist - tailDist > 2) {
          const tailIdx = sampleRoutePointInto(route, tailDist / route.airLength, tailPt);
          if (index > tailIdx) {
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(tailPt.ax, tailPt.ay);
            for (let i = tailIdx + 1; i <= index; i++) {
              ctx.lineTo(route.pts[i].ax, route.pts[i].ay);
            }
            ctx.lineTo(headPt.ax, headPt.ay);

            const glowGrad = ctx.createLinearGradient(tailPt.ax, tailPt.ay, headPt.ax, headPt.ay);
            glowGrad.addColorStop(0, "rgba(2, 169, 217, 0)");
            glowGrad.addColorStop(0.45, "rgba(2, 169, 217, 0.08)");
            glowGrad.addColorStop(1, "rgba(2, 169, 217, 0.24)");
            ctx.strokeStyle = glowGrad;
            ctx.lineWidth = 6;
            ctx.stroke();

            const coreGrad = ctx.createLinearGradient(tailPt.ax, tailPt.ay, headPt.ax, headPt.ay);
            coreGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
            coreGrad.addColorStop(0.4, "rgba(56, 189, 248, 0.28)");
            coreGrad.addColorStop(1, "rgba(56, 189, 248, 0.92)");
            ctx.strokeStyle = coreGrad;
            ctx.lineWidth = 1.9;
            ctx.stroke();
          }
        }

        // Pre-baked blue start marker & red destination marker sprites (zero per-frame radialGradients!)
        const arrived = isStatic || t >= T_FLIGHT_END;
        const rip = isStatic ? 0 : clamp01((t - T_FLIGHT_END) / 1.4);
        ctx.drawImage(
          blueMarkerSprite,
          route.startIso.x - MARKER_W * 0.5,
          route.startIso.y - MARKER_H * 0.5,
          MARKER_W,
          MARKER_H
        );
        ctx.drawImage(
          redMarkerSprite,
          route.endIso.x - MARKER_W * 0.5,
          route.endIso.y - MARKER_H * 0.5,
          MARKER_W,
          MARKER_H
        );
        if (rip > 0 && rip < 1) {
          const sc = 0.5 + rip * 2.7;
          ctx.save();
          ctx.translate(route.endIso.x, route.endIso.y);
          ctx.scale(sc, sc);
          ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - rip) * 0.88})`;
          ctx.lineWidth = 1.7 / sc;
          ctx.beginPath();
          ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        drawHealthcareHoloCross(ctx, route.endIso.x, route.endIso.y, timeSec, arrived, isStatic);

        // Drone ground shadow + altitude tether
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.strokeStyle = "rgba(2, 169, 217, 0.38)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(headPt.gx, headPt.gy, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (headPt.z > 2) {
          ctx.save();
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = "rgba(2, 169, 217, 0.4)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(headPt.gx, headPt.gy);
          ctx.lineTo(headPt.ax, headPt.ay);
          ctx.stroke();
          ctx.restore();
        }

        // Pre-baked isometric holographic quadcopter sprite (1 GPU blit!) + expanding radar ring
        ctx.save();
        ctx.translate(headPt.ax, headPt.ay);
        if (!isStatic) {
          const radarPulse = (timeSec * 0.65) % 1;
          ctx.beginPath();
          ctx.arc(0, 0, 14 + radarPulse * 24, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(2, 169, 217, ${(1 - radarPulse) * 0.32})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        const flipX = Math.cos(headPt.angleRad) < 0 ? -1 : 1;
        const bankRad = Math.sin(headPt.angleRad) * 0.085;
        ctx.scale(flipX, 1);
        ctx.rotate(bankRad);
        ctx.drawImage(
          droneSprite,
          -DRONE_SPRITE_W * 0.5,
          -DRONE_SPRITE_H * 0.5,
          DRONE_SPRITE_W,
          DRONE_SPRITE_H
        );
        ctx.restore();

        ctx.restore();
      }

      // 5) Drifting moonlit clouds drawn via 4 tiny GPU sprite blits (zero full-viewport CSS layers!)
      const spanW = WORLD_W + 700;
      for (let i = 0; i < cloudBanks.length; i++) {
        const c = cloudBanks[i];
        const cx = isStatic
          ? c.offset * WORLD_W
          : ((timeSec * c.speed + c.offset * spanW) % spanW) - 350;
        ctx.globalAlpha = c.alpha;
        ctx.drawImage(cloudSprite, cx - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    const tick = (now: number) => {
      if (inView && tabVisible && !reducedMotion) {
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        totalTime += dt;

        const droneElapsed = Math.max(0, totalTime - INTRO_DONE_TIME);
        const cycle = Math.floor(droneElapsed / CYCLE_DURATION);
        if (cycle !== lastCycle) {
          lastCycle = cycle;
          const pool = getActivePool();
          routeIdx = pickNextRouteIndex(routeIdx, pool.length, isMobileViewport);
          route = pool[routeIdx];
        }

        render(totalTime, false);
      }
      lastNow = now;
      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      tabVisible = !document.hidden;
      lastNow = performance.now();
    };

    const onReducedMotionChange = () => {
      reducedMotion = mq.matches;
      if (reducedMotion) render(8.0, true);
    };

    const ro = new ResizeObserver(() => {
      const wasMobile = isMobileViewport;
      resize();
      if (wasMobile !== isMobileViewport) {
        const pool = getActivePool();
        routeIdx = routeIdx % pool.length;
        route = pool[routeIdx];
      }
      if (reducedMotion) render(8.0, true);
    });
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        lastNow = performance.now();
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onReducedMotionChange);

    if (reducedMotion) {
      render(8.0, true);
    } else {
      render(totalTime, false);
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onReducedMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: BG_MAP }}
    >
      <style>{`
        @keyframes cityVignetteIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .city-vignette-layer { animation: none !important; opacity: 1 !important; }
        }
      `}</style>

      {/* Single ultra-fast hardware-accelerated canvas (includes city, lights, cars, drone & clouds) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full block"
      />

      {/* Subtle vignette fading in smoothly after the DRONAID logo lands */}
      <div
        aria-hidden="true"
        className="city-vignette-layer pointer-events-none absolute inset-0"
        style={{
          background: [
            "radial-gradient(ellipse 44% 36% at 50% 50%, rgba(5,8,14,0.86) 0%, rgba(5,8,14,0.52) 48%, rgba(5,8,14,0) 100%)",
            "radial-gradient(ellipse 78% 74% at 50% 50%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.34) 78%, rgba(0,0,0,0.72) 95%, rgba(0,0,0,0.88) 100%)",
            "linear-gradient(to bottom, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 16%, rgba(0,0,0,0) 86%, rgba(0,0,0,0.28) 100%)",
          ].join(", "),
          animation: skipIntro ? "none" : "cityVignetteIn 1.1s ease-out 3.3s both",
        }}
      />
    </div>
  );
};

export default HeroTechMapSvg;
