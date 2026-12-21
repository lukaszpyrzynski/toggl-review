import { ActionIcon, Box, Button, Group, Loader, Paper, ScrollArea, Stack, Text, UnstyledButton } from '@mantine/core';
import { TimeInput } from '@mantine/dates';
import { useEffect, useRef, useState } from 'react';
import { IconCalendar, IconChartBar, IconCircleCheckFilled, IconClock, IconListCheck, IconPlayerPlayFilled, IconPlayerStopFilled } from '@tabler/icons-react';
import { clock, CLIENT, DAY, dayTotal, findIssues, hm, hms, parseStop, planEndFor, PROJECT, totalsIf, whenLabel, type Record } from './model';
import type { Actions } from './store';

export function Phone({ record, now, syncing, actions, onStopFromPhone }: {
  record: Record; now: number; syncing: boolean; actions: Actions; onStopFromPhone: (id: string, t: number, label: string) => void;
}) {
  const [sheet, setSheet] = useState(false);
  const [custom, setCustom] = useState('');
  const [preview, setPreview] = useState(false);
  const wasOn = useRef(record.remindPastPlan);
  useEffect(() => {
    if (record.remindPastPlan && !wasOn.current) { setPreview(true); const t = setTimeout(() => setPreview(false), 6000); wasOn.current = true; return () => clearTimeout(t); }
    wasOn.current = record.remindPastPlan;
  }, [record.remindPastPlan]);
  const [done, setDone] = useState<{ title: string; body: string; id: string; t: number; label: string } | null>(null);
  const issues = findIssues(record, now);
  const running = record.entries.find((e) => e.end === null);
  const fromYesterday = running && running.start < DAY;
  const timerIssue = issues.find((i) => i.kind === 'timer');
  const planEnd = running ? planEndFor(record, running.start) : null;
  const reviewed = issues.length === 0 && record.log.length > 0;
  const sundayNow = dayTotal(record, 0, now);
  const stopAt = (t: number) => {
    if (!running) return;
    const x = totalsIf(record, running.id, t, now);
    const label = `Stopped the timer at ${whenLabel(t)} from your phone`;
    onStopFromPhone(running.id, t, label);
    setSheet(false);
    setCustom('');
    setDone({ id: running.id, t, label, title: `Timer stopped at ${whenLabel(t)}`, body: Math.round(x.yesterday) === Math.round(sundayNow)
      ? `The whole overnight run stays on your record, ${hm(x.today)} of it today.`
      : `Yesterday went from ${hm(sundayNow)} to ${hm(x.yesterday)}.` });
  };
  const hintFor = (t: number) => {
    if (!running) return '';
    const x = totalsIf(record, running.id, t, now);
    return t >= DAY ? `Keeps the whole overnight run. Yesterday ${hm(x.yesterday)}, today ${hm(x.today)}.` : `Yesterday becomes ${hm(x.yesterday)}`;
  };
  const parsed = running ? parseStop(custom, running.start, now) : { t: NaN, ok: false };
  const doneEntry = done && record.entries.find((e) => e.id === done.id);
  const canUndoDone = !!doneEntry && doneEntry.end === done!.t;
  // Each finished entry shows on every day it covers, with only that day's part
  const days = [1, 0].map((d) => ({
    d,
    items: record.entries
      .filter((e) => e.start < (d + 1) * DAY && (e.end ?? now) > d * DAY && !(e.end === null && e.start >= DAY))
      .map((e) => ({ e, s: Math.max(e.start, d * DAY), en: Math.min(e.end ?? now, (d + 1) * DAY) }))
      .sort((a, b) => b.s - a.s),
  }));

  return (
    <Box w={360} style={{ height: 'min(740px, calc(100vh - 72px))', borderRadius: 44, border: '10px solid #111', background: 'white', overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(0,0,0,.18)', flexShrink: 0 }}>
      <Group justify="space-between" px={22} pt={12} pb={4}>
        <Text size="xs" fw={600}>{clock(now)}</Text>
        <Group gap={4}>
          {syncing ? <Loader size={10} color="gray" /> : null}
          <Text size="10px" c="dimmed">{syncing ? 'Syncing' : 'Up to date'}</Text>
        </Group>
      </Group>
      <Group justify="space-between" px="md" py="xs">
        <Text fw={700} fz={22}>Timer</Text>
      </Group>
      <ScrollArea style={{ flex: 1 }} px="md" viewportProps={{ tabIndex: 0 }}>
        <Stack gap="sm" pb="md">
          {running ? (
            <Paper p="md" radius="lg" style={{ background: fromYesterday ? 'var(--mantine-color-orange-0)' : 'var(--mantine-color-violet-0)', border: `1px solid var(--mantine-color-${fromYesterday ? 'orange-3' : 'violet-2'})` }}>
              <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                <Stack gap={2} style={{ minWidth: 0 }}>
                  <Text fz={26} fw={700} lh={1.1} className="tnum" c={fromYesterday ? 'warn.9' : 'dark'}>{hms(now - running.start)}</Text>
                  <Text size="sm" fw={600} truncate mt={4}>{running.desc}</Text>
                  <Text size="xs" c="dimmed" truncate>{PROJECT} · {CLIENT}</Text>
                </Stack>
                <ActionIcon size={44} radius="xl" color={fromYesterday ? 'warn' : 'red.9'} aria-label="Stop timer" onClick={() => (fromYesterday ? setSheet(true) : actions.stopRunningNow(now))}>
                  <IconPlayerStopFilled size={18} />
                </ActionIcon>
              </Group>
              {fromYesterday && (
                <Text size="xs" fw={600} c="warn.9" mt="sm">Started yesterday at {clock(running.start)}{running.source === 'phone' ? ' on this phone' : ''}</Text>
              )}
            </Paper>
          ) : (
            <Paper p="sm" radius="lg" withBorder>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">What are you working on?</Text>
                <ActionIcon size={36} radius="xl" color="violet" aria-label="Start timer" onClick={() => actions.startTimer(now)}><IconPlayerPlayFilled size={14} /></ActionIcon>
              </Group>
            </Paper>
          )}

          {done && (
            <Paper p="md" radius="lg" style={{ background: 'var(--mantine-color-violet-0)', border: '1px solid var(--mantine-color-violet-2)' }}>
              <Text size="sm" fw={700} c="violet.9">{done.title}</Text>
              <Text size="sm" mt={4}>{done.body}</Text>
              <Group gap="xs" mt="sm">
                {canUndoDone && <Button size="xs" variant="default" onClick={() => { actions.reopenTimer(done.id, done.label); setDone(null); }}>Undo</Button>}
                <Button size="xs" variant="subtle" color="gray" onClick={() => setDone(null)}>Dismiss</Button>
              </Group>
            </Paper>
          )}
          {timerIssue && timerIssue.kind === 'timer' && (
            <Paper p="md" radius="lg" style={{ background: 'var(--mantine-color-orange-0)', border: '1px solid var(--mantine-color-orange-2)' }}>
              <Text size="sm" fw={700} c="warn.9">Yesterday doesn’t add up yet</Text>
              <Text size="sm" mt={4}>Your timer kept running overnight.{planEnd !== null ? ` Your plan ended at ${clock(planEnd)}.` : ''}</Text>
              <Button size="sm" color="warn" mt="sm" fullWidth onClick={() => setSheet(true)}>Choose when you stopped</Button>
              <Text size="xs" c="dimmed" mt="sm">{issues.length > 1 ? `${issues.length - 1} more ${issues.length - 1 === 1 ? 'thing' : 'things'} to check on the web before you bill.` : 'That’s the only thing to fix.'}</Text>
            </Paper>
          )}
          {!timerIssue && issues.length > 0 && (
            <Paper p="md" radius="lg" style={{ background: 'var(--mantine-color-orange-0)', border: '1px solid var(--mantine-color-orange-2)' }}>
              <Text size="sm" fw={700} c="warn.9">Yesterday doesn’t add up yet</Text>
              <Text size="sm" mt={4}>{issues.length === 1 ? 'One thing still needs' : `${issues.length} things still need`} a look. Review them on the web before you bill this day.</Text>
            </Paper>
          )}
          {reviewed && (
            <Paper p="md" radius="lg" style={{ background: 'var(--mantine-color-teal-0)', border: '1px solid var(--mantine-color-teal-2)' }}>
              <Text size="sm" fw={700} c="teal.9">Yesterday is ready to bill</Text>
              <Text size="sm" mt={4}>Reviewed on the web. {hm(dayTotal(record, 0, now))} for Northwind Studio.</Text>
              {record.remindPastPlan && <Text size="xs" c="dimmed" mt="sm">This phone will ask if a timer runs an hour past your plan.</Text>}
            </Paper>
          )}

          {days.map(({ d, items }) => (
            <Stack key={d} gap={6}>
              <Group justify="space-between" mt="xs">
                <Group gap={6}>
                  <Text fw={700} size="sm">{d === 1 ? 'Today' : 'Yesterday'}</Text>
                  {d === 0 && reviewed && <IconCircleCheckFilled size={14} color="var(--mantine-color-teal-6)" />}
                </Group>
                <Text fw={700} size="sm" c={d === 0 && issues.length ? 'warn.9' : 'dark'}>{hm(dayTotal(record, d, now))}</Text>
              </Group>
              {d === 1 && items.length === 0 && <Text size="xs" c="dimmed">Nothing finished yet today.</Text>}
              {items.map(({ e, s: from, en: to }) => (
                <Paper key={e.id + d} p="sm" radius="md" withBorder style={e.end === null ? { borderColor: 'var(--mantine-color-orange-3)' } : undefined}>
                  <Group justify="space-between" wrap="nowrap">
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" fw={500} truncate>{e.desc}</Text>
                      <Text size="xs" c="dimmed">{from > e.start ? 'From yesterday' : clock(from)} to {to < (e.end ?? now) ? 'midnight' : e.end === null ? 'now' : clock(to)}{e.end === null ? ', still running' : ''}{e.billable ? '' : ', not billable'}</Text>
                    </div>
                    <Text size="sm" fw={600}>{hm(to - from)}</Text>
                  </Group>
                </Paper>
              ))}
            </Stack>
          ))}
        </Stack>
      </ScrollArea>
      {preview && (
        <Paper shadow="lg" radius="lg" p="sm" style={{ position: 'absolute', top: 34, left: 10, right: 10, zIndex: 20, background: 'rgba(250,250,252,.97)', border: '1px solid var(--mantine-color-gray-3)' }}>
          <Group justify="space-between" mb={4}>
            <Text size="11px" fw={600} c="dimmed">Tracker, now</Text>
            <Text size="11px" c="dimmed">Preview</Text>
          </Group>
          <Text size="sm" fw={700}>Still on Call with Northwind?</Text>
          <Text size="xs" mt={2}>Your plan ended an hour ago. Stop it at 17:00, or keep going.</Text>
        </Paper>
      )}
      {sheet && running && (
        <Box style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.35)', display: 'flex', alignItems: 'flex-end', zIndex: 10 }} onClick={() => setSheet(false)}>
          <Paper p="md" radius="xl" w="100%" style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }} onClick={(e) => e.stopPropagation()}>
            <Text fw={700}>When did you stop?</Text>
            <Text size="xs" c="dimmed" mt={2} mb="sm">{running.desc} started at {clock(running.start)} yesterday.</Text>
            <Stack gap={8}>
              {[
                ...(planEnd !== null ? [{ t: planEnd, label: `At ${clock(planEnd)}, when your plan ended`, s: true }] : []),
                { t: now, label: `Just now, at ${clock(now)}`, s: false },
              ].map((o) => (
                <UnstyledButton key={o.label} onClick={() => stopAt(o.t)} p="sm" style={{ borderRadius: 10, border: `1px solid var(--mantine-color-${o.s ? 'violet-4' : 'gray-3'})`, background: o.s ? 'var(--mantine-color-violet-0)' : 'white' }}>
                  <Text size="sm" fw={600} c={o.s ? 'violet.8' : 'dark'}>{o.label}</Text>
                  <Text size="xs" c="dimmed">{hintFor(o.t)}</Text>
                </UnstyledButton>
              ))}
              <Group gap="xs" align="flex-end" wrap="nowrap">
                <TimeInput label="At another time" value={custom} onChange={(e) => setCustom(e.currentTarget.value)} style={{ flex: 1 }} />
                <Button disabled={!parsed.ok} onClick={() => stopAt(parsed.t)}>Stop</Button>
              </Group>
              <Text size="11px" c="dimmed" mt={-4}>{parsed.ok ? hintFor(parsed.t) : `A time before ${clock(running.start)} counts as after midnight.`}</Text>
              <Button variant="subtle" color="gray" onClick={() => setSheet(false)}>Keep it running</Button>
            </Stack>
          </Paper>
        </Box>
      )}
      <Group justify="space-around" py={10} style={{ borderTop: '1px solid var(--mantine-color-gray-2)' }}>
        {[IconClock, IconCalendar, IconListCheck, IconChartBar].map((I, i) => <I key={i} size={22} color={i === 0 ? 'var(--mantine-color-violet-6)' : 'var(--mantine-color-gray-5)'} />)}
      </Group>
    </Box>
  );
}
