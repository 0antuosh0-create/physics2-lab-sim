import { PlacedComponent, PinId, Wire } from './types';

export const BREADBOARD_COLS = 63;
export const RAIL_COLS = 50;
export const TOP_ROWS = ['e', 'd', 'c', 'b', 'a'] as const;
export const BOT_ROWS = ['f', 'g', 'h', 'i', 'j'] as const;

export interface PinGeometry {
  id: PinId;
  x: number;
  y: number;
  label: string;
  stripKey: string;
}

export const BB_WIDTH = 1020;
export const BB_HEIGHT = 330;

const COL_START_X = 68;
const COL_STEP = 14.2;

const RAIL_START_X = 112;
const RAIL_STEP = 16;

const ROW_Y: Record<string, number> = {
  'top+': 28,
  'top-': 46,
  e: 86,
  d: 104,
  c: 122,
  b: 140,
  a: 158,
  // Center DIP Ravine: 158 .. 192
  f: 192,
  g: 210,
  h: 228,
  i: 246,
  j: 264,
  'bot+': 294,
  'bot-': 312,
};

export function getStripKey(pinId: PinId): string {
  if (!pinId.startsWith('bb:')) {
    return pinId;
  }
  const body = pinId.slice(3);
  if (body.startsWith('top+:')) return 'rail:top+';
  if (body.startsWith('top-:')) return 'rail:top-';
  if (body.startsWith('bot+:')) return 'rail:bot+';
  if (body.startsWith('bot-:')) return 'rail:bot-';

  const row = body[0];
  const col = body.slice(1);
  if (row >= 'a' && row <= 'e') {
    return `strip:top:${col}`;
  }
  if (row >= 'f' && row <= 'j') {
    return `strip:bot:${col}`;
  }
  return pinId;
}

export function generateAllBreadboardPins(): PinGeometry[] {
  const pins: PinGeometry[] = [];

  for (const rail of ['top+', 'top-', 'bot+', 'bot-'] as const) {
    for (let i = 1; i <= RAIL_COLS; i++) {
      // Group in blocks of 5 with tiny gap for realism
      const blockGap = Math.floor((i - 1) / 5) * 4;
      const x = RAIL_START_X + (i - 1) * RAIL_STEP + blockGap;
      const y = ROW_Y[rail];
      const id = `bb:${rail}:${i}`;
      pins.push({
        id,
        x,
        y,
        label: `${rail}:${i}`,
        stripKey: getStripKey(id),
      });
    }
  }

  for (let col = 1; col <= BREADBOARD_COLS; col++) {
    const x = COL_START_X + (col - 1) * COL_STEP;
    for (const row of [...TOP_ROWS, ...BOT_ROWS]) {
      const id = `bb:${row}${col}`;
      pins.push({
        id,
        x,
        y: ROW_Y[row],
        label: `${row}${col}`,
        stripKey: getStripKey(id),
      });
    }
  }

  return pins;
}

export const ALL_BREADBOARD_PINS = generateAllBreadboardPins();

const PIN_MAP = new Map<PinId, PinGeometry>(
  ALL_BREADBOARD_PINS.map((p) => [p.id, p])
);

export function getBreadboardPin(pinId: PinId): PinGeometry | undefined {
  return PIN_MAP.get(pinId);
}

export function getPinsInStrip(stripKey: string): PinGeometry[] {
  return ALL_BREADBOARD_PINS.filter((p) => p.stripKey === stripKey);
}

/**
 * Fast spatial lookup for SVG pointer coordinates (eliminates 830 individual hit-target DOM nodes)
 */
export function findNearestBreadboardPin(
  svgX: number,
  svgY: number,
  maxRadius = 8.5
): PinGeometry | null {
  let best: PinGeometry | null = null;
  let bestDistSq = maxRadius * maxRadius;
  for (let i = 0; i < ALL_BREADBOARD_PINS.length; i++) {
    const p = ALL_BREADBOARD_PINS[i];
    const dy = svgY - p.y;
    if (dy > maxRadius || dy < -maxRadius) continue;
    const dx = svgX - p.x;
    if (dx > maxRadius || dx < -maxRadius) continue;
    const dSq = dx * dx + dy * dy;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      best = p;
    }
  }
  return best;
}

export class DisjointSet {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(rb, ra);
    }
  }

  connected(a: string, b: string): boolean {
    return this.find(a) === this.find(b);
  }
}

export interface NetlistGraph {
  dsu: DisjointSet;
  /** Map from stripKey -> canonical numeric node ID (0 = reference GND if assigned) */
  stripToNode: Map<string, number>;
  /** Reference node ID */
  gndNode: number;
  /** Total unique nodes */
  nodeCount: number;
  /** True if osc ch1 gnd and ch2 gnd are both wired and were previously distinct nodes */
  oscGroundConflict: boolean;
  /** True if any wire directly connects same strip redundantly */
  sameStripShorts: Wire[];
}

