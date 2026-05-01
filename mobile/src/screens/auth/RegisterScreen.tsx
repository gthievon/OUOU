import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { useAuthStore } from '../../store/authStore';
import { colors, radii, spacing, typography } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;
type Gender = 'MALE' | 'FEMALE' | 'OTHER';
type InterestedIn = 'MEN' | 'WOMEN' | 'EVERYONE';

const GENDERS: Array<{ value: Gender; label: string }> = [
  { value: 'FEMALE', label: 'Femme' },
  { value: 'MALE', label: 'Homme' },
  { value: 'OTHER', label: 'Autre' },
];

const INTERESTED: Array<{ value: InterestedIn; label: string }> = [
  { value: 'WOMEN', label: 'Femmes' },
  { value: 'MEN', label: 'Hommes' },
  { value: 'EVERYONE', label: 'Tout le monde' },
];

function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s);
  return !isNaN(d.getTime());
}

export function RegisterScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<Gender>('FEMALE');
  const [interestedIn, setInterestedIn] = useState<InterestedIn>('EVERYONE');
  const [city, setCity] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const { register, loading, error } = useAuthStore();

  const submit = async () => {
    setLocalError(null);
    if (password.length < 8) {
      setLocalError('Mot de passe : au moins 8 caractères');
      return;
    }
    if (!isValidISODate(birthDate)) {
      setLocalError('Date de naissance au format AAAA-MM-JJ');
      return;
    }
    try {
      await register({
        email: email.trim(),
        password,
        displayName: displayName.trim(),
        birthDate,
        gender,
        interestedIn,
        city: city.trim() || undefined,
      });
    } catch {
      /* error in store */
    }
  };

  const goLogin = () => navigation.navigate('Login');

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Crée ton compte</Text>
          <Text style={styles.sub}>Quelques infos rapides et c'est parti.</Text>

          <View style={{ height: spacing.lg }} />

          <Input
            label="Pseudo"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Comment veux-tu être appelé ?"
            autoCapitalize="words"
          />
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="toi@email.com"
          />
          <Input
            label="Mot de passe (≥ 8 car.)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <Input
            label="Date de naissance (AAAA-MM-JJ)"
            value={birthDate}
            onChangeText={setBirthDate}
            placeholder="1995-04-12"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Tu es</Text>
          <View style={styles.row}>
            {GENDERS.map((opt) => {
              const selected = gender === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setGender(opt.value)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Intéressé·e par</Text>
          <View style={styles.row}>
            {INTERESTED.map((opt) => {
              const selected = interestedIn === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setInterestedIn(opt.value)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Input
            label="Ville (optionnel)"
            value={city}
            onChangeText={setCity}
            placeholder="Paris, Lyon..."
          />

          {(localError || error) ? (
            <Text style={styles.error}>{localError ?? error}</Text>
          ) : null}

          <View style={{ height: spacing.md }} />
          <Button title="Créer mon compte" onPress={submit} loading={loading} />

          <Pressable onPress={goLogin} style={{ marginTop: spacing.xl, alignItems: 'center' }}>
            <Text style={styles.footerText}>
              Déjà un compte ? <Text style={styles.footerLink}>Connexion</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, flexGrow: 1 },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  label: { ...typography.small, color: colors.textMuted, marginTop: spacing.md, marginBottom: spacing.xs },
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
  error: { color: colors.danger, marginTop: spacing.sm, ...typography.small },
  footerText: { ...typography.body, color: colors.textMuted },
  footerLink: { color: colors.primary, fontWeight: '700' },
});
