import { StyleSheet, View } from 'react-native';

import { Pill, ocean } from '@/design-system';

import { levelForXp } from '../domain';
import { useWorldStore } from '../store';

/** Level and coin balance, shown at the top of the world screens. */
export function HudRow() {
  const coins = useWorldStore((s) => s.coins);
  const xp = useWorldStore((s) => s.xp);
  return (
    <View style={styles.row}>
      <Pill dot={ocean.green}>Lv {levelForXp(xp)}</Pill>
      <Pill dot={ocean.gold}>{coins}</Pill>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
});
