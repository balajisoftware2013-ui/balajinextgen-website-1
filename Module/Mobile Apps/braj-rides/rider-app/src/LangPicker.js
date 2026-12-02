import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LANGS, useLang } from './i18n';
import { C } from './theme';

export default function LangPicker() {
  const { lang, setLang } = useLang();
  return (
    <View style={s.row}>
      {LANGS.map((l) => (
        <TouchableOpacity key={l.code} onPress={() => setLang(l.code)} style={[s.chip, lang === l.code && s.on]}>
          <Text style={[s.txt, lang === l.code && { color: C.goldInk, fontWeight: '700' }]}>{l.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  on: { backgroundColor: C.gold, borderColor: C.gold },
  txt: { color: C.ink, fontSize: 15 },
});
