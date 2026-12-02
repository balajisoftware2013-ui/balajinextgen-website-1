import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { api, setToken } from './api';
import { useT, useLang } from './i18n';
import LangPicker from './LangPicker';
import { C } from './theme';

export default function Login({ onDone }) {
  const t = useT();
  const { lang } = useLang();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { Alert.alert('', e.message); } setBusy(false); };

  const sendOtp = () => run(async () => {
    const r = await api('/auth/otp/request', { method: 'POST', body: { phone } });
    setSent(true);
    if (r.dev_otp) setCode(r.dev_otp); // dev mode only
  });
  const verify = () => run(async () => {
    const r = await api('/auth/otp/verify', { method: 'POST', body: { phone, code, role: 'rider', lang } });
    await setToken(r.token);
    onDone();
  });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.root}>
      <Text style={s.brand}>{t('appName')}</Text>
      <LangPicker />
      <Text style={s.label}>{t('phone')}</Text>
      <TextInput style={s.input} keyboardType="number-pad" maxLength={10} value={phone} onChangeText={setPhone} editable={!sent} placeholder="98XXXXXXXX" />
      {sent && <>
        <Text style={s.label}>{t('otp')}</Text>
        <TextInput style={s.input} keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode} />
      </>}
      <TouchableOpacity style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={sent ? verify : sendOtp}>
        <Text style={s.btnTxt}>{sent ? t('verify') : t('sendOtp')}</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.mist, padding: 24, justifyContent: 'center' },
  brand: { fontSize: 34, fontWeight: '800', color: C.yamuna, marginBottom: 16 },
  langRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  lang: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper },
  langOn: { backgroundColor: C.gold, borderColor: C.gold },
  langTxt: { color: C.ink },
  label: { color: C.muted, marginBottom: 4, fontSize: 15 },
  input: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 8, padding: 12, fontSize: 18, marginBottom: 14 },
  btn: { backgroundColor: C.gold, padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  btnTxt: { color: C.goldInk, fontSize: 17, fontWeight: '700' },
});
