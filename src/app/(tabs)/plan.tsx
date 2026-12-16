import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, PaperButton, Sheet, SheetTitle, handFont, ocean } from '@/design-system';
import {
  ESCALATION_LADDER,
  pickToday,
  rankExams,
  strictestStage,
  studiedFraction,
  toLocalIsoDate,
  type Difficulty,
  type PickReason,
} from '@/features/exams/domain';
import { useExamsStore } from '@/features/exams/store';
import { pipStageForLevel, levelForXp, useWorldStore } from '@/features/world';
import { PipImage } from '@/features/world/ui/Art';

const REASON_TEXT: Record<PickReason, string> = {
  soonest: 'Exam is the soonest',
  hard: 'Hard subject',
  behind: 'You are behind on it',
  'not-studied-lately': "You haven't studied it lately",
};

function plusDays(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toLocalIsoDate(d);
}

export default function PlanTab() {
  const insets = useSafeAreaInsets();
  const exams = useExamsStore((s) => s.exams);
  const addExam = useExamsStore((s) => s.addExam);
  const removeExam = useExamsStore((s) => s.removeExam);
  const xp = useWorldStore((s) => s.xp);
  const today = toLocalIsoDate(new Date());

  const [subject, setSubject] = useState('');
  const [date, setDate] = useState(() => plusDays(14));
  const [difficulty, setDifficulty] = useState<Difficulty>(2);
  const [hours, setHours] = useState('10');
  const [error, setError] = useState<string | null>(null);

  const ranked = useMemo(() => rankExams(exams, today), [exams, today]);
  const pick = pickToday(exams, today);
  const worst = strictestStage(exams, today);
  const stage = pipStageForLevel(levelForXp(xp));

  const onAdd = () => {
    const err = addExam({ subject, date: date.trim(), difficulty, targetHours: Number(hours) });
    setError(err);
    if (!err) setSubject('');
  };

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
        <Text style={styles.title}>Exams</Text>

        <Sheet style={styles.pickCard}>
          <PipImage stage={stage} width={78} />
          <View style={{ flex: 1, gap: 4 }}>
            {pick ? (
              <>
                <SheetTitle>Study {pick.exam.subject} today</SheetTitle>
                <Body>
                  {pick.daysLeft === 0
                    ? 'The exam is today.'
                    : `${pick.daysLeft} ${pick.daysLeft === 1 ? 'day' : 'days'} to the exam.`}
                </Body>
                <View style={styles.reasons}>
                  {pick.reasons.map((r) => (
                    <View key={r} style={styles.reason}>
                      <Text style={styles.reasonText}>{REASON_TEXT[r]}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <>
                <SheetTitle>No exams yet</SheetTitle>
                <Body>Add your exams below and Pip will pick what to study each day.</Body>
              </>
            )}
          </View>
        </Sheet>

        {ranked.length > 0 ? (
          <Sheet style={{ gap: 12 }}>
            <SheetTitle>Your exams</SheetTitle>
            {ranked.map(({ exam, daysLeft: d }) => (
              <View key={exam.id} style={{ gap: 6 }}>
                <View style={styles.examRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.examName}>{exam.subject}</Text>
                    <Text style={styles.examMeta}>
                      {exam.date} · {d === 0 ? 'today' : `${d} ${d === 1 ? 'day' : 'days'}`} ·{' '}
                      {'●'.repeat(exam.difficulty)}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${exam.subject}`}
                    onPress={() => removeExam(exam.id)}
                  >
                    <Text style={styles.remove}>Remove</Text>
                  </Pressable>
                </View>
                <View style={styles.bar}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${Math.round(studiedFraction(exam) * 100)}%` },
                    ]}
                  />
                </View>
                <Text style={styles.examMeta}>
                  {Math.round(exam.studiedMinutes / 6) / 10} of{' '}
                  {Math.round(exam.targetMinutes / 6) / 10} hours studied
                </Text>
              </View>
            ))}
          </Sheet>
        ) : null}

        <Sheet style={{ gap: 10 }}>
          <SheetTitle>Add an exam</SheetTitle>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="Subject (for example Biology)"
            placeholderTextColor="#8aa3b0"
            style={styles.input}
            accessibilityLabel="Subject"
          />
          <TextInput
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#8aa3b0"
            style={styles.input}
            accessibilityLabel="Exam date"
            autoCapitalize="none"
          />
          <View style={styles.row}>
            {([1, 2, 3] as const).map((d) => (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: difficulty === d }}
                onPress={() => setDifficulty(d)}
                style={[styles.chip, difficulty === d && styles.chipOn]}
              >
                <Text style={[styles.chipText, difficulty === d && { color: '#fff' }]}>
                  {['Easy', 'Medium', 'Hard'][d - 1]}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={hours}
            onChangeText={setHours}
            keyboardType="numeric"
            placeholder="Hours to study"
            placeholderTextColor="#8aa3b0"
            style={styles.input}
            accessibilityLabel="Hours to study"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <PaperButton label="Add exam" onPress={onAdd} />
        </Sheet>

        <Sheet style={{ gap: 8 }}>
          <SheetTitle>How Pip gets stricter</SheetTitle>
          {ESCALATION_LADDER.map((step) => {
            const here = step.stage === worst;
            return (
              <View key={step.stage} style={[styles.ladder, here && styles.ladderHere]}>
                <Text style={styles.examName}>
                  {step.title}
                  {here ? '  ← you are here' : ''}
                </Text>
                <Text style={styles.examMeta}>
                  {step.maxDays === 0
                    ? 'On the day'
                    : `${step.maxDays} ${step.maxDays === 1 ? 'day' : 'days'} or less`}{' '}
                  · {step.description}
                </Text>
              </View>
            );
          })}
          <Body>
            In this preview the ladder only shows where you are. Reminders and locking apps need the
            iPhone build.
          </Body>
        </Sheet>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ocean.cream },
  title: { fontFamily: handFont, fontSize: 40, color: ocean.ink },
  pickCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff' },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  reason: {
    backgroundColor: '#FFF1C9',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  reasonText: { fontSize: 12, fontWeight: '800', color: ocean.ink },
  examRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  examName: { fontSize: 16, fontWeight: '800', color: ocean.ink },
  examMeta: { fontSize: 13, fontWeight: '600', color: ocean.inkSoft },
  remove: { fontSize: 13, fontWeight: '800', color: ocean.orange },
  bar: { height: 10, borderRadius: 5, backgroundColor: ocean.creamDeep, overflow: 'hidden' },
  barFill: { height: 10, backgroundColor: ocean.green },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: ocean.creamDeep,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: ocean.ink,
    fontWeight: '700',
  },
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: ocean.creamDeep,
  },
  chipOn: { backgroundColor: ocean.ink, borderColor: ocean.ink },
  chipText: { fontWeight: '800', color: ocean.ink, fontSize: 14 },
  error: { color: '#C0392B', fontWeight: '700' },
  ladder: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12 },
  ladderHere: { backgroundColor: '#FFE2D6' },
});
