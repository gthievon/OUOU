import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../../components/ScreenContainer';
import { listMessages, markRead } from '../../api/messages';
import { ChatMessage } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme';
import { extractApiError } from '../../api/client';
import { connectSocket, getSocket } from '../../sockets/socket';
import { useAuthStore } from '../../store/authStore';
import { AppStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Chat'>;

export function ChatScreen({ route, navigation }: Props) {
  const { conversationId, otherDisplayName } = route.params;
  const myUserId = useAuthStore((s) => s.user?.id);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    navigation.setOptions({ title: otherDisplayName });
  }, [navigation, otherDisplayName]);

  const load = useCallback(async () => {
    try {
      const list = await listMessages(conversationId, { limit: 50 });
      setMessages(list);
      void markRead(conversationId);
    } catch (e) {
      Alert.alert('Erreur', extractApiError(e));
    }
  }, [conversationId]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      setLoading(true);
      await load();
      if (!mounted) return;
      setLoading(false);

      const sock = await connectSocket();
      if (!sock) return;
      sock.emit('conversation:join', conversationId);
      sock.emit('message:read', { conversationId });

      sock.on('message:new', (payload: { conversationId: string; message: ChatMessage }) => {
        if (payload.conversationId !== conversationId) return;
        setMessages((prev) =>
          prev.some((m) => m.id === payload.message.id) ? prev : [...prev, payload.message],
        );
        if (payload.message.senderId !== myUserId) {
          sock.emit('message:read', { conversationId });
        }
      });

      sock.on(
        'typing',
        (payload: { conversationId: string; userId: string; typing: boolean }) => {
          if (payload.conversationId !== conversationId) return;
          if (payload.userId === myUserId) return;
          setOtherTyping(payload.typing);
        },
      );

      sock.on('message:read', (payload: { conversationId: string; readerId: string }) => {
        if (payload.conversationId !== conversationId) return;
        if (payload.readerId === myUserId) return;
        setMessages((prev) =>
          prev.map((m) =>
            m.senderId === myUserId && !m.readAt ? { ...m, readAt: new Date().toISOString() } : m,
          ),
        );
      });
    })();

    return () => {
      mounted = false;
      const sock = getSocket();
      sock?.emit('conversation:leave', conversationId);
      sock?.off('message:new');
      sock?.off('typing');
      sock?.off('message:read');
    };
  }, [conversationId, load, myUserId]);

  useEffect(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  }, [messages.length]);

  const onChangeInput = (text: string) => {
    setInput(text);
    const sock = getSocket();
    if (!sock) return;
    sock.emit('typing', { conversationId, typing: true });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      sock.emit('typing', { conversationId, typing: false });
    }, 1500);
  };

  const send = () => {
    const content = input.trim();
    if (!content || sending) return;
    const sock = getSocket();
    if (!sock) {
      Alert.alert('Hors ligne', 'Reconnexion en cours...');
      return;
    }
    setSending(true);
    sock.emit(
      'message:send',
      { conversationId, content },
      (resp: { ok: boolean; messageId?: string; error?: string }) => {
        setSending(false);
        if (!resp.ok) {
          Alert.alert('Erreur', resp.error ?? "Échec de l'envoi");
          return;
        }
        setInput('');
      },
    );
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

  return (
    <ScreenContainer edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← {otherDisplayName}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        style={{ flex: 1 }}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.senderId === myUserId;
            return (
              <View style={[styles.bubbleRow, mine ? styles.bubbleRowMine : styles.bubbleRowOther]}>
                <View
                  style={[
                    styles.bubble,
                    mine ? styles.bubbleMine : styles.bubbleOther,
                  ]}
                >
                  <Text style={[styles.bubbleText, mine && { color: colors.textInverse }]}>
                    {item.content}
                  </Text>
                </View>
                {mine && item.readAt ? <Text style={styles.read}>lu</Text> : null}
              </View>
            );
          }}
          ListFooterComponent={
            otherTyping ? (
              <View style={[styles.bubbleRow, styles.bubbleRowOther]}>
                <View style={[styles.bubble, styles.bubbleOther]}>
                  <Text style={styles.typing}>...</Text>
                </View>
              </View>
            ) : null
          }
        />

        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={onChangeInput}
            placeholder="Ton message..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
            maxLength={2000}
          />
          <Pressable
            onPress={send}
            disabled={!input.trim() || sending}
            style={[
              styles.sendBtn,
              (!input.trim() || sending) && { opacity: 0.4 },
            ]}
          >
            <Text style={styles.sendText}>↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: { ...typography.h3, color: colors.primary },

  messages: { padding: spacing.lg, gap: spacing.sm },
  bubbleRow: { flexDirection: 'column', maxWidth: '80%' },
  bubbleRowMine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubbleRowOther: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: radii.sm,
  },
  bubbleOther: {
    backgroundColor: colors.bgAlt,
    borderBottomLeftRadius: radii.sm,
  },
  bubbleText: { ...typography.body, color: colors.text },
  typing: { ...typography.body, color: colors.textMuted, fontStyle: 'italic' },
  read: { ...typography.small, color: colors.textMuted, marginTop: 2 },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: radii.lg,
    backgroundColor: colors.bgAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    ...typography.body,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: colors.textInverse, fontSize: 24, fontWeight: '700' },
});
