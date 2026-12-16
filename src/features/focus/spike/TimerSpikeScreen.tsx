import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, Share, View } from 'react-native';

import { AppText, Button, Card, Screen, spacing } from '@/design-system';
import { useLatest } from '@/shared/useLatest';

import {
  IDLE,
  reduceTimer,
  remainingInPhase,
  type ActiveTimer,
  type TimerConfig,
  type TimerEvent,
  type TimerState,
} from '../domain';

/**
 * SPIKE CODE — dev-only harness for Phase 0 spike (c): does a timestamp-based timer plus a
 * scheduled local notification stay accurate while the app is backgrounded or the screen is locked?
 *
 * What it can and cannot measure (see docs/spikes/README.md):
 * - Foreground receipt: `Notifications.addNotificationReceivedListener` logs delivery drift.
 * - Tapped from the tray (also works after backgrounding): the response listener logs
 *   `notification.date` (ms epoch) against the instant it was scheduled for.
 * - Timer correctness: when the app returns to the foreground the reducer is ticked, and the
 *   phase end it derives is compared with the scheduled instant (expected difference: 0 ms).
 * - Not measurable from inside the app: whether the OS showed the banner on time while the app
 *   was suspended. The tester reads the tray timestamp / notes the wall-clock time.
 */

const CHANNEL_ID = 'focus';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const LENGTHS = [
  { label: '1 min', focusMs: 60_000 },
  { label: '5 min', focusMs: 5 * 60_000 },
  { label: '25 min', focusMs: 25 * 60_000 },
] as const;

function configFor(focusMs: number): TimerConfig {
  return { focusMs, shortBreakMs: 30_000, longBreakMs: 30_000, cyclesBeforeLongBreak: 4 };
}

