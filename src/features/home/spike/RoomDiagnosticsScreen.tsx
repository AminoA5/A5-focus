import { Canvas, Circle, Group, Image, Path, Rect, Skia } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Share, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText, Button, Card, Screen, spacing } from '@/design-system';
import { clearLog, crumb, currentLog, previousRunLog } from '@/shared/breadcrumbs';

import { RoomSpikeScene } from './RoomSpikeScene';
import { buildSpriteSet } from './spikeSetup';
import { makeBoxSprite } from './sprites';

/**
 * SPIKE CODE — staged diagnostics for the room renderer. Each stage exercises one layer on its own
 * (drawing, paths, offscreen sprites, gestures, animation, then the whole scene). A line is saved to
 * disk BEFORE each stage starts, so if the app closes, the last line says which stage crashed it.
 */
const BOX = { width: 280, height: 160 } as const;

/** How many times each progress note has been logged since the current stage started. */
const traceCounts = new Map<string, number>();

function Ready({ note, onReady }: { note?: string; onReady: (note?: string) => void }) {
  useEffect(() => {
    onReady(note);
  }, [note, onReady]);
  return null;
}

function StageCanvas({ onReady }: { onReady: (n?: string) => void }) {
  return (
    <>
      <Canvas style={BOX}>
        <Rect x={10} y={10} width={120} height={70} color="#2F80ED" />
      </Canvas>
      <Ready onReady={onReady} />
    </>
  );
}

function StagePaths({ onReady }: { onReady: (n?: string) => void }) {
  const path = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    b.moveTo(20, 20).lineTo(200, 40).lineTo(120, 120).close();
    return b.build();
  }, []);
  return (
    <>
      <Canvas style={BOX}>
        <Path path={path} color="#2F80ED" />
      </Canvas>
      <Ready onReady={onReady} />
    </>
  );
}

function StageOneSprite({
  onReady,
  gpu = false,
}: {
  onReady: (n?: string) => void;
  gpu?: boolean;
}) {
  const [sprite] = useState(() =>
    makeBoxSprite({ w: 1, d: 1, h: 20, top: '#FFFFFF', left: '#CFE3FF', right: '#A9CBF5', gpu }),
  );
  return (
    <>
      <Canvas style={BOX}>
        {sprite ? (
          <Image image={sprite.image} x={20} y={20} width={sprite.width} height={sprite.height} />
        ) : null}
      </Canvas>
      <Ready
        onReady={onReady}
        note={
          sprite
            ? `${gpu ? 'GPU' : 'CPU'} sprite created (should be visible above)`
            : `${gpu ? 'GPU' : 'CPU'} sprite is NULL (not supported here)`
        }
      />
    </>
  );
}

function StageAllSprites({ onReady }: { onReady: (n?: string) => void }) {
  const [set] = useState(buildSpriteSet);
  const first = [...set.sprites.values()].slice(0, 5);
  return (
    <>
      <Canvas style={BOX}>
        {first.map((s, i) => (
          <Image key={i} image={s.image} x={10 + i * 52} y={20} width={s.width} height={s.height} />
        ))}
      </Canvas>
      <Ready
        onReady={onReady}
        note={`${set.sprites.size} sprites, ${set.companionFrames.length} companion frames, ${set.spriteGenMs.toFixed(0)} ms, ok=${String(set.spritesOk)}`}
      />
    </>
  );
}

