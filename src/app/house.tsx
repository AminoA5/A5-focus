import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, PaperButton, Sheet, SheetTitle, handFont, ocean } from '@/design-system';
import { ROOMS, useWorldStore, type RoomId } from '@/features/world';
import { ART_SIZE, art } from '@/features/world/ui/art';
import { HudRow } from '@/features/world/ui/HudRow';

/** Where each room's name tag sits on the cutaway (fractions of the picture). */
const TAG_POS: Record<RoomId, { x: number; y: number }> = {
  study: { x: 0.5, y: 0.425 },
  bedroom: { x: 0.734, y: 0.589 },
  kitchen: { x: 0.266, y: 0.589 },
  library: { x: 0.5, y: 0.754 },
};

export default function HouseScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const unlocked = useWorldStore((s) => s.unlockedRooms);
  const coins = useWorldStore((s) => s.coins);
  const buyRoom = useWorldStore((s) => s.buyRoom);
  const [selected, setSelected] = useState<RoomId>('study');
  const [message, setMessage] = useState<string | null>(null);

  const w = Math.min(width - 16, 420);
  const h = (w * ART_SIZE.house.h) / ART_SIZE.house.w;
  const room = ROOMS.find((r) => r.id === selected)!;
  const open = unlocked.includes(selected);

  const onBuy = () => {
    const result = buyRoom(selected);
    if (result.ok) setMessage(`${room.name} is open.`);
    else if (result.reason === 'not-enough-coins') {
      setMessage(`You need ${result.missing} more coins. Finish a focus session to earn them.`);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#BFE3F7', '#E9F6FB']} style={StyleSheet.absoluteFill} />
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
        <Text style={styles.title}>Your house</Text>

        <View style={{ width: w, height: h, alignSelf: 'center' }}>
          <Image source={art.house.base} style={{ width: w, height: h }} contentFit="contain" />
          {!unlocked.includes('kitchen') ? (
            <Image
              source={art.house.kitchen}
              style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}
              contentFit="contain"
            />
          ) : null}
          {!unlocked.includes('library') ? (
            <Image
              source={art.house.library}
              style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}
              contentFit="contain"
            />
          ) : null}
          {ROOMS.map((r) => {
            const locked = !unlocked.includes(r.id);
            const pos = TAG_POS[r.id];
            return (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityLabel={`${r.name}${locked ? `, locked, ${r.cost} coins` : ''}`}
                onPress={() => {
                  setSelected(r.id);
                  setMessage(null);
                }}
                style={[
                  styles.tag,
                  { left: pos.x * w, top: pos.y * h },
                  r.id === selected && styles.tagOn,
                ]}
              >
                <Text style={[styles.tagText, r.id === selected && { color: '#fff' }]}>
                  {locked ? '🔒 ' : ''}
                  {r.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Sheet style={{ gap: 8, marginTop: 8 }}>
          <View style={styles.sheetHead}>
            <SheetTitle>{room.name}</SheetTitle>
            <Text style={styles.count}>
              {unlocked.length} of {ROOMS.length} rooms open
            </Text>
          </View>
          <View style={styles.bar}>
            <View
              style={[styles.barFill, { width: `${(unlocked.length / ROOMS.length) * 100}%` }]}
            />
          </View>
          <Body>{room.blurb}</Body>
          {message ? <Body bold>{message}</Body> : null}
          {open ? (
            <Body bold>This room is open. Placing furniture comes in a later build.</Body>
          ) : (
            <PaperButton
              label={
                coins >= room.cost
                  ? `Open ${room.name} · ${room.cost}`
                  : `Need ${room.cost - coins} more coins`
              }
              disabled={coins < room.cost}
              onPress={onBuy}
            />
          )}
        </Sheet>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#BFE3F7' },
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
    color: ocean.ink,
    textAlign: 'center',
    marginTop: 8,
  },
  tag: {
    position: 'absolute',
    transform: [{ translateX: -40 }, { translateY: -14 }, { rotate: '-1.5deg' }],
    backgroundColor: ocean.cream,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderBottomWidth: 3,
    borderBottomColor: ocean.creamDeep,
  },
  tagOn: { backgroundColor: ocean.ink, borderBottomColor: '#12303f' },
  tagText: { fontFamily: handFont, fontSize: 18, color: ocean.ink },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  count: { fontWeight: '800', fontSize: 14, color: ocean.inkSoft },
  bar: { height: 9, borderRadius: 5, backgroundColor: ocean.creamDeep, overflow: 'hidden' },
  barFill: { height: 9, backgroundColor: ocean.orange },
});
