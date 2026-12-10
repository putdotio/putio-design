export type PaperType = "color" | "fontFamily" | "fontSize" | "fontWeight" | "letterSpacing" | "lineHeight" | "radius" | "spacing";
export type PaperToken = { type: PaperType; name: string; value: string };
export type LiveToken = { type: string; name: string; value: string | number };
export type SyncPlan = {
  create: PaperToken[];
  update: PaperToken[];
  stale: LiveToken[];
  retyped: Array<{ want: PaperToken; have: LiveToken }>;
};

export const MANAGED_NAME = /^--(color|font|text|leading|tracking|radius|spacing)(-|$)/;

type Rgba = [number, number, number, number];

const numbers = (body: string): string[] => body.replace(/[,/]/g, " ").trim().split(/\s+/).filter(Boolean);
const fraction = (part: string | undefined, scale: number): number => {
  if (part === undefined) return 1;
  return part.endsWith("%") ? Number.parseFloat(part) / 100 : Number.parseFloat(part) / scale;
};

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

export function parseColor(value: string): Rgba | null {
  const v = value.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,8})$/.exec(v)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
    const channel = (i: number) => Number.parseInt(full.slice(i, i + 2), 16);
    return [channel(0), channel(2), channel(4), full.length === 8 ? channel(6) / 255 : 1];
  }
  const fn = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(v);
  if (!fn) return null;
  const [a, b, c, alpha] = numbers(fn[2]);
  if (a === undefined || b === undefined || c === undefined) return null;
  if (fn[1].startsWith("rgb")) {
    const channel = (p: string) => (p.endsWith("%") ? (Number.parseFloat(p) / 100) * 255 : Number.parseFloat(p));
    return [channel(a), channel(b), channel(c), fraction(alpha, 1)];
  }
  const [r, g, bl] = hslToRgb(Number.parseFloat(a), Number.parseFloat(b) / 100, Number.parseFloat(c) / 100);
  return [r, g, bl, fraction(alpha, 1)];
}

const unitValue = (value: string | number): { n: number; unit: string } | null => {
  const m = /^(-?\d*\.?\d+)([a-z%]*)$/i.exec(String(value).trim());
  return m ? { n: Number.parseFloat(m[1]), unit: m[2].toLowerCase() } : null;
};

export function sameValue(type: string, want: string | number, have: string | number): boolean {
  if (type === "color") {
    const a = parseColor(String(want));
    const b = parseColor(String(have));
    if (!a || !b) return String(want).trim().toLowerCase() === String(have).trim().toLowerCase();
    return a.slice(0, 3).every((x, i) => Math.abs(x - (b[i] ?? 0)) <= 1) && Math.abs(a[3] - b[3]) <= 0.005;
  }
  if (type === "fontFamily") {
    const family = (v: string | number) => String(v).trim().replace(/^["']|["']$/g, "").toLowerCase();
    return family(want) === family(have);
  }
  const a = unitValue(want);
  const b = unitValue(have);
  if (!a || !b) return String(want).trim() === String(have).trim();
  if (type === "lineHeight") {
    const ratio = (u: { n: number; unit: string }) => (u.unit === "%" ? u.n / 100 : u.unit === "" ? u.n : Number.NaN);
    const ra = ratio(a);
    const rb = ratio(b);
    if (!Number.isNaN(ra) && !Number.isNaN(rb)) return Math.abs(ra - rb) < 0.001;
  }
  if (a.n === 0 && b.n === 0) return true;
  return a.unit === b.unit && Math.abs(a.n - b.n) < 0.001;
}

export function planSync(want: readonly PaperToken[], live: readonly LiveToken[]): SyncPlan {
  const have = new Map(live.map((token) => [token.name, token]));
  const wanted = new Set(want.map((token) => token.name));
  const plan: SyncPlan = { create: [], update: [], stale: [], retyped: [] };
  for (const token of want) {
    const current = have.get(token.name);
    if (!current) plan.create.push(token);
    else if (current.type !== token.type) plan.retyped.push({ want: token, have: current });
    else if (!sameValue(token.type, token.value, current.value)) plan.update.push(token);
  }
  for (const token of live) if (MANAGED_NAME.test(token.name) && !wanted.has(token.name)) plan.stale.push(token);
  return plan;
}

export const ROOT_PX = 16;

export const toPaperValue = (type: PaperType, value: string): string =>
  type === "color" ? value : value.replace(/(-?\d*\.?\d+)rem\b/g, (_, n: string) => `${Number(n) * ROOT_PX}px`);
