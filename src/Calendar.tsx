import { Badge, Box, Group, ScrollArea, Text } from '@mantine/core';
import { IconCircleCheckFilled } from '@tabler/icons-react';
import { useEffect, useRef } from 'react';
import { clock, DAY, dayTotal, endOf, hm, type Entry, type Issue, type Record } from './model';

let H = 40; // px per hour, taller while reviewing so short logs stay readable

type Seg = { e: Entry; s: number; en: number; col: number; cols: number };

function layout(entries: Entry[], day: number, now: number): Seg[] {
  const lo = day * DAY, hi = lo + DAY;
  const segs = entries
    .map((e) => ({ e, s: Math.max(e.start, lo), en: Math.min(endOf(e, now), hi) }))
    .filter((x) => x.en > x.s)
    .sort((a, b) => a.s - b.s);
  const out: Seg[] = [];
  let cluster: Seg[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const cols = Math.max(1, ...cluster.map((c) => c.col + 1));
    cluster.forEach((c) => (c.cols = cols));
    out.push(...cluster);
    cluster = [];
  };
  for (const x of segs) {
    if (x.s >= clusterEnd && cluster.length) flush();
    const used = cluster.filter((c) => c.en > x.s).map((c) => c.col);
    let col = 0;
    while (used.includes(col)) col++;
    cluster.push({ ...x, col, cols: 1 });
    clusterEnd = Math.max(clusterEnd, x.en);
  }
  if (cluster.length) flush();
  return out;
}

const y = (t: number, day: number) => ((t - day * DAY) / 60) * H;

