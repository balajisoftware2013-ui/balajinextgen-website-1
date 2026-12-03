import React from 'react';
import { Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { api } from './api';
import { useT } from './i18n';
import LangPicker from './LangPicker';
import { C } from './theme';

export default function Settings({ onLogout, onClose }) {
  const t = useT();
  const del = () => Alert.alert(t('deleteAcct'), t('deleteAsk'), [
    { text: t('no') },
    { text: t('yes'), style: 'destructive', onPress: async () => {
      try { await api('/driver/me', { method: 'DELETE' }); onLogout(); } catch (e) { Alert.alert('', e.message); }
    } },
  ]);
  return (
    <ScrollView contentContainerStyle={s.pad}>
      {onClose ? <TouchableOpacity onPress={onClose}><Text style={s.back}>‹ {t('back')}</Text></TouchableOpacity> : null}
      <Text style={s.h}>{t('settings')}</Text>
      <Text style={s.label}>{t('language')}</Text>
      <LangPicker />
      <TouchableOpacity style={s.btn} onPress={onLogout}><Text style={s.btnTxt}>{t('logout')}</Text></TouchableOpacity>
      <TouchableOpacity onPress={del}><Text style={s.del}>{t('deleteAcct')}</Text></TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  pad: { padding: 20 },
  back: { color: C.yamuna, fontSize: 16, marginBottom: 8 },
  h: { fontSize: 24, fontWeight: '800', color: C.ink, marginBottom: 16 },
  label: { color: C.muted, marginBottom: 8, fontSize: 15 },
  btn: { backgroundColor: C.gold, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  btnTxt: { color: C.goldInk, fontSize: 17, fontWeight: '700' },
  del: { color: C.bad, textAlign: 'center', marginTop: 28, fontSize: 16 },
});