function StageGestures({ onReady }: { onReady: (n?: string) => void }) {
  const [count, setCount] = useState(0);
  const pan = usePanGesture({
    minDistance: 1,
    onBegin: () => {
      'worklet';
      scheduleOnRN(setCount, 1);
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setCount, 2);
    },
  });
  return (
    <>
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          style={{
            ...BOX,
            backgroundColor: '#EAF4FF',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText>
            {count === 0
              ? 'Touch and drag here'
              : count === 1
                ? 'Gesture started'
                : 'Gesture ended'}
          </AppText>
        </View>
      </GestureDetector>
      <Ready onReady={onReady} />
    </>
  );
}

function StageAnimation({ onReady }: { onReady: (n?: string) => void }) {
  const x = useSharedValue(20);
  useEffect(() => {
    x.set(withRepeat(withTiming(220, { duration: 1200 }), -1, true));
  }, [x]);
  const transform = useDerivedValue(() => [{ translateX: x.get() }]);
  return (
    <>
      <Canvas style={BOX}>
        <Group transform={transform}>
          <Circle cx={0} cy={80} r={16} color="#2F80ED" />
        </Group>
      </Canvas>
      <Ready onReady={onReady} />
    </>
  );
}

function StageFullScene({
  onReady,
  trace,
  companion,
  interactive,
}: {
  onReady: (n?: string) => void;
  trace: (m: string) => void;
  companion: boolean;
  interactive: boolean;
}) {
  const [metrics, setMetrics] = useState<string | undefined>(undefined);
  return (
    <>
      <RoomSpikeScene
        itemCount={40}
        companionEnabled={companion}
        interactive={interactive}
        trace={trace}
        seed={1}
        onMetrics={(m) =>
          setMetrics(
            `${m.items} items, sprites ${m.spriteGenMs.toFixed(0)} ms, ok=${String(m.spritesOk)}`,
          )
        }
      />
      <Ready onReady={onReady} note={metrics} />
    </>
  );
}

type Stage = {
  title: string;
  render: (onReady: (n?: string) => void, trace: (m: string) => void) => ReactNode;
};

const STAGES: Stage[] = [
  { title: 'Drawing: one rectangle', render: (r) => <StageCanvas onReady={r} /> },
  { title: 'Drawing: a shape built from points', render: (r) => <StagePaths onReady={r} /> },
  { title: 'Make one small sprite image', render: (r) => <StageOneSprite onReady={r} /> },
  { title: 'Make all sprites and the companion', render: (r) => <StageAllSprites onReady={r} /> },
  {
    title: 'Old way for comparison: one sprite on the GPU',
    render: (r) => <StageOneSprite onReady={r} gpu />,
  },
  { title: 'Touch and drag only (no drawing)', render: (r) => <StageGestures onReady={r} /> },
  { title: 'Animation moving a shape', render: (r) => <StageAnimation onReady={r} /> },
  {
    title: 'Room: still picture only',
    render: (r, t) => (
      <StageFullScene onReady={r} trace={t} companion={false} interactive={false} />
    ),
  },
  {
    title: 'Room + walking companion (no touch)',
    render: (r, t) => <StageFullScene onReady={r} trace={t} companion interactive={false} />,
  },
  {
    title: 'Room + touch and drag (no companion)',
    render: (r, t) => <StageFullScene onReady={r} trace={t} companion={false} interactive />,
  },
  {
    title: 'The whole room (everything on)',
    render: (r, t) => <StageFullScene onReady={r} trace={t} companion interactive />,
  },
];

export function RoomDiagnosticsScreen() {
  const [active, setActive] = useState<number | null>(null);
  const [lines, setLines] = useState<readonly string[]>(() => [...currentLog()]);

  const start = (index: number) => {
    traceCounts.clear();
    crumb(`stage ${index + 1} "${STAGES[index]?.title}": STARTING`);
    setLines([...currentLog()]);
    setActive(index);
  };

  const trace = (message: string) => {
    const n = (traceCounts.get(message) ?? 0) + 1;
    traceCounts.set(message, n);
    if (n <= 2) {
      crumb(`  · ${message}${n === 2 ? ' (2nd time; further repeats not logged)' : ''}`);
      setLines([...currentLog()]);
    }
  };

  const ready = (index: number) => (note?: string) => {
    crumb(`stage ${index + 1}: OK${note ? ` — ${note}` : ''}`);
    setLines([...currentLog()]);
  };

  const share = async () => {
    await Share.share({
      message: [
        'A Five Focus — room diagnostics',
        ...previousRunLog.map((l) => `[earlier] ${l}`),
        ...currentLog(),
      ].join('\n'),
    });
  };

  const stage = active === null ? undefined : STAGES[active];

  return (
    <Screen>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="title2">Room diagnostics</AppText>
        <AppText variant="footnote" color="textSecondary">
          Run the stages in order. If the app closes, reopen it, come back here and tap Share log.
          The log shows which stage was last started.
        </AppText>

        {STAGES.map((s, i) => (
          <Button
            key={s.title}
            variant={active === i ? 'primary' : 'secondary'}
            label={`${i + 1}. ${s.title}`}
            onPress={() => start(i)}
          />
        ))}

        {stage && active !== null ? (
          <Card style={{ alignItems: 'center', gap: spacing.xs }}>
            <AppText variant="caption" color="textSecondary">
              Stage {active + 1}: {stage.title}
            </AppText>
            {stage.render(ready(active), trace)}
          </Card>
        ) : null}

        <Card style={{ gap: spacing.xxs }}>
          <AppText variant="headline">Log</AppText>
          {previousRunLog.length > 0 ? (
            <>
              <AppText variant="caption" color="textSecondary">
                Saved before this launch (last 12 lines):
              </AppText>
              {previousRunLog.slice(-12).map((l, i) => (
                <AppText key={`p${i}`} variant="caption">
                  {l}
                </AppText>
              ))}
            </>
          ) : null}
          <AppText variant="caption" color="textSecondary">
            This launch:
          </AppText>
          {lines.slice(-20).map((l, i) => (
            <AppText key={`c${i}`} variant="caption">
              {l}
            </AppText>
          ))}
        </Card>

        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Button label="Share log" onPress={share} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              label="Clear log"
              onPress={() => {
                clearLog();
                setLines([]);
              }}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}
