import { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, PaperButton, Sheet, SheetTitle, handFont, ocean } from '@/design-system';
import { toLocalIsoDate, pickToday, daysLeft } from '@/features/exams/domain';
import { useExamsStore } from '@/features/exams/store';
import {
  FIFTY_TEN,
  NINETY_FIFTEEN,
  POMODORO,
  remainingInPhase,
  type TimerConfig,
} from '@/features/focus/domain';
import { useFocusStore } from '@/features/focus/store';
import { pipStageForLevel, levelForXp, useWorldStore } from '@/features/world';
import { HudRow } from '@/features/world/ui/HudRow';
import { OceanBackground, PipImage } from '@/features/world/ui/Art';

const PRESETS: { key: string; label: string; config: TimerConfig }[] = [
  { key: 'pomodoro', label: '25 / 5', config: POMODORO },
  { key: 'fifty', label: '50 / 10', config: FIFTY_TEN },
  { key: 'ninety', label: '90 / 15', config: NINETY_FIFTEEN },
  ...(__DEV__
    ? [
        {
          key: 'dev',
          label: '1 min (dev)',
          config: { ...POMODORO, focusMs: 60_000, shortBreakMs: 30_000 },
        },
      ]
    : []),
];

function format(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function FocusTab() {
  const insets = useSafeAreaInsets();
  const timer = useFocusStore((s) => s.timer);
  const subjectId = useFocusStore((s) => s.subjectId);
  const lastReward = useFocusStore((s) => s.lastReward);
  const dispatch = useFocusStore((s) => s.dispatch);
  const setSubject = useFocusStore((s) => s.setSubject);
  const clearReward = useFocusStore((s) => s.clearReward);
  const exams = useExamsStore((s) => s.exams);
  const xp = useWorldStore((s) => s.xp);
  const [presetKey, setPresetKey] = useState('pomodoro');
  const [now, setNow] = useState(() => Date.now());

  const today = toLocalIsoDate(new Date(now));
  const upcoming = useMemo(() => exams.filter((e) => daysLeft(e, today) >= 0), [exams, today]);
  const pick = useMemo(() => pickToday(exams, today), [exams, today]);
  const subject = upcoming.find((e) => e.id === subjectId) ?? null;

  // Tick once a second while a phase runs, and re-check the clock when the app returns.
  useEffect(() => {
    if (timer.status !== 'running') return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      dispatch({ type: 'tick', now: t });
    }, 1000);
    return () => clearInterval(id);
  }, [timer.status, dispatch]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const t = Date.now();
        setNow(t);
        dispatch({ type: 'tick', now: t });
      }
    });
    return () => sub.remove();
  }, [dispatch]);

  const stage = pipStageForLevel(levelForXp(xp));
  const act = (type: 'pause' | 'resume' | 'advance' | 'stop') =>
    dispatch({ type, now: Date.now() });
  const start = () => {
    clearReward();
    const preset = PRESETS.find((p) => p.key === presetKey) ?? PRESETS[0]!;
    dispatch({ type: 'start', now: Date.now(), config: preset.config });
  };

  const idle = timer.status === 'idle';
  const label = idle ? 'Ready' : timer.phase === 'focus' ? 'Focus' : 'Break';

  return (
    <OceanBackground>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 20,
          paddingBottom: 130,
          gap: 14,
        }}
      >
        <HudRow />
        <View style={{ alignItems: 'center' }}>
          <PipImage stage={stage} width={150} />
        </View>

        <Sheet style={{ alignItems: 'center', gap: 10 }}>
          <Text style={styles.phase}>
            {label}
            {!idle && timer.phase === 'focus' ? ` · round ${timer.cycle}` : ''}
          </Text>
          <Text accessibilityLabel="Time left" style={styles.time}>
            {idle
              ? format(PRESETS.find((p) => p.key === presetKey)!.config.focusMs)
              : format(remainingInPhase(timer, now))}
          </Text>

          {idle ? (
            <>
              <Chips
                items={PRESETS.map((p) => ({ key: p.key, label: p.label }))}
                selected={presetKey}
                onSelect={setPresetKey}
              />
              <Body bold>Studying</Body>
              <Chips
                items={[
                  { key: '', label: 'Free study' },
                  ...upcoming.map((e) => ({ key: e.id, label: e.subject })),
                ]}
                selected={subject?.id ?? ''}
                onSelect={(k) => setSubject(k || null)}
              />
              {pick && !subject ? (
                <Body>
                  Pip suggests <Body bold>{pick.exam.subject}</Body> today ({pick.daysLeft} days to
                  the exam).
                </Body>
              ) : null}
              <PaperButton label="Start focus" onPress={start} />
            </>
          ) : null}

          {timer.status === 'running' ? (
            <View style={styles.row}>
              <PaperButton label="Pause" tone="cream" small onPress={() => act('pause')} />
              <PaperButton label="Give up" tone="cream" small onPress={() => act('stop')} />
            </View>
          ) : null}
          {timer.status === 'paused' ? (
            <View style={styles.row}>
              <PaperButton label="Resume" small onPress={() => act('resume')} />
              <PaperButton label="Give up" tone="cream" small onPress={() => act('stop')} />
            </View>
          ) : null}
          {timer.status === 'phaseDone' ? (
            <>
              <Text style={styles.phase}>
                {timer.phase === 'focus' ? 'Session complete!' : 'Break is over'}
              </Text>
              {timer.phase === 'focus' && lastReward ? (
                <Body bold>
                  +{lastReward.coins} coins · +{lastReward.xp} XP
                </Body>
              ) : null}
              <View style={styles.row}>
                <PaperButton
                  label={timer.phase === 'focus' ? 'Take a break' : 'Next focus'}
                  small
                  onPress={() => act('advance')}
                />
                <PaperButton label="I'm done" tone="cream" small onPress={() => act('stop')} />
              </View>
            </>
          ) : null}
          {timer.status !== 'idle' && timer.status !== 'phaseDone' && timer.phase === 'focus' ? (
            <Body>
              {subject ? `Studying ${subject.subject}. ` : ''}Coins arrive when the session
              finishes.
            </Body>
          ) : null}
        </Sheet>

        {idle && lastReward ? (
          <Sheet>
            <SheetTitle>Nice work</SheetTitle>
            <Body>
              You earned {lastReward.coins} coins and {lastReward.xp} XP. Spend coins on your ship.
            </Body>
          </Sheet>
        ) : null}
      </ScrollView>
    </OceanBackground>
  );
}

function Chips({
  items,
  selected,
  onSelect,
}: {
  items: { key: string; label: string }[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  return (
    <View style={styles.chips}>
      {items.map((item) => {
        const on = item.key === selected;
        return (
          <Pressable
            key={item.key || 'free'}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(item.key)}
            style={[styles.chip, on && styles.chipOn]}
          >
            <Text style={[styles.chipText, on && { color: '#fff' }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  phase: { fontFamily: handFont, fontSize: 26, color: ocean.ink },
  time: {
    fontSize: 76,
    fontWeight: '800',
    color: ocean.ink,
    fontVariant: ['tabular-nums'],
    lineHeight: 84,
  },
  row: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  chip: {
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: ocean.creamDeep,
  },
  chipOn: { backgroundColor: ocean.ink, borderColor: ocean.ink },
  chipText: { fontWeight: '800', color: ocean.ink, fontSize: 14 },
});
