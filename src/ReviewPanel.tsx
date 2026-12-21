import { ActionIcon, Box, Button, Divider, Group, Paper, ScrollArea, Stack, Switch, Text, TextInput, ThemeIcon, UnstyledButton } from '@mantine/core';
import { TimeInput } from '@mantine/dates';
import { IconArrowBackUp, IconCheck, IconCircleCheckFilled, IconX } from '@tabler/icons-react';
import { useEffect, useState, type ReactNode } from 'react';
import { clock, DAY, dayTotal, hm, money, parseStop, planEndFor, PROJECT, totalsIf, whenLabel, type Issue, type Record } from './model';
import type { Actions } from './store';

function Option({ children, hint, suggested, onClick }: { children: ReactNode; hint?: string; suggested?: boolean; onClick: () => void }) {
  return (
    <UnstyledButton onClick={onClick} p="sm" style={{
      borderRadius: 8, border: `1px solid var(--mantine-color-${suggested ? 'violet-4' : 'gray-3'})`,
      background: suggested ? 'var(--mantine-color-violet-0)' : 'white', width: '100%',
    }}>
      <Text size="sm" fw={suggested ? 600 : 500} c={suggested ? 'violet.8' : 'dark'}>{children}</Text>
      {(hint || suggested) && (
        <Text size="xs" c="dimmed" mt={2}>
          {suggested && <Text span inherit fw={600} c="violet.7">Suggested. </Text>}
          {hint}
        </Text>
      )}
    </UnstyledButton>
  );
}

function TimerIssue({ issue, record, now, actions }: { issue: Extract<Issue, { kind: 'timer' }>; record: Record; now: number; actions: Actions }) {
  const e = issue.entry;
  const planEnd = planEndFor(record, e.start);
  const [custom, setCustom] = useState(false);
  const [val, setVal] = useState(clock(planEnd ?? e.start + 60));
  const { t, ok } = parseStop(val, e.start, now);
  const hint = (end: number) => {
    const x = totalsIf(record, e.id, end, now);
    return end >= DAY ? `Yesterday becomes ${hm(x.yesterday)}, and ${hm(x.today)} lands on today` : `Yesterday goes down to ${hm(x.yesterday)}`;
  };
  const stop = (end: number) => actions.stopTimerAt(e.id, end, `Stopped ${e.desc} at ${whenLabel(end)}`);
  const from = e.source === 'phone' ? ' on your phone' : '';
  // Calls run over, so the plan is a starting point and later times are one click away
  const base = planEnd ?? e.start;
  const quick = [30, 60, 90].map((m) => base + m).filter((x) => x < now);
  return (
    <Stack gap="sm">
      <Text fw={600}>Your timer kept running overnight</Text>
      <Text size="sm" c="dimmed">{e.desc} started{from} at {clock(e.start)} yesterday and it’s still running. When did you actually stop?</Text>
      {planEnd !== null && (
        <Option suggested hint={`Your plan for this block ended then. ${hint(planEnd)}`} onClick={() => stop(planEnd)}>
          At {clock(planEnd)}, when your plan ended
        </Option>
      )}
      <Paper withBorder p="sm" radius="md">
        <Text size="sm" fw={500}>{planEnd !== null ? 'Did it run over?' : 'Pick when it ended'}</Text>
        <Group gap={6} mt={8}>
          {quick.map((x) => (
            <Button key={x} size="xs" variant="default" onClick={() => stop(x)}>{clock(x)}</Button>
          ))}
          <Button size="xs" variant={custom ? 'default' : 'subtle'} color="violet.8" onClick={() => setCustom(true)}>Other time</Button>
        </Group>
        {custom && (
          <>
            <Group align="flex-end" gap="xs" wrap="nowrap" mt="sm">
              <TimeInput label="Stopped at" value={val} onChange={(ev) => setVal(ev.currentTarget.value)} style={{ flex: 1 }} autoFocus
                error={!ok && val ? `Between ${clock(e.start)} yesterday and now` : undefined} />
              <Button disabled={!ok} onClick={() => stop(t)}>Stop</Button>
            </Group>
            {ok && <Text size="xs" c="dimmed" mt={6}>{hint(t)}</Text>}
            <Text size="xs" c="dimmed" mt={4}>A time before {clock(e.start)} counts as after midnight.</Text>
          </>
        )}
      </Paper>
    </Stack>
  );
}

