import { ActionIcon, Box, Button, Group, Loader, Paper, ScrollArea, Stack, Text, UnstyledButton } from '@mantine/core';
import { TimeInput } from '@mantine/dates';
import { useState } from 'react';
import { IconCalendar, IconChartBar, IconCircleCheckFilled, IconClock, IconListCheck, IconPlayerPlayFilled, IconPlayerStopFilled } from '@tabler/icons-react';
import { clock, CLIENT, DAY, dayOf, dayTotal, dur, findIssues, hm, hms, PROJECT, type Record } from './model';
import type { Actions } from './store';

export function Phone({ record, now, syncing, actions, onStopFromPhone, undo }: {
  record: Record; now: number; syncing: boolean; actions: Actions; onStopFromPhone: (id: string, t: number) => void; undo: () => void;
}) {
  const [sheet, setSheet] = useState(false);
  const [custom, setCustom] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const issues = findIssues(record, now);
  const running = record.entries.find((e) => e.end === null);
  const fromYesterday = running && running.start < DAY;
  const timerIssue = issues.find((i) => i.kind === 'timer');
  const planEnd = running ? Math.max(...record.plans.filter((p) => p.start <= running.start && p.end > running.start).map((p) => p.end), running.start + 30) : 0;
  const reviewed = issues.length === 0 && record.log.length > 0;
  const sundayNow = dayTotal(record, 0, now);
  const stopAt = (t: number) => {
    if (!running) return;
    const after = sundayNow - (now - running.start) + (t - running.start);
    onStopFromPhone(running.id, t);
    setSheet(false);
    setCustom('');
    setDone(`Stopped at ${clock(t)}. Yesterday went from ${hm(sundayNow)} to ${hm(after)}.`);
  };
  const cm = (() => { const [h, m] = custom.split(':').map(Number); return h * 60 + m; })();
  const customOk = !!running && Number.isFinite(cm) && cm > running.start && cm < DAY;
  const days = [1, 0].map((d) => ({ d, items: record.entries.filter((e) => dayOf(e.start) === d && e.end !== null).sort((a, b) => b.start - a.start) }));

  return (
    <Box w={360} h={740} style={{ borderRadius: 44, border: '10px solid #111', background: 'white', overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(0,0,0,.18)', flexShrink: 0 }}>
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
      <ScrollArea style={{ flex: 1 }} px="md">
        <Stack gap="sm" pb="md">
          {running ? (
            <Paper p="sm" radius="lg" style={{ background: fromYesterday ? 'var(--mantine-color-orange-0)' : 'var(--mantine-color-violet-0)', border: `1px solid var(--mantine-color-${fromYesterday ? 'orange-3' : 'violet-2'})` }}>
              <Group justify="space-between" wrap="nowrap">
                <div style={{ minWidth: 0 }}>
                  <Text size="sm" fw={600} truncate>{running.desc}</Text>
                  <Text size="xs" c="dimmed" truncate>{PROJECT} · {CLIENT}</Text>
                  <Text size="sm" fw={700} ff="monospace" c={fromYesterday ? 'orange.8' : 'dark'} mt={2}>{hms(now - running.start)}</Text>
                  {fromYesterday && <Text size="11px" c="orange.8">since yesterday {clock(running.start)}</Text>}
                </div>
                <ActionIcon size={40} radius="xl" color={fromYesterday ? 'orange' : 'red'} onClick={() => (fromYesterday ? setSheet(true) : actions.stopRunningNow(now))}>
                  <IconPlayerStopFilled size={16} />
                </ActionIcon>
              </Group>
            </Paper>
          ) : (
            <Paper p="sm" radius="lg" withBorder>
              <Group justify="space-between">
                <Text size="sm" c="dimmed">What are you working on?</Text>
                <ActionIcon size={36} radius="xl" color="violet" onClick={() => actions.startTimer(now)}><IconPlayerPlayFilled size={14} /></ActionIcon>
              </Group>
            </Paper>
          )}

          {done && (
            <Paper p="sm" radius="lg" style={{ background: 'var(--mantine-color-violet-0)' }}>
              <Text size="sm" fw={600}>{done}</Text>
              <Group gap="xs" mt={6}>
                <Button size="xs" variant="white" onClick={() => { undo(); setDone(null); }}>Undo</Button>
                <Button size="xs" variant="subtle" color="gray" onClick={() => setDone(null)}>OK</Button>
              </Group>
            </Paper>
          )}
          {timerIssue && timerIssue.kind === 'timer' && (
            <Paper p="sm" radius="lg" style={{ background: 'var(--mantine-color-orange-0)' }}>
              <Text size="sm" fw={600}>This timer kept running overnight</Text>
              <Text size="xs" c="dimmed" mt={2}>It started at {clock(timerIssue.entry.start)} yesterday. Your plan ended at {clock(planEnd)}.</Text>
              <Button size="xs" color="orange" mt="xs" fullWidth onClick={() => setSheet(true)}>Choose when you stopped</Button>
              <Text size="11px" c="dimmed" mt={6}>You can check the rest of yesterday on your laptop.</Text>
            </Paper>
          )}
          {!timerIssue && issues.length > 0 && (
            <Paper p="sm" radius="lg" style={{ background: 'var(--mantine-color-orange-0)' }}>
              <Text size="sm" fw={600}>Yesterday isn’t ready to bill yet</Text>
              <Text size="xs" c="dimmed" mt={2}>{issues.length === 1 ? 'One thing still needs' : `${issues.length} things still need`} a look. It’s quickest on your laptop.</Text>
            </Paper>
          )}
          {reviewed && (
            <Paper p="sm" radius="lg" style={{ background: 'var(--mantine-color-teal-0)' }}>
              <Group gap={8} wrap="nowrap">
                <IconCircleCheckFilled size={18} color="var(--mantine-color-teal-6)" />
                <Text size="sm" fw={600}>Yesterday was reviewed on your laptop</Text>
              </Group>
              <Text size="xs" c="dimmed" mt={2}>{hm(dayTotal(record, 0, now))} ready to bill for Northwind.</Text>
            </Paper>
          )}

          {days.map(({ d, items }) => (
            <Stack key={d} gap={6}>
              <Group justify="space-between" mt="xs">
                <Group gap={6}>
                  <Text fw={700} size="sm">{d === 1 ? 'Today' : 'Yesterday'}</Text>
                  {d === 0 && reviewed && <IconCircleCheckFilled size={14} color="var(--mantine-color-teal-6)" />}
                </Group>
                <Text fw={700} size="sm" c={d === 0 && issues.length ? 'orange.8' : 'dark'}>{hm(dayTotal(record, d, now))}</Text>
              </Group>
              {d === 1 && items.length === 0 && <Text size="xs" c="dimmed">Nothing finished yet today.</Text>}
              {items.map((e) => (
                <Paper key={e.id} p="sm" radius="md" withBorder>
                  <Group justify="space-between" wrap="nowrap">
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" fw={500} truncate>{e.desc}</Text>
                      <Text size="xs" c="dimmed">{clock(e.start)} to {clock(e.end!)}{e.billable ? '' : ', not billable'}</Text>
                    </div>
                    <Text size="sm" fw={600}>{hm(dur(e, now))}</Text>
                  </Group>
                </Paper>
              ))}
            </Stack>
          ))}
        </Stack>
      </ScrollArea>
      {sheet && running && (
        <Box style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.35)', display: 'flex', alignItems: 'flex-end', zIndex: 10 }} onClick={() => setSheet(false)}>
          <Paper p="md" radius="xl" w="100%" style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }} onClick={(e) => e.stopPropagation()}>
            <Text fw={700}>When did you stop?</Text>
            <Text size="xs" c="dimmed" mt={2} mb="sm">{running.desc} started at {clock(running.start)} yesterday.</Text>
            <Stack gap={8}>
              {[
                { t: planEnd, label: `At ${clock(planEnd)}, when your plan ended`, s: true },
                { t: now, label: `Just now, at ${clock(now)}`, s: false },
              ].map((o) => (
                <UnstyledButton key={o.label} onClick={() => stopAt(o.t)} p="sm" style={{ borderRadius: 10, border: `1px solid var(--mantine-color-${o.s ? 'violet-4' : 'gray-3'})`, background: o.s ? 'var(--mantine-color-violet-0)' : 'white' }}>
                  <Text size="sm" fw={600} c={o.s ? 'violet.8' : 'dark'}>{o.label}</Text>
                  <Text size="xs" c="dimmed">Yesterday becomes {hm(sundayNow - (now - running.start) + (o.t - running.start))}</Text>
                </UnstyledButton>
              ))}
              <Group gap="xs" align="flex-end" wrap="nowrap">
                <TimeInput label="At another time" value={custom} onChange={(e) => setCustom(e.currentTarget.value)} style={{ flex: 1 }} />
                <Button disabled={!customOk} onClick={() => stopAt(cm)}>Stop</Button>
              </Group>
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
