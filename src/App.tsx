import { Box, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { clock, dayTotal, findIssues, type Record } from './model';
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
  const startSnapshot = useRef<Record | null>(null);
  const [before, setBefore] = useState(0);
  const active = issues.find((i) => i.key === activeKey) ?? issues[0] ?? null;

  const openReview = (key?: string) => {
    if (!startSnapshot.current || record.log.length === 0) {
      startSnapshot.current = structuredClone(record);
      setBefore(dayTotal(record, 0, now));
    }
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

  const doReset = () => { reset(); setReviewOpen(false); setActiveKey(null); startSnapshot.current = null; };

  return (
    <Stack h="100vh" gap={0} style={{ background: 'var(--mantine-color-gray-1)' }}>
      <Group justify="space-between" px="xl" py="sm">
        <Text size="sm" c="dimmed">Monday 21 December, {clock(now)}. The freelancer opens the app on the laptop. The phone in their pocket reads the same record.</Text>
        <Button size="xs" variant="default" leftSection={<IconRefresh size={14} />} onClick={doReset}>Start over</Button>
      </Group>
      <Group align="center" gap="xl" px="xl" pb="xl" wrap="nowrap" style={{ flex: 1, minHeight: 0 }}>
        <Paper radius="lg" shadow="md" style={{ flex: 1, height: '100%', overflow: 'hidden', minWidth: 900 }}>
          <Box h={30} px="sm" style={{ background: 'var(--mantine-color-gray-2)', display: 'flex', alignItems: 'center', gap: 6 }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((c) => <Box key={c} w={10} h={10} style={{ borderRadius: 5, background: c }} />)}
          </Box>
          <Box style={{ height: 'calc(100% - 30px)' }}>
            <Web record={record} now={now} issues={issues} reviewOpen={reviewOpen} openReview={openReview} closeReview={() => setReviewOpen(false)}
              active={active} setActive={setActiveKey} actions={actions} before={before} undo={undo} canUndo={canUndo && record.log.length > 0}
              undoAll={() => { if (startSnapshot.current) restore(startSnapshot.current); }} />
          </Box>
        </Paper>
        <Phone record={phoneRecord} now={now} syncing={syncing} actions={actions}
          onStopFromPhone={(id, t) => actions.stopTimerAt(id, t, `Stopped the timer at ${clock(t)} from your phone`)} undo={undo} />
      </Group>
    </Stack>
  );
}
