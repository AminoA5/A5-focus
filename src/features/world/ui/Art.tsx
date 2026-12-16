import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ocean } from '@/design-system';

import { ART_SIZE, art } from './art';
import { clampShipStage } from '../domain';

export function ShipImage({ stage, width }: { stage: number; width: number }) {
  return (
    <Image
      source={art.ship[clampShipStage(stage)]}
      accessibilityLabel={`Your ship, repair stage ${clampShipStage(stage)}`}
      style={{ width, height: (width * ART_SIZE.ship.h) / ART_SIZE.ship.w }}
      contentFit="contain"
    />
  );
}

export function IslandImage({ width }: { width: number }) {
  return (
    <Image
      source={art.island}
      accessibilityLabel="Your island with a house and a garden"
      style={{ width, height: (width * ART_SIZE.island.h) / ART_SIZE.island.w }}
      contentFit="contain"
    />
  );
}

export function PipImage({
  stage,
  width,
  stern,
}: {
  stage: 0 | 1 | 2 | 3;
  width: number;
  stern?: boolean;
}) {
  return (
    <Image
      source={stern ? art.pipStern : art.pip[stage]}
      accessibilityLabel="Pip, your study buddy"
      style={{ width, height: (width * ART_SIZE.pip.h) / ART_SIZE.pip.w }}
      contentFit="contain"
    />
  );
}

/** Sea gradient with painted wave strokes. Children sit on top. */
export function OceanBackground({ children }: { children: ReactNode }) {
  return (
    <View style={styles.root}>
      <LinearGradient colors={[ocean.seaTop, ocean.seaBottom]} style={StyleSheet.absoluteFill} />
      <Image
        source={art.waves}
        style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}
        contentFit="cover"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: ocean.seaBottom } });