function GapIssue({ issue, record, actions }: { issue: Extract<Issue, { kind: 'gap' }>; record: Record; actions: Actions }) {
  const plan = record.plans.find((p) => p.start <= issue.start && p.end > issue.start);
  const [other, setOther] = useState(false);
  const [desc, setDesc] = useState('');
  const [billable, setBillable] = useState(true);
  const range = `${clock(issue.start)} to ${clock(issue.end)}`;
  const len = issue.end - issue.start;
  return (
    <Stack gap="sm">
      <Text fw={600}>{hm(len).replace(' 00m', '')} with nothing logged</Text>
      <Text size="sm" c="dimmed">You planned {plan?.title ?? 'work'} from {range}, but there’s no log for it. What happened?</Text>
      <Option suggested hint={`Adds ${hm(len)} to yesterday, billable`} onClick={() => actions.logGap(issue.start, issue.end, plan?.title ?? PROJECT, true, `Logged ${range} as ${plan?.title ?? 'planned'}`)}>
        I worked on it as planned
      </Option>
      <Option hint="Nothing gets added" onClick={() => actions.dismissGap(issue.key, `Marked ${range} as not working`)}>I wasn’t working</Option>
      {!other ? (
        <Option onClick={() => setOther(true)}>I did something else</Option>
      ) : (
        <Paper withBorder p="sm" radius="md">
          <Stack gap="xs">
            <TextInput label="What did you do?" placeholder="e.g. Admin, emails" value={desc} onChange={(e) => setDesc(e.currentTarget.value)} autoFocus />
            <Switch label="Billable to Northwind" checked={billable} onChange={(e) => setBillable(e.currentTarget.checked)} />
            <Button disabled={!desc.trim()} onClick={() => actions.logGap(issue.start, issue.end, desc.trim(), billable, `Logged ${range} as ${desc.trim()}`)}>Log {range}</Button>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}

function OverlapIssue({ issue, actions }: { issue: Extract<Issue, { kind: 'overlap' }>; actions: Actions }) {
  const { a, b } = issue;
  const len = issue.end - issue.start;
  return (
    <Stack gap="sm">
      <Text fw={600}>Two logs overlap by {len} minutes</Text>
      <Text size="sm" c="dimmed">{a.desc} and {b.desc} both cover {clock(issue.start)} to {clock(issue.end)}, so those minutes are counted twice.</Text>
      <Option hint={`${b.desc} keeps those ${len} minutes`} onClick={() => actions.trimOverlap(a.id, b.id, 'endFirst', `Ended ${a.desc} at ${clock(b.start)}`)}>
        End {a.desc} at {clock(b.start)}
      </Option>
      <Option hint={`${a.desc} keeps those ${len} minutes`} onClick={() => actions.trimOverlap(a.id, b.id, 'startSecond', `Started ${b.desc} at ${clock(a.end!)}`)}>
        Start {b.desc} at {clock(a.end!)}
      </Option>
    </Stack>
  );
}

const titleOf = (i: Issue) =>
  i.kind === 'timer' ? 'Timer left running overnight' : i.kind === 'gap' ? `${clock(i.start)} to ${clock(i.end)} not logged` : `Logs overlap by ${i.end - i.start} min`;

export function ReviewPanel({ record, before, now, issues, active, setActive, actions, onClose, undo, canUndo, onUndoAll, onStartToday }: {
  record: Record; before: number; now: number; issues: Issue[]; active: Issue | null; setActive: (k: string) => void;
  actions: Actions; onClose: () => void; undo: () => void; canUndo: boolean; onUndoAll: () => void; onStartToday: () => void;
}) {
  const total = dayTotal(record, 0, now);
  const done = issues.length === 0;
  const [pulse, setPulse] = useState(false);
  useEffect(() => { setPulse(true); const t = setTimeout(() => setPulse(false), 500); return () => clearTimeout(t); }, [Math.round(total)]);

  return (
    <Paper w={360} radius={0} style={{ borderLeft: '1px solid var(--mantine-color-gray-3)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      <Group justify="space-between" px="md" h={52} style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
        <div><Text fw={700} lh={1.2}>Review yesterday</Text><Text size="xs" c="dimmed">Sunday 20 December</Text></div>
        <ActionIcon variant="subtle" color="gray" onClick={onClose} aria-label="Close"><IconX size={18} /></ActionIcon>
      </Group>
      <Box px="md" py="md" style={{ borderBottom: '1px solid var(--mantine-color-gray-2)', background: done ? 'var(--mantine-color-teal-0)' : 'var(--mantine-color-gray-0)' }}>
        <Text size="xs" c="dimmed">Billable yesterday</Text>
        <Group gap="xs" align="baseline">
          <Text fz={28} fw={700} style={{ transition: 'color .3s', color: pulse ? 'var(--mantine-color-violet-6)' : undefined }}>{hm(total)}</Text>
          <Text fw={600} c="dimmed">{money(total)}</Text>
        </Group>
        {!done && <Text size="xs" c="dimmed">{Math.round(before) !== Math.round(total) ? `It showed ${hm(before)} (${money(before)}) this morning` : `Against ${hm(record.plans.reduce((x, p) => x + p.end - p.start, 0))} planned`}</Text>}
      </Box>
      <ScrollArea style={{ flex: 1 }} viewportProps={{ tabIndex: 0 }}>
        {done ? (
          <Stack p="md" gap="md">
            <ThemeIcon size={44} radius="xl" color="teal"><IconCheck /></ThemeIcon>
            <div>
              <Text fw={700} fz="lg">Yesterday is ready to bill</Text>
              <Text size="sm" c="dimmed" mt={4}>{hm(total)} for Northwind Studio at $60 an hour.</Text>
            </div>
            <Stack gap={6}>
              {record.log.map((l, i) => (
                <Group key={i} gap={8} wrap="nowrap" align="flex-start">
                  <IconCircleCheckFilled size={16} color="var(--mantine-color-teal-6)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <Text size="sm">{l}</Text>
                </Group>
              ))}
            </Stack>
            <Paper p="md" radius="md" style={{ background: 'var(--mantine-color-violet-0)', border: '1px solid var(--mantine-color-violet-2)' }}>
              <Text size="sm" fw={700} c="violet.9">Catch it earlier next time</Text>
              <Text size="sm" mt={4}>Your phone can ask whether you’re still working when a timer runs an hour past your plan.</Text>
              <Switch mt="sm" label="Ask me on my phone" checked={record.remindPastPlan} onChange={(e) => actions.setRemind(e.currentTarget.checked)} />
            </Paper>
            <Divider />
            <Text size="sm" c="dimmed">Ready for today? Your Northwind plan starts again whenever you are.</Text>
            <Button onClick={onStartToday}>Start today’s timer</Button>
            <Group gap="xs">
              <Button variant="subtle" color="gray" size="xs" onClick={onClose}>Close</Button>
              <Button variant="subtle" color="gray" size="xs" leftSection={<IconArrowBackUp size={14} />} onClick={onUndoAll}>Undo all changes</Button>
            </Group>
          </Stack>
        ) : (
          <Stack p="md" gap="sm">
            <Text size="sm" c="dimmed">{record.log.length ? `${record.log.length} of ${record.log.length + issues.length} done` : `${issues.length} things to check, the biggest first`}</Text>
            {record.log.map((l, i) => (
              <Group key={'d' + i} gap={10} wrap="nowrap" align="flex-start" px={4}>
                <IconCircleCheckFilled size={16} color="var(--mantine-color-teal-6)" style={{ flexShrink: 0, marginTop: 2 }} />
                <Text size="sm" c="dimmed">{l}</Text>
              </Group>
            ))}
            {issues.map((i) =>
              active?.key === i.key ? (
                <Paper key={i.key} withBorder radius="md" p="md" style={{ borderColor: 'var(--mantine-color-violet-3)' }}>
                  {i.kind === 'timer' && <TimerIssue issue={i} record={record} now={now} actions={actions} />}
                  {i.kind === 'gap' && <GapIssue key={i.key} issue={i} record={record} actions={actions} />}
                  {i.kind === 'overlap' && <OverlapIssue issue={i} actions={actions} />}
                </Paper>
              ) : (
                <UnstyledButton key={i.key} onClick={() => setActive(i.key)} px={4} py={4} style={{ borderRadius: 6 }}>
                  <Group gap={10} wrap="nowrap">
                    <Box w={16} h={16} style={{ borderRadius: 8, border: '2px solid var(--mantine-color-orange-5)', flexShrink: 0 }} />
                    <Text size="sm">{titleOf(i)}</Text>
                  </Group>
                </UnstyledButton>
              ),
            )}
            {canUndo && (
              <Button variant="subtle" color="gray" size="xs" leftSection={<IconArrowBackUp size={14} />} onClick={undo} style={{ alignSelf: 'flex-start' }}>
                Undo last change
              </Button>
            )}
          </Stack>
        )}
      </ScrollArea>
    </Paper>
  );
}
