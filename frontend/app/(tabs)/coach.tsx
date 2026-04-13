import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { COLORS, SPACING } from '../../utils/theme';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export default function Coach() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: "Namaste! I'm Glo, your AI yoga coach. How can I help with your practice today?" },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const suggestions = [
    'Suggest a morning routine',
    'Help with Downward Dog',
    'Stress relief poses',
    'Meditation for beginners',
  ];

  const sendMessage = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || loading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: msg }]);
    setLoading(true);

    try {
      const { data } = await api.post('/chat', { message: msg, session_id: sessionId });
      setSessionId(data.session_id);
      setMessages(prev => [...prev, { role: 'assistant', text: data.response }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', text: "I'm having trouble connecting. Please try again." }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Image
          source={{ uri: 'https://static.prod-images.emergentagent.com/jobs/bf52023f-8438-4637-8748-77138bc02460/images/363e4efac2bcd1659d1a68518d8edde6329cd773a33a288e7bd16eec63a7fda1.png' }}
          style={styles.avatar}
        />
        <View>
          <Text style={styles.headerTitle}>Glo AI Coach</Text>
          <Text style={styles.headerSub}>Powered by GPT-5.2</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.chatArea}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((msg, i) => (
            <View key={i} testID={`chat-msg-${i}`} style={[styles.bubble, msg.role === 'user' ? styles.userBubble : styles.aiBubble]}>
              {msg.role === 'assistant' && (
                <Image
                  source={{ uri: 'https://static.prod-images.emergentagent.com/jobs/bf52023f-8438-4637-8748-77138bc02460/images/363e4efac2bcd1659d1a68518d8edde6329cd773a33a288e7bd16eec63a7fda1.png' }}
                  style={styles.bubbleAvatar}
                />
              )}
              <View style={[styles.bubbleContent, msg.role === 'user' ? styles.userBubbleContent : styles.aiBubbleContent]}>
                <Text style={[styles.bubbleText, msg.role === 'user' ? styles.userBubbleText : styles.aiBubbleText]}>{msg.text}</Text>
              </View>
            </View>
          ))}
          {loading && (
            <View style={[styles.bubble, styles.aiBubble]}>
              <Image
                source={{ uri: 'https://static.prod-images.emergentagent.com/jobs/bf52023f-8438-4637-8748-77138bc02460/images/363e4efac2bcd1659d1a68518d8edde6329cd773a33a288e7bd16eec63a7fda1.png' }}
                style={styles.bubbleAvatar}
              />
              <View style={styles.aiBubbleContent}>
                <ActivityIndicator size="small" color={COLORS.primaryMuted} />
              </View>
            </View>
          )}
          {messages.length <= 1 && !loading && (
            <View style={styles.suggestions}>
              <Text style={styles.suggestionsTitle}>Try asking</Text>
              {suggestions.map((s, i) => (
                <TouchableOpacity key={i} testID={`suggestion-${i}`} style={styles.suggestionChip} onPress={() => sendMessage(s)}>
                  <Text style={styles.suggestionText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={styles.inputBar}>
          <TextInput
            testID="coach-input"
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="Ask your yoga coach..."
            placeholderTextColor={COLORS.textMuted}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            testID="coach-send-btn"
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            <Ionicons name="send" size={18} color={input.trim() && !loading ? COLORS.background : COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, gap: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.borderSubtle },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  headerTitle: { fontSize: 18, fontWeight: '500', color: COLORS.textHeadline },
  headerSub: { fontSize: 12, color: COLORS.textMuted },
  chatArea: { flex: 1 },
  chatContent: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, gap: SPACING.md },
  bubble: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'flex-end' },
  userBubble: { justifyContent: 'flex-end' },
  aiBubble: { justifyContent: 'flex-start' },
  bubbleAvatar: { width: 24, height: 24, borderRadius: 12 },
  bubbleContent: { maxWidth: '78%', borderRadius: 16, padding: 14 },
  userBubbleContent: { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.primaryMuted, borderBottomRightRadius: 4, alignSelf: 'flex-end' },
  aiBubbleContent: { backgroundColor: COLORS.surface2, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  userBubbleText: { color: COLORS.textHeadline },
  aiBubbleText: { color: COLORS.textBody },
  suggestions: { paddingTop: SPACING.lg, gap: SPACING.sm },
  suggestionsTitle: { fontSize: 14, color: COLORS.textMuted, marginBottom: SPACING.xs },
  suggestionChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, alignSelf: 'flex-start' },
  suggestionText: { color: COLORS.textBody, fontSize: 14 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.borderSubtle, gap: SPACING.sm },
  textInput: { flex: 1, backgroundColor: COLORS.surface1, borderWidth: 1, borderColor: COLORS.borderSubtle, borderRadius: 20, paddingHorizontal: SPACING.md, paddingVertical: 10, color: COLORS.textHeadline, fontSize: 15, maxHeight: 100 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { backgroundColor: COLORS.surface2 },
});
