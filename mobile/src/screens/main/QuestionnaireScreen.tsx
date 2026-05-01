import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Button } from '../../components/Button';
import { getQuestionnaire, submitAnswers } from '../../api/questionnaires';
import { Choice, QuestionnaireDetail } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme';
import { extractApiError } from '../../api/client';
import { AppStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Questionnaire'>;

export function QuestionnaireScreen({ route, navigation }: Props) {
  const { idOrSlug } = route.params;
  const [data, setData] = useState<QuestionnaireDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Choice>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const q = await getQuestionnaire(idOrSlug);
        setData(q);
        const initial: Record<string, Choice> = {};
        let firstUnanswered = 0;
        q.questions.forEach((qu, i) => {
          if (qu.myChoice) initial[qu.id] = qu.myChoice;
          else if (firstUnanswered === 0) firstUnanswered = i;
        });
        setAnswers(initial);
        setIndex(firstUnanswered);
      } catch (e) {
        Alert.alert('Erreur', extractApiError(e));
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    })();
  }, [idOrSlug, navigation]);

  const current = useMemo(() => data?.questions[index] ?? null, [data, index]);
  const total = data?.questions.length ?? 0;

  const choose = async (choice: Choice) => {
    if (!current || !data) return;
    const newAnswers = { ...answers, [current.id]: choice };
    setAnswers(newAnswers);

    if (index < total - 1) {
      setIndex(index + 1);
      return;
    }

    setSubmitting(true);
    try {
      const payload = Object.entries(newAnswers).map(([questionId, c]) => ({
        questionId,
        choice: c,
      }));
      await submitAnswers(payload);
      Alert.alert('✅ Terminé', 'Tes réponses sont enregistrées.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Erreur', extractApiError(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data || !current) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  const progress = (index + 1) / total;
  const myChoice = answers[current.id];

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Retour</Text>
        </Pressable>
        <Text style={styles.title}>
          {data.emoji} {data.title}
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.progressLabel}>
          Question {index + 1} sur {total}
        </Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.prompt}>{current.prompt}</Text>

        <View style={styles.options}>
          <OptionCard
            label={current.optionA.text}
            emoji={current.optionA.emoji}
            color={colors.optionA}
            selected={myChoice === 'A'}
            onPress={() => choose('A')}
            disabled={submitting}
          />
          <View style={styles.vs}>
            <Text style={styles.vsText}>OU</Text>
          </View>
          <OptionCard
            label={current.optionB.text}
            emoji={current.optionB.emoji}
            color={colors.optionB}
            selected={myChoice === 'B'}
            onPress={() => choose('B')}
            disabled={submitting}
          />
        </View>
      </View>

      <View style={styles.footer}>
        {index > 0 && (
          <Button
            title="← Question précédente"
            variant="ghost"
            onPress={() => setIndex(index - 1)}
            disabled={submitting}
          />
        )}
        {index === total - 1 && myChoice && (
          <Button
            title={submitting ? 'Envoi...' : 'Terminer'}
            onPress={() => choose(myChoice)}
            loading={submitting}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

interface OptionCardProps {
  label: string;
  emoji: string | null;
  color: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}

function OptionCard({ label, emoji, color, selected, disabled, onPress }: OptionCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.option,
        { borderColor: selected ? color : colors.border },
        selected && { backgroundColor: color },
        pressed && !disabled && { transform: [{ scale: 0.98 }] },
      ]}
    >
      {emoji ? <Text style={styles.optionEmoji}>{emoji}</Text> : null}
      <Text style={[styles.optionLabel, selected && { color: colors.textInverse }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg },
  back: { paddingVertical: spacing.sm },
  backText: { ...typography.body, color: colors.primary },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  progressBar: { height: 6, backgroundColor: colors.bgAlt, borderRadius: radii.pill, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: colors.primary, borderRadius: radii.pill },
  progressLabel: { ...typography.small, color: colors.textMuted, marginTop: spacing.xs },

  content: { flex: 1, paddingHorizontal: spacing.xl, justifyContent: 'center' },
  prompt: { ...typography.h2, color: colors.text, textAlign: 'center', marginBottom: spacing.xl },

  options: { flexDirection: 'column', gap: spacing.md },
  option: {
    minHeight: 130,
    borderRadius: radii.xl,
    borderWidth: 2,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  optionEmoji: { fontSize: 48, marginBottom: spacing.sm },
  optionLabel: { ...typography.h3, color: colors.text, textAlign: 'center' },

  vs: { alignItems: 'center', paddingVertical: spacing.xs },
  vsText: { ...typography.h3, color: colors.textMuted, letterSpacing: 4 },

  footer: { padding: spacing.xl, gap: spacing.sm },
});