function Column({ record, day, now, issues, active, onPick }: {
  record: Record; day: number; now: number; issues: Issue[]; active: Issue | null; onPick: (i: Issue) => void;
}) {
  const label = day === 0 ? 'Sunday 20 Dec' : 'Monday 21 Dec';
  const total = dayTotal(record, day, now);
  const segs = layout(record.entries, day, now);
  const plans = record.plans.filter((p) => Math.floor(p.start / DAY) === day);
    const isActive = (pred: (i: Issue) => boolean) => !!active && pred(active);

  return (
    <Box style={{ flex: 1, minWidth: 0, borderLeft: '1px solid var(--mantine-color-gray-2)', position: 'relative' }}>
      <Group h={52} px="sm" justify="space-between" wrap="nowrap" style={{ position: 'sticky', top: 0, zIndex: 5, background: 'white', borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
        <Group gap={6} wrap="nowrap">
          <Text fw={600} size="sm">{label}</Text>
          {day === 0 && issues.length === 0 && record.log.length > 0 && <IconCircleCheckFilled size={16} color="var(--mantine-color-teal-6)" />}
        </Group>
        <Text size="sm" fw={600} c={day === 0 && issues.length ? 'warn.9' : 'dark'}>{total ? hm(total) : '0h 00m'}</Text>
      </Group>
      <Box style={{ position: 'relative', height: 24 * H }}>
        {Array.from({ length: 24 }).map((_, h) => (
          <Box key={h} style={{ position: 'absolute', top: h * H, left: 0, right: 0, borderTop: '1px solid var(--mantine-color-gray-1)' }} />
        ))}
        <Text size="11px" c="dimmed" style={{ position: 'absolute', top: 4, left: 8 }}>Planned</Text>
        <Text size="11px" c="dimmed" style={{ position: 'absolute', top: 4, left: '33%' }}>Logged</Text>
        {plans.map((p) => (
          <Box key={p.id} style={{
            position: 'absolute', top: y(p.start, day) + 1, height: y(p.end, day) - y(p.start, day) - 2, left: 6, width: 'calc(30% - 6px)',
            background: 'repeating-linear-gradient(135deg, var(--mantine-color-gray-1) 0 6px, var(--mantine-color-gray-0) 6px 12px)',
            border: '1px solid var(--mantine-color-gray-3)', borderRadius: 6, padding: 6,
          }}>
            <Text size="11px" fw={600} c="gray.7" lh={1.2} truncate>{p.title}</Text>
            <Text size="10px" c="gray.7" truncate>{clock(p.start)} to {clock(p.end)}</Text>
          </Box>
        ))}
        {day === 0 && issues.filter((i) => i.kind === 'gap').map((g) => g.kind === 'gap' && (
          <Box key={g.key} role="button" tabIndex={0} aria-label={`Nothing logged from ${clock(g.start)} to ${clock(g.end)}`} onKeyDown={(e) => e.key === 'Enter' && onPick(g)} onClick={() => onPick(g)} style={{
            position: 'absolute', top: y(g.start, 0) + 2, height: y(g.end, 0) - y(g.start, 0) - 4, left: '33%', right: 6, cursor: 'pointer',
            border: `${isActive((a) => a.key === g.key) ? 2 : 1.5}px dashed var(--mantine-color-${isActive((a) => a.key === g.key) ? 'violet-6' : 'orange-5'})`,
            borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: isActive((a) => a.key === g.key) ? 'var(--mantine-color-violet-0)' : 'transparent',
          }}>
            <Text size="11px" c={isActive((a) => a.key === g.key) ? 'violet.8' : 'warn.9'} fw={500}>Nothing logged</Text>
          </Box>
        ))}
        {segs.map(({ e, s, en, col, cols }) => {
          const running = e.end === null;
          const hot = isActive((a) => (a.kind === 'timer' && a.entry.id === e.id) || (a.kind === 'overlap' && (a.a.id === e.id || a.b.id === e.id)));
          const issueHere = issues.find((i) => (i.kind === 'timer' && i.entry.id === e.id) || (i.kind === 'overlap' && (i.a.id === e.id || i.b.id === e.id)));
          const contPrev = e.start < day * DAY;
          const left = `calc(33% + ${col} * (67% - 10px) / ${cols})`;
          const width = `calc((67% - 10px) / ${cols} - 3px)`;
          const h = y(en, day) - y(s, day);
          return (
            <Box key={e.id + day} role={issueHere ? 'button' : undefined} tabIndex={issueHere ? 0 : undefined} aria-label={issueHere ? `${e.desc}, ${clock(e.start)} to ${e.end === null ? 'now' : clock(e.end)}` : undefined} onKeyDown={(ev) => issueHere && ev.key === 'Enter' && onPick(issueHere)} onClick={() => issueHere && onPick(issueHere)} style={{
              position: 'absolute', top: running && h < 24 ? y(en, day) - 23 : y(s, day) + 1, height: running ? Math.max(h - 2, 22) : Math.max(h - 2, 10), left, width,
              background: running ? 'var(--mantine-color-orange-1)' : e.billable ? 'var(--mantine-color-violet-1)' : 'var(--mantine-color-gray-2)',
              borderLeft: `3px solid var(--mantine-color-${running ? 'orange-6' : 'violet-5'})`,
              borderRadius: 6, padding: h > 38 ? '4px 6px' : h >= 18 ? '1px 6px' : 0, overflow: 'hidden', cursor: issueHere ? 'pointer' : 'default', display: 'flex', flexDirection: 'column', justifyContent: contPrev ? 'flex-end' : 'flex-start',
              outline: hot ? '2px solid var(--mantine-color-violet-6)' : 'none', outlineOffset: 1,
              zIndex: hot ? 3 : 1,
            }}>
              {(running || h >= 18) && <Text size="11px" fw={600} lh="16px" truncate title={`${e.desc}, ${clock(e.start)} to ${e.end === null ? 'now' : clock(e.end)}`}>{e.desc}</Text>}
              {h > 38 && (
                <Text size="10px" c="dark.5" lh={1.3}>
                  {contPrev ? 'Continues from yesterday ' + clock(e.start) : clock(e.start)}{running ? (contPrev ? '' : ', still running') : ' to ' + clock(endOf(e, now))}
                </Text>
              )}
            </Box>
          );
        })}
        {day === 0 && issues.filter((i) => i.kind === 'overlap').map((o) => o.kind === 'overlap' && (
          <Box key={o.key} role="button" tabIndex={0} aria-label={`Logs overlap from ${clock(o.start)} to ${clock(o.end)}`} onKeyDown={(e) => e.key === 'Enter' && onPick(o)} onClick={() => onPick(o)} title={`Overlap ${clock(o.start)} to ${clock(o.end)}`} style={{
            position: 'absolute', top: y(o.start, 0), height: Math.max(y(o.end, 0) - y(o.start, 0), 8), right: 0, width: 5, zIndex: 4, cursor: 'pointer',
            background: `var(--mantine-color-${isActive((a) => a.key === o.key) ? 'violet-6' : 'orange-6'})`, borderRadius: 3,
          }} />
        ))}
        {day === 1 && (
          <Box style={{ position: 'absolute', top: y(now, 1), left: 0, right: 0, borderTop: '2px solid var(--mantine-color-red-5)', zIndex: 6 }}>
            <Badge size="xs" color="red.9" style={{ position: 'absolute', top: -9, left: 4 }}>Now</Badge>
          </Box>
        )}
      </Box>
    </Box>
  );
}

export function Calendar(props: { record: Record; now: number; issues: Issue[]; active: Issue | null; onPick: (i: Issue) => void; focus: boolean }) {
  H = props.focus ? 64 : 40;
  const ref = useRef<HTMLDivElement>(null);
  // In review, today only matters while yesterday's time still spills into it
  const spills = props.record.entries.some((e) => e.start < DAY && (e.end === null || e.end > DAY));
  const showToday = !props.focus || spills;
  useEffect(() => {
    ref.current?.scrollTo({ top: (props.focus ? 11.5 : 7.5) * H, behavior: 'smooth' });
  }, [props.focus]);
  return (
    <ScrollArea viewportRef={ref} style={{ flex: 1 }} type="auto" viewportProps={{ tabIndex: 0, 'aria-label': 'Calendar' }}>
      <Group gap={0} align="stretch" wrap="nowrap">
        <Box w={52} style={{ flexShrink: 0 }}>
          <Box h={52} style={{ position: 'sticky', top: 0, background: 'white', zIndex: 5, borderBottom: '1px solid var(--mantine-color-gray-2)' }} />
          <Box style={{ position: 'relative', height: 24 * H }}>
            {Array.from({ length: 24 }).map((_, h) => (
              <Text key={h} size="11px" c="dimmed" style={{ position: 'absolute', top: h * H - 6, right: 8 }}>{h ? `${String(h).padStart(2, '0')}:00` : ''}</Text>
            ))}
          </Box>
        </Box>
        <Column {...props} day={0} />
        {showToday && <Column {...props} day={1} />}
      </Group>
    </ScrollArea>
  );
}
