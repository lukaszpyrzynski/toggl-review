import { ActionIcon, Badge, Box, Button, Group, NavLink, Paper, Stack, Text, TextInput, Tooltip } from '@mantine/core';
import { IconCalendar, IconChartBar, IconClock, IconFolder, IconPlayerPlayFilled, IconPlayerStopFilled, IconUsers } from '@tabler/icons-react';
import { useState } from 'react';
import { Calendar } from './Calendar';
import { clock, CLIENT, DAY, dayTotal, hm, hms, PROJECT, type Issue, type Record } from './model';
import { ReviewPanel } from './ReviewPanel';
import type { Actions } from './store';

export function Web(p: {
  record: Record; now: number; issues: Issue[]; reviewOpen: boolean; openReview: (key?: string) => void; closeReview: () => void;
  active: Issue | null; setActive: (k: string) => void; actions: Actions; before: number; undo: () => void; canUndo: boolean; undoAll: () => void;
}) {
  const { record, now, issues } = p;
  const running = record.entries.find((e) => e.end === null);
  const fromYesterday = running && running.start < DAY;
  const sunday = dayTotal(record, 0, now);
  const planned = record.plans.reduce((s, x) => s + x.end - x.start, 0);
  const [draft, setDraft] = useState('');
  const start = () => { p.actions.startTimer(now, draft); setDraft(''); };

  return (
    <Box style={{ display: 'flex', height: '100%', background: 'white' }}>
      <Stack w={196} p="sm" gap={2} style={{ background: 'var(--mantine-color-gray-0)', borderRight: '1px solid var(--mantine-color-gray-2)', flexShrink: 0 }}>
        <Text fw={800} fz="lg" px="sm" py="xs" c="violet.7">Tracker</Text>
        <NavLink label="Timer" leftSection={<IconClock size={16} />} active variant="light" color="violet" style={{ cursor: "default" }} />
        <NavLink label="Calendar" leftSection={<IconCalendar size={16} />} style={{ cursor: "default" }} />
        <NavLink label="Reports" leftSection={<IconChartBar size={16} />} style={{ cursor: "default" }} />
        <NavLink label="Projects" leftSection={<IconFolder size={16} />} style={{ cursor: "default" }} />
        <NavLink label="Clients" leftSection={<IconUsers size={16} />} style={{ cursor: "default" }} />
      </Stack>
      <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Group h={60} px="md" gap="sm" wrap="nowrap" style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
          {running ? (
            <>
              <Group gap="sm" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                <Text fw={600} style={{ flexShrink: 0 }}>{running.desc}</Text>
                <Badge variant="light" color="violet" size="lg" radius="sm" style={{ minWidth: 0, maxWidth: '100%' }}>{PROJECT} · {CLIENT}</Badge>
              </Group>
              <Stack gap={0} align="flex-end">
                <Text fw={700} className="tnum" c={fromYesterday ? 'orange.8' : 'dark'}>{hms(now - running.start)}</Text>
                {fromYesterday && <Text size="11px" c="orange.8" fw={500}>Since yesterday {clock(running.start)}{running.source === 'phone' ? ', started on your phone' : ''}</Text>}
              </Stack>
              <Tooltip label={fromYesterday ? 'This timer started yesterday. Choose when you stopped.' : 'Stop timer'}>
                <ActionIcon size={40} radius="xl" color={fromYesterday ? 'orange' : 'red'}
                  onClick={() => (fromYesterday ? p.openReview('timer-' + running.id) : p.actions.stopRunningNow(now))}>
                  <IconPlayerStopFilled size={18} />
                </ActionIcon>
              </Tooltip>
            </>
          ) : (
            <>
              <TextInput placeholder="What are you working on?" variant="unstyled" style={{ flex: 1 }} value={draft} onChange={(e) => setDraft(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && start()} />
              <Text fw={700} className="tnum" c="dimmed">0:00:00</Text>
              <ActionIcon size={40} radius="xl" color="violet" onClick={start} aria-label="Start timer"><IconPlayerPlayFilled size={18} /></ActionIcon>
            </>
          )}
        </Group>
        {!p.reviewOpen && issues.length > 0 && (
          <Paper m="md" mb={0} px="lg" py="md" radius="md" style={{ background: 'var(--mantine-color-orange-0)', border: '1px solid var(--mantine-color-orange-2)' }}>
            <Group justify="space-between" align="center" wrap="nowrap" gap="lg">
              <Stack gap={4} style={{ minWidth: 0 }}>
                <Text fw={700} c="orange.9">Yesterday doesn’t add up yet</Text>
                <Text size="sm" c="dark.5">
                  It shows {hm(sunday)} for Northwind against {hm(planned)} planned. {issues.length === 1 ? 'One thing needs' : `${issues.length} things need`} a look before you bill it.
                </Text>
              </Stack>
              <Button color="orange" onClick={() => p.openReview()} style={{ flexShrink: 0 }}>Review yesterday</Button>
            </Group>
          </Paper>
        )}
        {!p.reviewOpen && issues.length === 0 && record.log.length > 0 && (
          <Paper m="md" mb={0} px="lg" py="md" radius="md" style={{ background: 'var(--mantine-color-teal-0)', border: '1px solid var(--mantine-color-teal-2)' }}>
            <Stack gap={4}>
              <Text fw={700} c="teal.9">Yesterday is ready to bill</Text>
              <Text size="sm" c="dark.5">{hm(sunday)} for Northwind Studio. Your phone shows the same record.</Text>
            </Stack>
          </Paper>
        )}
        <Box style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <Calendar record={record} now={now} issues={issues} active={p.reviewOpen ? p.active : null} onPick={(i) => p.openReview(i.key)} focus={p.reviewOpen} />
          {p.reviewOpen && (
            <ReviewPanel record={record} before={p.before} now={now} issues={issues} active={p.active} setActive={p.setActive}
              actions={p.actions} onClose={p.closeReview} undo={p.undo} canUndo={p.canUndo} onUndoAll={p.undoAll}
              onStartToday={() => { p.actions.startTimer(now); p.closeReview(); }} />
          )}
        </Box>
      </Box>
    </Box>
  );
}
