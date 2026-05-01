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
import { Avatar } from '../../components/Avatar';
import { listConversations } from '../../api/messages';
import { ConversationSummary } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme';
import { extractApiError } from '../../api/client';
import { AppStackParamList } from '../../navigation/types';
import { connectSocket, getSocket } from '../../sockets/socket';

type Props = NativeStackScreenProps<AppStackParamList, 'MainTabs'>;

function relativeTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} h`;
  const d = Math.floor(hr / 24);
  if (d < 7) return `${d} j`;
  return new Date(iso).toLocaleDateString();
}

export function MatchesScreen({ navigation }: Props) {
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await listConversations();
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
      const sock = await connectSocket();
      sock?.on('message:new', () => {
        void load();
      });
    })();
    return () => {
      const s = getSocket();
      s?.off('message:new');
    };
  }, [load]);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => void load());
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
        <Text style={styles.title}>Tes matches</Text>
        <Text style={styles.sub}>{items.length} conversation(s)</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={items.length === 0 ? styles.emptyList : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>💬</Text>
            <Text style={styles.emptyTitle}>Pas encore de match</Text>
            <Text style={styles.emptyText}>
              Va dans Découverte et like des profils — quand c'est réciproque, la convo
              s'ouvre ici.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const last = item.lastMessage;
          return (
            <Pressable
              onPress={() =>
                navigation.navigate('Chat', {
                  conversationId: item.id,
                  otherDisplayName: item.otherUser.displayName,
                })
              }
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
            >
              <Avatar uri={item.otherUser.avatarUrl} name={item.otherUser.displayName} size={56} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{item.otherUser.displayName}</Text>
                  <Text style={styles.time}>{relativeTime(item.lastMessageAt)}</Text>
                </View>
                <Text numberOfLines={1} style={styles.preview}>
                  {last
                    ? last.content
                    : '✨ Vous avez matché. Lance la conversation !'}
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
  list: { paddingVertical: spacing.sm },
  emptyList: { flexGrow: 1 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyEmoji: { fontSize: 64, marginBottom: spacing.lg },
  emptyTitle: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },
  emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.bg,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  name: { ...typography.h3, color: colors.text },
  time: { ...typography.small, color: colors.textMuted },
  preview: { ...typography.body, color: colors.textMuted, marginTop: 2 },
});
