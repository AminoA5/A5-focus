import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, PaperButton, Sheet, SheetTitle, handFont, ocean } from '@/design-system';
import { SHIP_STEPS, nextShipStep, useWorldStore } from '@/features/world';
import { HudRow } from '@/features/world/ui/HudRow';
import { OceanBackground, ShipImage } from '@/features/world/ui/Art';

export default function ShipScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const shipStage = useWorldStore((s) => s.shipStage);
  const coins = useWorldStore((s) => s.coins);
  const buy = useWorldStore((s) => s.buyShipStep);
  const [message, setMessage] = useState<string | null>(null);
  const next = nextShipStep(shipStage);

  const onBuy = () => {
    const result = buy();
    if (result.ok) {
      const done = SHIP_STEPS[result.stage - 1];
      setMessage(`Done: ${done?.title.toLowerCase()}.`);
    } else if (result.reason === 'not-enough-coins') {
      setMessage(`You need ${result.missing} more coins. Finish a focus session to earn them.`);
    }
  };

  return (
    <OceanBackground>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.back}
          >
            <Text style={styles.backText}>‹ Back</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <HudRow />
          </View>
        </View>
        <Text style={styles.title}>Your ship</Text>
        <View style={{ alignItems: 'center' }}>
          <ShipImage stage={shipStage} width={Math.min(width - 24, 400)} />
        </View>

        <Sheet style={{ marginTop: 8, gap: 10 }}>
          <SheetTitle>
            {next ? `Fixing the ship · ${shipStage} of ${SHIP_STEPS.length}` : 'Your floating home'}
          </SheetTitle>
          {SHIP_STEPS.map((step, i) => {
            const done = i < shipStage;
            const isNext = i === shipStage;
            return (
              <View key={step.id} style={[styles.step, isNext && styles.stepNext]}>
                <View
                  style={[
                    styles.mark,
                    done && { backgroundColor: ocean.green },
                    isNext && { backgroundColor: ocean.gold },
                  ]}
                >
                  <Text style={styles.markText}>{done ? '✓' : i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, !done && !isNext && { opacity: 0.55 }]}>
                    {step.title}
                  </Text>
                  <Text style={[styles.stepBlurb, !done && !isNext && { opacity: 0.55 }]}>
                    {step.blurb}
                  </Text>
                </View>
                <Text style={[styles.cost, done && { opacity: 0.5 }]}>
                  {done ? 'Done' : step.cost}
                </Text>
              </View>
            );
          })}
          {message ? <Body bold>{message}</Body> : null}
          {next ? (
            <PaperButton
              label={
                coins >= next.cost
                  ? `${next.title} · ${next.cost}`
                  : `Need ${next.cost - coins} more coins`
              }
              disabled={coins < next.cost}
              onPress={onBuy}
            />
          ) : (
            <Body bold>Every repair is done.</Body>
          )}
        </Sheet>
      </ScrollView>
    </OceanBackground>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: {
    backgroundColor: ocean.cream,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 3,
    borderBottomColor: ocean.creamDeep,
  },
  backText: { fontWeight: '800', color: ocean.ink, fontSize: 16 },
  title: {
    fontFamily: handFont,
    fontSize: 40,
    color: '#fff',
    textAlign: 'center',
    marginTop: 8,
    textShadowColor: 'rgba(15,60,100,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 14,
  },
  stepNext: { backgroundColor: '#FFF1C9' },
  mark: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: ocean.creamDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  stepTitle: { fontSize: 16, fontWeight: '800', color: ocean.ink },
  stepBlurb: { fontSize: 13, fontWeight: '600', color: ocean.inkSoft },
  cost: { fontSize: 16, fontWeight: '900', color: ocean.ink, fontVariant: ['tabular-nums'] },
});
