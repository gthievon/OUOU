import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/ScreenContainer';
import { Button } from '../../components/Button';
import { colors, spacing, typography } from '../../theme';
import { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export function WelcomeScreen({ navigation }: Props) {
  return (
    <ScreenContainer style={styles.bg}>
      <View style={styles.center}>
        <Text style={styles.logo}>OUOU</Text>
        <Text style={styles.tagline}>Et toi, t'es plutôt ça… ou ça ?</Text>
        <Text style={styles.sub}>
          Réponds à des questions simples et rencontre les personnes qui te ressemblent vraiment.
        </Text>
      </View>
      <View style={styles.actions}>
        <Button
          title="Créer un compte"
          onPress={() => navigation.navigate('Register')}
        />
        <View style={{ height: spacing.md }} />
        <Button
          title="J'ai déjà un compte"
          variant="ghost"
          onPress={() => navigation.navigate('Login')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.primary },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  logo: {
    fontSize: 64,
    fontWeight: '900',
    color: colors.textInverse,
    letterSpacing: 4,
    marginBottom: spacing.sm,
  },
  tagline: {
    ...typography.h2,
    color: colors.textInverse,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  sub: {
    ...typography.body,
    color: '#FFE0E8',
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  actions: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
});
