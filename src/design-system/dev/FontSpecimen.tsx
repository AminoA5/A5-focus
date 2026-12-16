import {
  Figtree_400Regular,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from '@expo-google-fonts/figtree';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold } from '@expo-google-fonts/nunito';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Text, View } from 'react-native';

import { AppText } from '../primitives/AppText';
import { colors } from '../tokens/colors';
import { radius, spacing } from '../tokens/layout';

/**
 * DEV ONLY — Phase 0 font specimen (spike d). Renders the three candidates (and the system
 * font as the baseline) with the strings that matter for this app, so they can be judged on a
 * real device: the timer digits (does `tabular-nums` keep them from jittering?), numerals in
 * coin/XP counters, and small caption text.
 *
 * Nothing here is wired into the app's typography; the system font stays the default until a
 * family is picked and recorded in docs/adr/0004.
 */
type Family = { name: string; regular: string; semibold: string; bold: string };

const CANDIDATES: Family[] = [
  { name: 'System (baseline)', regular: 'System', semibold: 'System', bold: 'System' },
  {
    name: 'Figtree',
    regular: 'Figtree_400Regular',
    semibold: 'Figtree_600SemiBold',
    bold: 'Figtree_700Bold',
  },
  {
    name: 'Plus Jakarta Sans',
    regular: 'PlusJakartaSans_400Regular',
    semibold: 'PlusJakartaSans_600SemiBold',
    bold: 'PlusJakartaSans_700Bold',
  },
  {
    name: 'Nunito',
    regular: 'Nunito_400Regular',
    semibold: 'Nunito_600SemiBold',
    bold: 'Nunito_700Bold',
  },
];

/** Strings chosen to expose width differences between digits (1 vs 8) and 0/O, l/1/I confusion. */
const TIMER_SAMPLES = ['11:11', '88:88', '24:59', '00:01'];

export function FontSpecimen() {
  const [loaded, error] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  if (error) {
    return <AppText color="textSecondary">Fonts failed to load: {error.message}</AppText>;
  }
  if (!loaded) return <AppText color="textSecondary">Loading fonts…</AppText>;

  return (
    <View style={{ gap: spacing.md }}>
      {CANDIDATES.map((f) => (
        <View
          key={f.name}
          style={{
            gap: spacing.xxs,
            padding: spacing.sm,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <AppText variant="caption" color="textSecondary">
            {f.name}
          </AppText>
          <Text style={{ fontFamily: f.bold, fontSize: 28, color: colors.textPrimary }}>
            Every time you focus, you build your world
          </Text>
          <Text style={{ fontFamily: f.regular, fontSize: 17, color: colors.textPrimary }}>
            Body: Finish chapter 4 notes before Thursday&apos;s exam. Illegal 1l I0O
          </Text>
          <Text style={{ fontFamily: f.regular, fontSize: 12, color: colors.textSecondary }}>
            Caption 12pt: 3 of 5 sessions today · +42 XP · 1,250 coins
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {TIMER_SAMPLES.map((t) => (
              <Text
                key={t}
                style={{
                  fontFamily: f.semibold,
                  fontSize: 44,
                  lineHeight: 52,
                  color: colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {t}
              </Text>
            ))}
          </View>
          <AppText variant="caption" color="textSecondary">
            Timer digits above use fontVariant tabular-nums: the four samples should be the same
            width. If they are not, this family needs tabular figures handled another way.
          </AppText>
        </View>
      ))}
    </View>
  );
}
