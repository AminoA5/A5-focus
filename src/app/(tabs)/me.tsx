import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, Sheet, SheetTitle, handFont, ocean } from '@/design-system';
import {
  PIP_STAGES,
  levelForXp,
  levelProgress,
  pipStageForLevel,
  useWorldStore,
  xpForLevel,
} from '@/features/world';
import { PipImage } from '@/features/world/ui/Art';

export default function MeTab() {
  const insets = useSafeAreaInsets();
  const xp = useWorldStore((s) => s.xp);
  const coins = useWorldStore((s) => s.coins);
  const totalFocusMs = useWorldStore((s) => s.totalFocusMs);
  const level = levelForXp(xp);
  const stage = pipStageForLevel(level);
  const minutes = Math.floor(totalFocusMs / 60_000);

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 130,
          gap: 14,
        }}
      >
        <Text style={styles.title}>Pip</Text>
        <Sheet style={{ alignItems: 'center', gap: 8, backgroundColor: '#fff' }}>
          <PipImage stage={stage} width={160} />
          <SheetTitle>
            {PIP_STAGES[stage]!.name} · Level {level}
          </SheetTitle>
          <View style={styles.bar}>
            <View style={[styles.fill, { width: `${Math.round(levelProgress(xp) * 100)}%` }]} />
          </View>
          <Body>
            {xp} XP · next level at {xpForLevel(level + 1)} XP
          </Body>
        </Sheet>

        <Sheet style={{ gap: 10 }}>
          <SheetTitle>Evolution</SheetTitle>
          <View style={styles.stages}>
            {PIP_STAGES.map((s) => {
              const unlocked = level >= s.level;
              return (
                <View key={s.stage} style={[styles.stageCard, !unlocked && { opacity: 0.45 }]}>
                  <PipImage stage={s.stage} width={62} />
                  <Text style={styles.stageName}>{s.name}</Text>
                  <Text style={styles.stageLevel}>
                    {unlocked ? 'Unlocked' : `Level ${s.level}`}
                  </Text>
                </View>
              );
            })}
          </View>
          <Body>
            Focus sessions give 1 coin and 2 XP per minute, only when a session is finished.
          </Body>
        </Sheet>

        <Sheet>
          <SheetTitle>So far</SheetTitle>
          <Body>
            <Body bold>{minutes}</Body> focus minutes · <Body bold>{coins}</Body> coins in your
            pocket
          </Body>
        </Sheet>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ocean.cream },
  title: { fontFamily: handFont, fontSize: 40, color: ocean.ink },
  bar: {
    alignSelf: 'stretch',
    height: 12,
    borderRadius: 6,
    backgroundColor: ocean.creamDeep,
    overflow: 'hidden',
  },
  fill: { height: 12, backgroundColor: ocean.gold },
  stages: { flexDirection: 'row', justifyContent: 'space-between' },
  stageCard: { alignItems: 'center', gap: 2, flex: 1 },
  stageName: { fontSize: 13, fontWeight: '800', color: ocean.ink },
  stageLevel: { fontSize: 11, fontWeight: '700', color: ocean.inkSoft },
});
