import * as Device from 'expo-device';
import { useCallback, useState } from 'react';
import { Platform, Share, View } from 'react-native';

import { AppText, Button, Card, Screen, spacing } from '@/design-system';

import { RoomSpikeScene, type SceneMetrics } from './RoomSpikeScene';
import { useFrameStats, type RunSummary, type ThreadStats } from './useFrameStats';

/**
 * SPIKE CODE — dev-only screen for Phase 0 spike (a). See docs/spikes/README.md for the
 * protocol: run a RELEASE build on a real mid/low-end Android and an older iPhone, drag
 * furniture continuously for 30 s with the companion walking, then tap "Share results".
 */
export function RoomSpikeScreen() {
  const [count, setCount] = useState(40);
  const [seed, setSeed] = useState(1);
  const [companion, setCompanion] = useState(true);
  const [metrics, setMetrics] = useState<SceneMetrics | null>(null);
  const { ui, js, uiTotal, jsTotal, resetTotals } = useFrameStats();

  const onMetrics = useCallback((m: SceneMetrics) => setMetrics(m), []);

  const share = async () => {
    await Share.share({ message: formatResults(metrics, uiTotal.current, jsTotal.current) });
  };

  return (
    <Screen scroll={false}>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="title2">Room renderer spike</AppText>
        <AppText variant="footnote" color="textSecondary">
          Placeholder boxes, real domain code. Drag a piece; green = valid tile, red = blocked.
        </AppText>

        <RoomSpikeScene
          key={`${seed}-${count}`}
          itemCount={count}
          companionEnabled={companion}
          seed={seed}
          onMetrics={onMetrics}
        />

        <Card style={{ gap: spacing.xxs }}>
          <Line label="UI thread" stats={ui} />
          <Line label="JS thread" stats={js} />
          <AppText variant="footnote" color="textSecondary">
            items {metrics?.items ?? '–'} · depth sort {metrics ? metrics.sortMs.toFixed(3) : '–'}{' '}
            ms (mean of 50) · sprite gen {metrics ? metrics.spriteGenMs.toFixed(0) : '–'} ms
            {metrics && !metrics.spritesOk ? ' · SPRITE GEN FAILED' : ''}
          </AppText>
          {__DEV__ ? (
            <AppText variant="footnote" color="textAccent">
              Dev build: numbers are pessimistic. Measure a release build.
            </AppText>
          ) : null}
        </Card>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              label={count === 40 ? 'Stress: 80 items' : 'Back to 40'}
              onPress={() => setCount(count === 40 ? 80 : 40)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              label={companion ? 'Companion on' : 'Companion off'}
              onPress={() => setCompanion((c) => !c)}
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Button variant="secondary" label="New layout" onPress={() => setSeed((s) => s + 1)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button variant="secondary" label="Reset stats" onPress={resetTotals} />
          </View>
        </View>
        <Button label="Share results" onPress={share} />
      </View>
    </Screen>
  );
}

function Line({ label, stats }: { label: string; stats: ThreadStats | null }) {
  return (
    <AppText variant="callout">
      {label}:{' '}
      {stats
        ? `${stats.fps.toFixed(0)} fps · jank ${stats.jankPct.toFixed(1)}% · worst ${stats.worstMs.toFixed(0)} ms`
        : 'measuring…'}
    </AppText>
  );
}

function summarize(label: string, t: RunSummary): string {
  if (t.frames === 0) return `${label}: no data`;
  return `${label}: ${(t.frames / t.seconds).toFixed(1)} fps avg over ${t.seconds.toFixed(0)} s, jank ${((t.jankFrames / t.frames) * 100).toFixed(2)}% (>25 ms gaps), worst ${t.worstMs.toFixed(0)} ms`;
}

export function formatResults(m: SceneMetrics | null, ui: RunSummary, js: RunSummary): string {
  return [
    'A Five Focus — room renderer spike',
    `device: ${Device.manufacturer ?? '?'} ${Device.modelName ?? '?'} · ${Platform.OS} ${String(Platform.Version)}`,
    `build: ${__DEV__ ? 'DEVELOPMENT (pessimistic)' : 'release'}`,
    `items: ${m?.items ?? '?'}`,
    `depth sort mean: ${m ? m.sortMs.toFixed(3) : '?'} ms`,
    `sprite generation: ${m ? m.spriteGenMs.toFixed(0) : '?'} ms`,
    summarize('UI thread', ui),
    summarize('JS thread', js),
    'Not captured here: memory. Read it from Xcode Instruments / Android Studio Profiler.',
  ].join('\n');
}
