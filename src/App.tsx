import { Box, Button, Group, Paper, SegmentedControl, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconRefresh } from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import { clock, dayTotal, findIssues, initialRecord, MORNING } from './model';
import { Phone } from './Phone';
import { makeActions, useNow, useRecord } from './store';
import { Web } from './Web';

export default function App() {
  const now = useNow();
  const { record, change, undo, canUndo, reset, restore } = useRecord();
  const actions = useMemo(() => makeActions(change), [change]);
  const issues = findIssues(record, now);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  // What yesterday showed when the freelancer opened the app this morning
  const before = useMemo(() => dayTotal(initialRecord(), 0, MORNING), []);
  const active = issues.find((i) => i.key === activeKey) ?? issues[0] ?? null;

  const openReview = (key?: string) => {
    setActiveKey(key ?? null);
    setReviewOpen(true);
  };

  // The phone reads the same record, a moment later, like a real sync
  const [phoneRecord, setPhoneRecord] = useState(record);
  const [syncing, setSyncing] = useState(false);
  useEffect(() => {
    if (phoneRecord === record) return;
    setSyncing(true);
    const t = setTimeout(() => { setPhoneRecord(record); setSyncing(false); }, 900);
    return () => clearTimeout(t);
  }, [record]);

  // On a narrow screen, such as a reviewer's phone, show one device at a time
  const narrow = useMediaQuery('(max-width: 1180px)');
  const [view, setView] = useState<'laptop' | 'phone'>('laptop');

  const doReset = () => { reset(); setReviewOpen(false); setActiveKey(null); };

  const web = (
    <Paper radius="lg" shadow="md" style={{ flex: 1, height: '100%', overflow: 'hidden', minWidth: 820 }}>
      <Box h={30} px="sm" style={{ background: 'var(--mantine-color-gray-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => <Box key={c} w={10} h={10} style={{ borderRadius: 5, background: c }} />)}
      </Box>
      <Box style={{ height: 'calc(100% - 30px)' }}>
        <Web record={record} now={now} issues={issues} reviewOpen={reviewOpen} openReview={openReview} closeReview={() => setReviewOpen(false)}
          active={active} setActive={setActiveKey} actions={actions} before={before} undo={undo} canUndo={canUndo && record.log.length > 0}
          undoAll={() => restore(initialRecord())} />
      </Box>
    </Paper>
  );
  const phone = (
    <Phone record={phoneRecord} now={now} syncing={syncing} actions={actions}
      onStopFromPhone={(id, t, label) => actions.stopTimerAt(id, t, label)} />
  );

  return (
    <Stack h="100vh" gap={0} style={{ background: 'var(--mantine-color-gray-1)' }}>
      <Group justify="space-between" px="lg" py="sm" wrap="nowrap" gap="sm">
        {narrow ? (
          <SegmentedControl size="xs" value={view} onChange={(v) => setView(v as 'laptop' | 'phone')} data={[{ value: 'laptop', label: 'Laptop' }, { value: 'phone', label: 'Phone' }]} />
        ) : (
          <Text size="sm" c="dimmed">Monday 21 December, {clock(now)}. The freelancer opens the app on the laptop. The phone in their pocket reads the same record.</Text>
        )}
        <Group gap="xs" wrap="nowrap">
          <Button size="xs" variant="subtle" color="gray" component="a" href="https://github.com/lukaszpyrzynski/toggl-review#readme" target="_blank" rel="noreferrer">{narrow ? 'About' : 'About this prototype'}</Button>
          <Button size="xs" variant="default" leftSection={<IconRefresh size={14} />} onClick={doReset}>Start over</Button>
        </Group>
      </Group>
      {narrow ? (
        <Box px="sm" pb="sm" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
          <Text size="xs" c="dimmed" mb="xs">Best on a laptop screen. Both devices read the same record, so switch between them to see changes carry over.</Text>
          {view === 'laptop' ? <Box h="calc(100% - 30px)" style={{ minWidth: 980, display: 'flex' }}>{web}</Box> : <Group justify="center">{phone}</Group>}
        </Box>
      ) : (
        <Group align="center" gap="lg" px="lg" pb="lg" wrap="nowrap" style={{ flex: 1, minHeight: 0 }}>
          {web}
          {phone}
        </Group>
      )}
    </Stack>
  );
}