function clock(ms: number): string {
  const d = new Date(ms);
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

function mmss(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

type Scheduled = { id: string; at: number };

export function TimerSpikeScreen() {
  const [timer, setTimer] = useState<TimerState>(IDLE);
  const [now, setNow] = useState(() => Date.now());
  const [lengthIdx, setLengthIdx] = useState(0);
  const [alarmClock, setAlarmClock] = useState(false);
  const [permission, setPermission] = useState('unknown');
  const [lines, setLines] = useState<string[]>([]);
  // Source of truth for handlers and listeners; `timer` state only drives rendering.
  const timerRef = useRef<TimerState>(IDLE);
  const scheduledRef = useRef<Scheduled | null>(null);

  const log = (message: string) =>
    setLines((prev) => [...prev, `${clock(Date.now())}  ${message}`].slice(-200));

  const apply = async (event: TimerEvent) => {
    const before = timerRef.current;
    const next = reduceTimer(before, event);
    timerRef.current = next;
    setTimer(next);

    const statusChanged = before.status !== next.status;
    if (event.type !== 'tick' || statusChanged) {
      log(
        `${event.type} → ${next.status}${next.status === 'idle' ? '' : ` (${next.phase} #${next.cycle})`}`,
      );
    }

    // The phase end derived from timestamps vs the instant the notification was scheduled for.
    const target = scheduledRef.current?.at;
    if (
      target !== undefined &&
      before.status === 'running' &&
      next.status === 'phaseDone' &&
      next.phaseEndedAt !== null
    ) {
      log(`timer phase end − scheduled instant = ${next.phaseEndedAt - target} ms (expected 0)`);
    }

    // Ticks never touch the notification: the schedule (and its record, which the listeners
    // compare against) stays until the user acts.
    if (event.type !== 'tick') await syncNotification(next, event.now);
  };

  const syncNotification = async (next: TimerState, at: number) => {
    const previous = scheduledRef.current;
    if (previous) {
      scheduledRef.current = null;
      await Notifications.cancelScheduledNotificationAsync(previous.id);
    }
    if (next.status !== 'running') return;
    const target = at + remainingInPhase(next, at);
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: next.phase === 'focus' ? 'Focus complete' : 'Break over',
          body: 'Phase 0 timer spike',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(target),
          channelId: CHANNEL_ID,
          ...(Platform.OS === 'android' && alarmClock ? { delivery: 'alarmClock' as const } : {}),
        },
      });
      scheduledRef.current = { id, at: target };
      log(
        `scheduled for ${clock(target)}${alarmClock && Platform.OS === 'android' ? ' (alarmClock)' : ''}`,
      );
    } catch (e) {
      log(`SCHEDULE FAILED: ${String(e)}`);
    }
  };

  const start = async () => {
    if (permission !== 'granted') {
      const result = await Notifications.requestPermissionsAsync();
      setPermission(result.status);
      log(`notification permission: ${result.status}`);
    }
    await apply({
      type: 'start',
      now: Date.now(),
      config: configFor(LENGTHS[lengthIdx]?.focusMs ?? 60_000),
    });
  };

  const latest = useLatest({ apply });

  // One-time setup: channel, existing permission, listeners.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: 'Focus timer (spike)',
          importance: AndroidImportance.MAX,
        });
      }
      const existing = await Notifications.getPermissionsAsync();
      if (!cancelled) setPermission(existing.status);
    })();

    const received = Notifications.addNotificationReceivedListener((n) => {
      const target = scheduledRef.current?.at;
      const drift = target === undefined ? 'n/a' : `${n.date - target} ms`;
      setLines((prev) =>
        [
          ...prev,
          `${clock(Date.now())}  RECEIVED in foreground; notification.date − scheduled = ${drift}`,
        ].slice(-200),
      );
    });
    const response = Notifications.addNotificationResponseReceivedListener((r) => {
      const target = scheduledRef.current?.at;
      const drift = target === undefined ? 'n/a' : `${r.notification.date - target} ms`;
      setLines((prev) =>
        [
          ...prev,
          `${clock(Date.now())}  TAPPED; notification.date ${clock(r.notification.date)}, minus scheduled = ${drift}`,
        ].slice(-200),
      );
    });
    const appState = AppState.addEventListener('change', (state) => {
      const t = Date.now();
      setLines((prev) => [...prev, `${clock(t)}  app state: ${state}`].slice(-200));
      if (state === 'active') {
        setNow(t);
        void latest.current.apply({ type: 'tick', now: t });
      }
    });

    return () => {
      cancelled = true;
      received.remove();
      response.remove();
      appState.remove();
    };
  }, [latest]);

  // UI clock: re-render a few times a second while a phase is running.
  const running = timer.status === 'running';
  useEffect(() => {
    if (!running) return;
    const handle = setInterval(() => {
      const t = Date.now();
      setNow(t);
      void latest.current.apply({ type: 'tick', now: t });
    }, 250);
    return () => clearInterval(handle);
  }, [running, latest]);

  const share = async () => {
    const header = [
      'A Five Focus — timer / notification spike',
      `device: ${Device.manufacturer ?? '?'} ${Device.modelName ?? '?'} · ${Platform.OS} ${String(Platform.Version)}`,
      `build: ${__DEV__ ? 'development' : 'release'} · alarmClock: ${alarmClock} · permission: ${permission}`,
      '',
    ];
    await Share.share({ message: [...header, ...lines].join('\n') });
  };

  const active: ActiveTimer | null = timer.status === 'idle' ? null : timer;

  return (
    <Screen scroll={false}>
      <View style={{ gap: spacing.sm, flex: 1 }}>
        <AppText variant="title2">Timer &amp; notification spike</AppText>
        <AppText variant="footnote" color="textSecondary">
          Start a phase, lock the phone or switch apps, wait past the end, come back. Then share the
          log. Focus phases use the length below; breaks are 30 s.
        </AppText>

        <Card style={{ alignItems: 'center', gap: spacing.xxs }}>
          <AppText variant="timer">
            {active ? mmss(remainingInPhase(active, now)) : '--:--'}
          </AppText>
          <AppText variant="footnote" color="textSecondary">
            {active
              ? `${active.phase} · ${active.status} · anomalies ${active.clockAnomalies}`
              : 'idle'}{' '}
            · permission {permission}
          </AppText>
        </Card>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {LENGTHS.map((l, i) => (
            <View key={l.label} style={{ flex: 1 }}>
              <Button
                variant={i === lengthIdx ? 'primary' : 'secondary'}
                label={l.label}
                disabled={timer.status !== 'idle'}
                onPress={() => setLengthIdx(i)}
              />
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {timer.status === 'idle' ? (
            <View style={{ flex: 1 }}>
              <Button label="Start" onPress={start} />
            </View>
          ) : null}
          {timer.status === 'running' ? (
            <View style={{ flex: 1 }}>
              <Button label="Pause" onPress={() => apply({ type: 'pause', now: Date.now() })} />
            </View>
          ) : null}
          {timer.status === 'paused' ? (
            <View style={{ flex: 1 }}>
              <Button label="Resume" onPress={() => apply({ type: 'resume', now: Date.now() })} />
            </View>
          ) : null}
          {timer.status === 'phaseDone' ? (
            <View style={{ flex: 1 }}>
              <Button
                label="Next phase"
                onPress={() => apply({ type: 'advance', now: Date.now() })}
              />
            </View>
          ) : null}
          {timer.status !== 'idle' ? (
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                label="Stop"
                onPress={() => apply({ type: 'stop', now: Date.now() })}
              />
            </View>
          ) : null}
        </View>

        {Platform.OS === 'android' ? (
          <Button
            variant="secondary"
            label={alarmClock ? 'Delivery: alarmClock' : 'Delivery: bestEffort'}
            disabled={timer.status !== 'idle'}
            onPress={() => setAlarmClock((v) => !v)}
          />
        ) : null}

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Button variant="secondary" label="Clear log" onPress={() => setLines([])} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Share log" onPress={share} />
          </View>
        </View>

        <Card style={{ flex: 1 }}>
          <ScrollView>
            {lines.length === 0 ? (
              <AppText variant="footnote" color="textSecondary">
                Log is empty.
              </AppText>
            ) : (
              lines.map((l, i) => (
                <AppText key={i} variant="caption" style={{ fontVariant: ['tabular-nums'] }}>
                  {l}
                </AppText>
              ))
            )}
          </ScrollView>
        </Card>
      </View>
    </Screen>
  );
}
