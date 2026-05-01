import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/ScreenContainer';
import { listQuestionnaires } from '../../api/questionnaires';
import { QuestionnaireSummary } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme';
import { extractApiError } from '../../api/client';
import { AppStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'MainTabs'>;

export function QuestionnairesScreen({ navigation }: Props) {
  const [items, setItems] = useState<QuestionnaireSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await listQuestionnaires();
      setItems(list);
    } catch (e) {
      Alert.alert('Erreur', extractApiError(e));
    }
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      await load();
      setLoading(false);
    })();
  }, [load]);

  // Reload when screen gets focus (e.g. after answering)
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      void load();
    });
    return unsub;
  }, [navigation, load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  if (loading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Questionnaires</Text>
        <Text style={styles.sub}>Plus tu réponds, plus tes matches sont pertinents.</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => {
          const progress = item.questionsCount > 0 ? item.answeredCount / item.questionsCount : 0;
          const done = progress >= 1;
          return (
            <Pressable
              onPress={() =>
                navigation.navigate('Questionnaire', { idOrSlug: item.slug })
              }
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.emoji}>{item.emoji ?? '❓'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardCategory}>{item.category}</Text>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.round(progress * 100)}%` },
                      done && { backgroundColor: colors.success },
                    ]}
                  />
                </View>
                <Text style={styles.progressLabel}>
                  {item.answeredCount}/{item.questionsCount} {done ? '✓ Terminé' : ''}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  list: { padding: spacing.lg, gap: spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emoji: { fontSize: 36 },
  cardTitle: { ...typography.h3, color: colors.text },
  cardCategory: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  progressBar: {
    height: 6,
    backgroundColor: colors.bgAlt,
    borderRadius: radii.pill,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: { height: 6, backgroundColor: colors.primary, borderRadius: radii.pill },
  progressLabel: { ...typography.small, color: colors.textMuted, marginTop: 4 },
});
