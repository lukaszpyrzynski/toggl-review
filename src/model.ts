// All times are minutes from Sunday 20 Dec, 00:00. Monday starts at 1440.
export const DAY = 1440;
export const RATE = 60;
export const PROJECT = 'Website redesign';
export const CLIENT = 'Northwind Studio';
export const MORNING = DAY + 9 * 60 + 12; // Monday 09:12, when the freelancer opens the laptop

export type Entry = { id: string; desc: string; start: number; end: number | null; billable: boolean; source?: 'phone' | 'web' };
export type Plan = { id: string; title: string; start: number; end: number };

export type Record = {
  entries: Entry[];
  plans: Plan[];
  dismissedGaps: string[];
  reviewed: boolean;
  log: string[]; // what the freelancer changed during review, in their words
  remindPastPlan: boolean; // ask on the phone when a timer runs an hour past the plan
};

export const initialRecord = (): Record => ({
  plans: [
    { id: 'p1', title: 'Northwind design', start: 13 * 60, end: 15 * 60 },
    { id: 'p2', title: 'Northwind design', start: 15 * 60, end: 17 * 60 },
  ],
  entries: [
    { id: 'e1', desc: 'Homepage wireframes', start: 13 * 60, end: 14 * 60 + 10, billable: true },
    { id: 'e2', desc: 'Client call prep', start: 13 * 60 + 50, end: 14 * 60 + 30, billable: true },
    { id: 'e3', desc: 'Call with Northwind', start: 16 * 60 + 30, end: null, billable: true, source: 'phone' },
  ],
  dismissedGaps: [],
  reviewed: false,
  log: [],
  remindPastPlan: false,
});

// When the planned block a timer started in ends, or null if nothing was planned
export function planEndFor(r: Record, start: number): number | null {
  const ends = r.plans.filter((p) => p.start <= start && p.end > start).map((p) => p.end);
  return ends.length ? Math.max(...ends) : null;
}

export const endOf = (e: Entry, now: number) => e.end ?? now;
export const dur = (e: Entry, now: number) => Math.max(0, endOf(e, now) - e.start);
export const dayOf = (t: number) => Math.floor(t / DAY);

// One rule for every view: time counts on the day it actually passed.
export function dayTotal(r: Record, day: number, now: number, billableOnly = true) {
  const lo = day * DAY, hi = lo + DAY;
  return r.entries
    .filter((e) => !billableOnly || e.billable)
    .reduce((s, e) => s + Math.max(0, Math.min(endOf(e, now), hi) - Math.max(e.start, lo)), 0);
}

// What yesterday and today would show if this entry ended at t
export function totalsIf(r: Record, id: string, t: number, now: number) {
  const copy: Record = { ...r, entries: r.entries.map((e) => (e.id === id ? { ...e, end: t } : e)) };
  return { yesterday: dayTotal(copy, 0, now), today: dayTotal(copy, 1, now) };
}

// A time typed as HH:MM after a start on Sunday. Earlier than the start means after midnight.
export function parseStop(val: string, start: number, now: number) {
  const [h, m] = val.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return { t: NaN, ok: false };
  let t = h * 60 + m;
  if (t <= start) t += DAY;
  return { t, ok: t > start && t <= now };
}
export const whenLabel = (t: number) => (t >= DAY ? `${clock(t)} today` : clock(t));

export type Issue =
  | { kind: 'timer'; key: string; entry: Entry }
  | { kind: 'gap'; key: string; start: number; end: number }
  | { kind: 'overlap'; key: string; a: Entry; b: Entry; start: number; end: number };

export function findIssues(r: Record, now: number): Issue[] {
  const out: Issue[] = [];
  const sunday = r.entries.filter((e) => dayOf(e.start) === 0);

  for (const e of sunday) if (e.end === null) out.push({ kind: 'timer', key: 'timer-' + e.id, entry: e });

  // Planned time with nothing logged against it
  for (const p of r.plans) {
    let segs: [number, number][] = [[p.start, p.end]];
    for (const e of r.entries) {
      const s = e.start, en = endOf(e, now);
      segs = segs.flatMap(([a, b]): [number, number][] => {
        if (en <= a || s >= b) return [[a, b]];
        const res: [number, number][] = [];
        if (s > a) res.push([a, s]);
        if (en < b) res.push([en, b]);
        return res;
      });
    }
    for (const [a, b] of segs) {
      if (b - a <= 15) continue;
      out.push({ kind: 'gap', key: `gap-${a}-${b}`, start: a, end: b });
    }
  }
  // merge touching gaps from adjacent plans
  const gaps = out.filter((i): i is Extract<Issue, { kind: 'gap' }> => i.kind === 'gap').sort((x, y) => x.start - y.start);
  const merged: Extract<Issue, { kind: 'gap' }>[] = [];
  for (const g of gaps) {
    const last = merged[merged.length - 1];
    if (last && last.end === g.start) { last.end = g.end; last.key = `gap-${last.start}-${last.end}`; }
    else merged.push({ ...g });
  }
  const rest = out.filter((i) => i.kind !== 'gap');
  const openGaps = merged.filter((g) => !r.dismissedGaps.includes(g.key));

  const overlaps: Issue[] = [];
  const closed = sunday.filter((e) => e.end !== null).sort((a, b) => a.start - b.start);
  for (let i = 0; i < closed.length; i++)
    for (let j = i + 1; j < closed.length; j++) {
      const a = closed[i], b = closed[j];
      const s = Math.max(a.start, b.start), en = Math.min(a.end!, b.end!);
      if (en > s) overlaps.push({ kind: 'overlap', key: `ov-${a.id}-${b.id}`, a, b, start: s, end: en });
    }
  // Ordered by how much money each one moves
  return [...rest, ...openGaps, ...overlaps];
}

export const pad = (n: number) => String(n).padStart(2, '0');
export const clock = (t: number) => {
  const m = ((Math.round(t) % DAY) + DAY) % DAY;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
export const hm = (mins: number) => {
  const m = Math.round(mins);
  return `${Math.floor(m / 60)}h ${pad(m % 60)}m`;
};
export const hms = (mins: number) => {
  const s = Math.floor(mins * 60);
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};
export const money = (mins: number) => `$${Math.round((mins / 60) * RATE).toLocaleString('en-US')}`;
