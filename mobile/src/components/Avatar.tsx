import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../theme';

interface Props {
  uri?: string | null;
  name?: string;
  size?: number;
}

export function Avatar({ uri, name, size = 48 }: Props) {
  const initial = (name?.trim()[0] ?? '?').toUpperCase();
  const style = {
    width: size,
    height: size,
    borderRadius: radii.pill,
  };

  if (uri) {
    return <Image source={{ uri }} style={[style, styles.image]} />;
  }
  return (
    <View style={[style, styles.fallback]}>
      <Text style={[styles.initial, { fontSize: size * 0.4 }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.bgAlt },
  fallback: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    color: colors.textInverse,
    fontWeight: '700',
  },
});
