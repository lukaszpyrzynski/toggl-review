import { useCallback, useEffect, useRef, useState } from 'react';
import { initialRecord, MORNING, type Record } from './model';

export function useNow() {
  const startedAt = useRef(Date.now());
  const [now, setNow] = useState(MORNING);
  useEffect(() => {
    const id = setInterval(() => setNow(MORNING + (Date.now() - startedAt.current) / 60000), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function useRecord() {
  const [record, setRecord] = useState<Record>(initialRecord);
  const [history, setHistory] = useState<Record[]>([]);
  const ref = useRef(record);
  const hist = useRef<Record[]>([]);

  const commit = (next: Record, h: Record[]) => {
    ref.current = next;
    hist.current = h;
    setRecord(next);
    setHistory(h);
  };

  const change = useCallback((fn: (r: Record) => Record) => {
    commit(fn(structuredClone(ref.current)), [...hist.current, ref.current]);
  }, []);

  const undo = useCallback(() => {
    const h = hist.current;
    if (!h.length) return;
    commit(h[h.length - 1], h.slice(0, -1));
  }, []);

  const restore = useCallback((r: Record) => {
    commit(r, [...hist.current, ref.current]);
  }, []);

  const reset = useCallback(() => commit(initialRecord(), []), []);

  return { record, change, undo, restore, canUndo: history.length > 0, reset, history };
}

export type Actions = {
  stopTimerAt: (id: string, t: number, label: string) => void;
  logGap: (start: number, end: number, desc: string, billable: boolean, label: string) => void;
  dismissGap: (key: string, label: string) => void;
  trimOverlap: (aId: string, bId: string, mode: 'endFirst' | 'startSecond', label: string) => void;
  finishReview: () => void;
  startTimer: (now: number, desc?: string) => void;
  reopenTimer: (id: string, label: string) => void;
  setRemind: (on: boolean) => void;
  stopRunningNow: (now: number) => void;
};

export function makeActions(change: (fn: (r: Record) => Record) => void): Actions {
  return {
    stopTimerAt: (id, t, label) =>
      change((r) => {
        const e = r.entries.find((x) => x.id === id);
        if (e) e.end = t;
        r.log.push(label);
        return r;
      }),
    logGap: (start, end, desc, billable, label) =>
      change((r) => {
        r.entries.push({ id: 'g' + start, desc, start, end, billable });
        r.log.push(label);
        return r;
      }),
    dismissGap: (key, label) =>
      change((r) => {
        r.dismissedGaps.push(key);
        r.log.push(label);
        return r;
      }),
    trimOverlap: (aId, bId, mode, label) =>
      change((r) => {
        const a = r.entries.find((x) => x.id === aId)!;
        const b = r.entries.find((x) => x.id === bId)!;
        if (mode === 'endFirst') a.end = b.start;
        else b.start = a.end!;
        r.log.push(label);
        return r;
      }),
    finishReview: () =>
      change((r) => {
        r.reviewed = true;
        return r;
      }),
    startTimer: (now, desc) =>
      change((r) => {
        r.entries.push({ id: 'today' + Math.round(now), desc: desc?.trim() || 'Northwind design', start: now, end: null, billable: true, source: 'web' });
        return r;
      }),
    setRemind: (on) =>
      change((r) => {
        r.remindPastPlan = on;
        return r;
      }),
    // Targeted undo for one stop, so it never reverts someone else's later change
    reopenTimer: (id, label) =>
      change((r) => {
        const e = r.entries.find((x) => x.id === id);
        if (e) e.end = null;
        r.log = r.log.filter((l) => l !== label);
        return r;
      }),
    stopRunningNow: (now) =>
      change((r) => {
        const e = r.entries.find((x) => x.end === null);
        if (e) e.end = now;
        return r;
      }),
  };
}
