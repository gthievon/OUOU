import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { discover, interactWith } from '../../api/users';
import { DiscoveryUser } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme';
import { extractApiError } from '../../api/client';

export function DiscoverScreen() {
  const [items, setItems] = useState<DiscoveryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [acting, setActing] = useState(false);
  const [index, setIndex] = useState(0);

  const load = useCallback(async () => {
    try {
      const list = await discover(30);
      setItems(list);
      setIndex(0);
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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const current = items[index];

  const onAction = async (type: 'LIKE' | 'PASS') => {
    if (!current || acting) return;
    setActing(true);
    try {
      const res = await interactWith(current.id, type);
      if (res.matched) {
        Alert.alert('🎉 Match !', `Vous avez matché avec ${current.displayName}.`);
      }
      setIndex((i) => i + 1);
    } catch (e) {
      Alert.alert('Erreur', extractApiError(e));
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!current) {
    return (
      <ScreenContainer>
        <ScrollView
          contentContainerStyle={styles.empty}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Text style={styles.emptyEmoji}>🌸</Text>
          <Text style={styles.emptyTitle}>Personne pour l'instant</Text>
          <Text style={styles.emptyText}>
            Réponds à plus de questionnaires pour qu'on trouve les profils les plus compatibles
            avec toi.
          </Text>
          <View style={{ height: spacing.lg }} />
          <Button title="Recharger" onPress={onRefresh} />
        </ScrollView>
      </ScreenContainer>
    );
  }

  const top = current.compatibility.perCategory
    ? Object.entries(current.compatibility.perCategory)
        .sort(([, a], [, b]) => b.score - a.score)
        .slice(0, 3)
    : [];

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Découverte</Text>
        <Text style={styles.sub}>{items.length - index} profil(s) à voir</Text>
      </View>

      <View style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreText}>{current.compatibility.score}%</Text>
            <Text style={styles.scoreLabel}>compatible</Text>
          </View>

          <Avatar uri={current.avatarUrl} name={current.displayName} size={120} />
          <Text style={styles.name}>
            {current.displayName}, {current.age}
          </Text>
          {current.city ? <Text style={styles.city}>📍 {current.city}</Text> : null}
          {current.bio ? <Text style={styles.bio}>{current.bio}</Text> : null}

          <View style={styles.statsRow}>
            <Stat label="Réponses\ncommunes" value={current.compatibility.commonAnswers} />
            <Stat label="Réponses\nidentiques" value={current.compatibility.matchingAnswers} />
          </View>

          {top.length > 0 && (
            <View style={styles.categoriesSection}>
              <Text style={styles.categoriesTitle}>Vous matchez le plus sur :</Text>
              {top.map(([cat, info]) => (
                <View key={cat} style={styles.categoryRow}>
                  <Text style={styles.categoryName}>{cat}</Text>
                  <View style={styles.bar}>
                    <View style={[styles.barFill, { width: `${info.score}%` }]} />
                  </View>
                  <Text style={styles.categoryScore}>{info.score}%</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => onAction('PASS')}
          disabled={acting}
          style={[styles.actionBtn, styles.passBtn]}
        >
          <Text style={styles.actionEmoji}>👋</Text>
          <Text style={styles.actionLabel}>Passer</Text>
        </Pressable>
        <Pressable
          onPress={() => onAction('LIKE')}
          disabled={acting}
          style={[styles.actionBtn, styles.likeBtn]}
        >
          <Text style={styles.actionEmoji}>💖</Text>
          <Text style={[styles.actionLabel, { color: colors.textInverse }]}>J'aime</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyEmoji: { fontSize: 64, marginBottom: spacing.lg },
  emptyTitle: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },
  emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  cardWrapper: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scoreBadge: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  scoreText: { ...typography.h3, color: colors.textInverse },
  scoreLabel: { fontSize: 10, color: '#FFE0E8' },
  name: { ...typography.h2, color: colors.text, marginTop: spacing.md },
  city: { ...typography.small, color: colors.textMuted, marginTop: spacing.xs },
  bio: {
    ...typography.body,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  statsRow: { flexDirection: 'row', gap: spacing.xl, marginTop: spacing.lg },
  stat: { alignItems: 'center' },
  statValue: { ...typography.h2, color: colors.primary },
  statLabel: { ...typography.small, color: colors.textMuted, textAlign: 'center' },
  categoriesSection: { width: '100%', marginTop: spacing.lg },
  categoriesTitle: { ...typography.small, color: colors.textMuted, marginBottom: spacing.sm },
  categoryRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, gap: spacing.sm },
  categoryName: { ...typography.body, color: colors.text, width: 100 },
  bar: {
    flex: 1,
    height: 8,
    backgroundColor: colors.bgAlt,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  barFill: { height: 8, backgroundColor: colors.primary, borderRadius: radii.pill },
  categoryScore: { ...typography.small, color: colors.textMuted, width: 40, textAlign: 'right' },
  actions: {
    flexDirection: 'row',
    padding: spacing.xl,
    gap: spacing.md,
  },
  actionBtn: {
    flex: 1,
    minHeight: 64,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  passBtn: { backgroundColor: colors.bg, borderColor: colors.border },
  likeBtn: { backgroundColor: colors.primary, borderColor: colors.primary },
  actionEmoji: { fontSize: 28 },
  actionLabel: { ...typography.button, color: colors.text, marginTop: 2 },
});