export function buildNetlistGraph(
  wires: Wire[],
  components: PlacedComponent[],
  options?: { mergeOscGrounds?: boolean }
): NetlistGraph {
  const mergeOsc = options?.mergeOscGrounds ?? true;
  const dsu = new DisjointSet();
  const sameStripShorts: Wire[] = [];

  // Register all instrument strips so they always exist
  const instrumentPins: PinId[] = [
    'inst:psu_pos',
    'inst:psu_neg',
    'inst:fg_out',
    'inst:fg_gnd',
    'inst:dmm_v_ohm',
    'inst:dmm_com',
    'inst:dmm_ma',
    'inst:dmm_10a',
    'inst:osc_ch1_tip',
    'inst:osc_ch1_gnd',
    'inst:osc_ch2_tip',
    'inst:osc_ch2_gnd',
  ];
  for (const p of instrumentPins) {
    dsu.find(getStripKey(p));
  }

  for (const comp of components) {
    for (const p of comp.pins) {
      dsu.find(getStripKey(p));
    }
    // SPDT switch merges COM with active pole
    if (comp.kind === 'switch_spdt' && comp.pins.length >= 3) {
      const pos = comp.meta?.switchPos ?? 'a';
      const activePin = pos === 'a' ? comp.pins[1] : comp.pins[2];
      dsu.union(getStripKey(comp.pins[0]), getStripKey(activePin));
    }
  }

  for (const w of wires) {
    const sA = getStripKey(w.from);
    const sB = getStripKey(w.to);
    if (sA === sB) {
      sameStripShorts.push(w);
    }
    dsu.union(sA, sB);
  }

  // Check if CH1 GND and CH2 GND are both wired to circuit before merging them
  const ch1GndWired = wires.some(
    (w) => w.from === 'inst:osc_ch1_gnd' || w.to === 'inst:osc_ch1_gnd'
  );
  const ch2GndWired = wires.some(
    (w) => w.from === 'inst:osc_ch2_gnd' || w.to === 'inst:osc_ch2_gnd'
  );

  let oscGroundConflict = false;
  if (ch1GndWired && ch2GndWired) {
    const r1 = dsu.find('inst:osc_ch1_gnd');
    const r2 = dsu.find('inst:osc_ch2_gnd');
    if (r1 !== r2) {
      // Only a ground short conflict if both ground clips sit on the SAME connected sub-circuit
      // (meaning shorting them creates a closed bypass loop, unlike an isolated secondary coil).
      const compDsu = new DisjointSet();
      for (const w of wires) {
        compDsu.union(getStripKey(w.from), getStripKey(w.to));
      }
      for (const c of components) {
        if (c.pins.length >= 2) {
          for (let i = 1; i < c.pins.length; i++) {
            compDsu.union(getStripKey(c.pins[0]), getStripKey(c.pins[i]));
          }
        }
      }
      if (compDsu.connected('inst:osc_ch1_gnd', 'inst:osc_ch2_gnd')) {
        oscGroundConflict = true;
      }
    }
    if (mergeOsc) {
      dsu.union('inst:osc_ch1_gnd', 'inst:osc_ch2_gnd');
    }
  }

  // Assign canonical node IDs. Prefer psu_neg or fg_gnd or osc_ch1_gnd as node 0.
  const allStrips = new Set<string>(instrumentPins.map(getStripKey));
  for (const comp of components) {
    for (const p of comp.pins) allStrips.add(getStripKey(p));
  }
  for (const w of wires) {
    allStrips.add(getStripKey(w.from));
    allStrips.add(getStripKey(w.to));
  }

  const rootToId = new Map<string, number>();
  // Pick reference ground
  const psuNegWired = wires.some(
    (w) => w.from === 'inst:psu_neg' || w.to === 'inst:psu_neg'
  );
  const fgGndWired = wires.some(
    (w) => w.from === 'inst:fg_gnd' || w.to === 'inst:fg_gnd'
  );
  const refStrip = psuNegWired
    ? 'inst:psu_neg'
    : fgGndWired
      ? 'inst:fg_gnd'
      : ch1GndWired
        ? 'inst:osc_ch1_gnd'
        : 'inst:psu_neg';

  const gndRoot = dsu.find(refStrip);
  rootToId.set(gndRoot, 0);
  let nextId = 1;

  const stripToNode = new Map<string, number>();
  for (const s of allStrips) {
    const root = dsu.find(s);
    if (!rootToId.has(root)) {
      rootToId.set(root, nextId++);
    }
    stripToNode.set(s, rootToId.get(root)!);
  }

  return {
    dsu,
    stripToNode,
    gndNode: 0,
    nodeCount: nextId,
    oscGroundConflict,
    sameStripShorts,
  };
}

/**
 * Checks whether a user-placed wire connects the same two electrical nodes
 * as an expected (fromPin, toPin) pair (in either direction).
 */
export function isWireMatchingStep(
  wire: Wire,
  expectedFrom: PinId,
  expectedTo: PinId,
  components: PlacedComponent[],
  existingWires: Wire[]
): boolean {
  // Strip equivalence check on breadboard strips + existing components
  const sWireA = getStripKey(wire.from);
  const sWireB = getStripKey(wire.to);
  const sExpA = getStripKey(expectedFrom);
  const sExpB = getStripKey(expectedTo);

  // Build DSU of existing wires (excluding this wire) to check equivalent connected nodes
  const dsu = new DisjointSet();
  for (const c of components) {
    for (const p of c.pins) dsu.find(getStripKey(p));
    if (c.kind === 'switch_spdt' && c.pins.length >= 3) {
      const pos = c.meta?.switchPos ?? 'a';
      dsu.union(getStripKey(c.pins[0]), getStripKey(pos === 'a' ? c.pins[1] : c.pins[2]));
    }
  }
  for (const ew of existingWires) {
    if (ew.id !== wire.id) {
      dsu.union(getStripKey(ew.from), getStripKey(ew.to));
    }
  }

  const directMatch =
    (dsu.connected(sWireA, sExpA) && dsu.connected(sWireB, sExpB)) ||
    (dsu.connected(sWireA, sExpB) && dsu.connected(sWireB, sExpA));

  return directMatch;
}
