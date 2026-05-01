import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { getMe, updateMe } from '../../api/users';
import { MyProfile } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme';
import { extractApiError } from '../../api/client';
import { useAuthStore } from '../../store/authStore';

type InterestedIn = 'MEN' | 'WOMEN' | 'EVERYONE';

const INTERESTED: Array<{ value: InterestedIn; label: string }> = [
  { value: 'WOMEN', label: 'Femmes' },
  { value: 'MEN', label: 'Hommes' },
  { value: 'EVERYONE', label: 'Tout le monde' },
];

export function ProfileScreen() {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [interestedIn, setInterestedIn] = useState<InterestedIn>('EVERYONE');
  const logout = useAuthStore((s) => s.logout);

  const load = useCallback(async () => {
    try {
      const p = await getMe();
      setProfile(p);
      setBio(p.bio ?? '');
      setCity(p.city ?? '');
      setInterestedIn(p.interestedIn);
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

  const save = async () => {
    setSaving(true);
    try {
      const updated = await updateMe({
        bio: bio.trim() || null,
        city: city.trim() || null,
        interestedIn,
      });
      setProfile(updated);
      setEditing(false);
    } catch (e) {
      Alert.alert('Erreur', extractApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const onLogout = () =>
    Alert.alert('Déconnexion', 'Tu veux vraiment te déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Oui', style: 'destructive', onPress: () => void logout() },
    ]);

  if (loading || !profile) {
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
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroCard}>
          <Avatar uri={profile.avatarUrl} name={profile.displayName} size={96} />
          <Text style={styles.name}>
            {profile.displayName}, {profile.age}
          </Text>
          <Text style={styles.email}>{profile.email}</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{profile.answersCount}</Text>
              <Text style={styles.statLabel}>réponses données</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Mon profil</Text>
            {!editing ? (
              <Pressable onPress={() => setEditing(true)}>
                <Text style={styles.link}>Modifier</Text>
              </Pressable>
            ) : null}
          </View>

          {editing ? (
            <View>
              <Input
                label="Bio"
                value={bio}
                onChangeText={setBio}
                placeholder="Quelques mots sur toi..."
                multiline
                numberOfLines={3}
                style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: spacing.sm }}
              />
              <Input
                label="Ville"
                value={city}
                onChangeText={setCity}
                placeholder="Paris, Lyon..."
              />

              <Text style={styles.smallLabel}>Intéressé·e par</Text>
              <View style={styles.row}>
                {INTERESTED.map((opt) => {
                  const sel = interestedIn === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setInterestedIn(opt.value)}
                      style={[styles.chip, sel && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, sel && styles.chipTextSelected]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Annuler"
                    variant="secondary"
                    onPress={() => {
                      setEditing(false);
                      setBio(profile.bio ?? '');
                      setCity(profile.city ?? '');
                      setInterestedIn(profile.interestedIn);
                    }}
                    disabled={saving}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Enregistrer" onPress={save} loading={saving} />
                </View>
              </View>
            </View>
          ) : (
            <View>
              <Field label="Bio" value={profile.bio || '— rien ici pour le moment —'} />
              <Field label="Ville" value={profile.city || '—'} />
              <Field
                label="Intéressé·e par"
                value={
                  profile.interestedIn === 'MEN'
                    ? 'Hommes'
                    : profile.interestedIn === 'WOMEN'
                      ? 'Femmes'
                      : 'Tout le monde'
                }
              />
              <Field
                label="Genre"
                value={
                  profile.gender === 'MALE'
                    ? 'Homme'
                    : profile.gender === 'FEMALE'
                      ? 'Femme'
                      : 'Autre'
                }
              />
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Button title="Se déconnecter" variant="danger" onPress={onLogout} />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  heroCard: {
    backgroundColor: colors.bg,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { ...typography.h2, color: colors.text, marginTop: spacing.md },
  email: { ...typography.small, color: colors.textMuted, marginTop: spacing.xs },
  statsRow: { flexDirection: 'row', gap: spacing.xl, marginTop: spacing.md },
  stat: { alignItems: 'center' },
  statValue: { ...typography.h3, color: colors.primary },
  statLabel: { ...typography.small, color: colors.textMuted },

  section: {
    backgroundColor: colors.bg,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: { ...typography.h3, color: colors.text },
  link: { ...typography.body, color: colors.primary, fontWeight: '600' },

  smallLabel: { ...typography.small, color: colors.textMuted, marginBottom: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.body, color: colors.text },
  chipTextSelected: { color: colors.textInverse, fontWeight: '600' },

  field: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  fieldLabel: { ...typography.small, color: colors.textMuted },
  fieldValue: { ...typography.body, color: colors.text, marginTop: 2 },
});
