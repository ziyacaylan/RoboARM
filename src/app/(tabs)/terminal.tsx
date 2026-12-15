import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Card, CardTitle } from '@/components/ui';
import { colors, radius } from '@/lib/theme';
import { isOnline, useRobot, type LogEntry } from '@/state/RobotContext';

const QUICK = ['?', 'H', 'V:50', 'P:90,90,90,90,90,60'];
const dirColor = { tx: colors.accent, rx: colors.success, sys: colors.textMuted } as const;
const dirLabel = { tx: '→', rx: '←', sys: '•' } as const;

export default function TerminalScreen() {
  const r = useRobot();
  const [text, setText] = useState('');
  const list = useRef<FlatList<LogEntry>>(null);
  const online = isOnline(r.status);

  const submit = (line = text) => {
    r.sendRaw(line);
    setText('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen scroll={false}>
        <Card style={{ flex: 1 }}>
          <CardTitle
            icon="terminal-outline"
            title="SERİ TERMİNAL"
            right={
              <Pressable onPress={r.clearLog} hitSlop={8}>
                <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
              </Pressable>
            }
          />
          <FlatList
            ref={list}
            data={r.log}
            keyExtractor={(l) => String(l.id)}
            onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
            style={styles.log}
            renderItem={({ item }) => (
              <Text style={[styles.line, { color: dirColor[item.dir] }]}>
                <Text style={styles.time}>{new Date(item.t).toLocaleTimeString('tr-TR')} </Text>
                {dirLabel[item.dir]} {item.text}
              </Text>
            )}
            ListEmptyComponent={<Text style={styles.time}>Henüz veri yok.</Text>}
          />
          <View style={styles.quick}>
            {QUICK.map((q) => (
              <Pressable key={q} onPress={() => submit(q)} disabled={!online} style={[styles.chip, !online && { opacity: 0.4 }]}>
                <Text style={styles.chipText}>{q}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => submit()}
              placeholder={online ? 'Komut yazın (örn. S0:90)' : 'Önce bağlanın'}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={online}
              style={styles.input}
            />
            <Pressable onPress={() => submit()} disabled={!online} style={[styles.send, !online && { opacity: 0.4 }]}>
              <Ionicons name="send" size={18} color="#fff" />
            </Pressable>
          </View>
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
const styles = StyleSheet.create({
  log: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.sm, padding: 10 },
  line: { fontFamily: mono, fontSize: 13, lineHeight: 19 },
  time: { color: colors.textMuted, fontFamily: mono, fontSize: 11 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { color: colors.text, fontFamily: mono, fontSize: 12 },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  input: {
    flex: 1,
    color: colors.text,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: mono,
  },
  send: { backgroundColor: colors.accent, borderRadius: radius.sm, width: 46, alignItems: 'center', justifyContent: 'center' },
});
