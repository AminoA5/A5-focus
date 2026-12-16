import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, Sheet, handFont, ocean } from '@/design-system';
import { SHIP_STEPS, nextShipStep, useWorldStore } from '@/features/world';
import { HudRow } from '@/features/world/ui/HudRow';
import { IslandImage, OceanBackground, ShipImage } from '@/features/world/ui/Art';

export default function HomeTab() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const shipStage = useWorldStore((s) => s.shipStage);
  const coins = useWorldStore((s) => s.coins);
  const [note, setNote] = useState<string | null>(null);
  const next = nextShipStep(shipStage);
  const islandW = Math.min(width * 0.92, 420);
  const shipW = Math.min(width * 0.72, 320);

  return (
    <OceanBackground>
      <View style={[styles.content, { paddingTop: insets.top + 12 }]}>
        <HudRow />
        <Text style={styles.title}>Your island</Text>

        <View style={styles.islandWrap}>
          <IslandImage width={islandW} />
          <Tag
            label="Your house"
            style={{ left: islandW * 0.2, top: islandW * 0.02 }}
            onPress={() =>
              setNote(
                'The house and its rooms come in a later build. The island and ship are live now.',
              )
            }
          />
          <Tag
            label="Garden"
            style={{ left: islandW * 0.68, top: islandW * 0.14 }}
            onPress={() => setNote('The garden is coming in a later build.')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Visit your ship"
          onPress={() => router.push('/ship')}
          style={styles.shipWrap}
        >
          <ShipImage stage={shipStage} width={shipW} />
          <View style={[styles.tag, { left: shipW * 0.1, top: -6, pointerEvents: 'none' }]}>
            <Text style={styles.tagText}>Your ship · tap to visit</Text>
          </View>
        </Pressable>

        <Sheet style={styles.caption}>
          {note ? (
            <Body bold>{note}</Body>
          ) : next ? (
            <Body>
              <Body bold>
                {shipStage === 0
                  ? 'Your ship is a wreck.'
                  : `Ship ${shipStage} of ${SHIP_STEPS.length} fixed.`}
              </Body>{' '}
              Next up: {next.title.toLowerCase()} ({next.cost} coins
              {coins >= next.cost ? ', you can afford it!' : ''}).
            </Body>
          ) : (
            <Body bold>Your ship is finished. Keep focusing to level up Pip.</Body>
          )}
        </Sheet>
      </View>
    </OceanBackground>
  );
}

function Tag({ label, style, onPress }: { label: string; style: object; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tag, style]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={styles.tagText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 20, alignItems: 'stretch' },
  title: {
    fontFamily: handFont,
    fontSize: 40,
    color: '#fff',
    textAlign: 'center',
    marginTop: 4,
    textShadowColor: 'rgba(15,60,100,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
  islandWrap: { alignItems: 'center', marginTop: 6 },
  shipWrap: { alignItems: 'center', marginTop: 4 },
  caption: { position: 'absolute', left: 20, right: 20, bottom: 120 },
  tag: {
    position: 'absolute',
    backgroundColor: ocean.cream,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderBottomWidth: 3,
    borderBottomColor: ocean.creamDeep,
    transform: [{ rotate: '-1.5deg' }],
  },
  tagText: { fontFamily: handFont, fontSize: 18, color: ocean.ink },
});
