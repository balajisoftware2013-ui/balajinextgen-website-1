import React, { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, StyleSheet, Alert, View } from 'react-native';
import { api } from './api';
import { useT } from './i18n';
import { C } from './theme';

export default function Register({ me, onDone }) {
  const t = useT();
  const [f, setF] = useState({ name: me.name || '', vehicleType: me.vehicle_type || 'erickshaw', vehicleNo: me.vehicle_no || '', aadhaarLast4: '', dlNo: '', rcNo: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const submit = async () => {
    setBusy(true);
    try { await api('/driver/register', { method: 'POST', body: { ...f, seats: f.vehicleType === 'bike' ? 1 : 4 } }); onDone(); }
    catch (e) { Alert.alert('', e.message); }
    setBusy(false);
  };
  const field = (k, label, p = {}) => (<React.Fragment key={k}><Text style={s.label}>{label}</Text><TextInput style={s.input} value={f[k]} onChangeText={set(k)} {...p} /></React.Fragment>);
  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <Text style={s.h}>{t('register')}</Text>
      {me.kyc_status === 'rejected' && me.kyc_note ? <Text style={s.rej}>{me.kyc_note}</Text> : null}
      {field('name', t('name'))}
      <Text style={s.label}>{t('vehicle')}</Text>
      <View style={s.row}>{['bike', 'erickshaw', 'auto', 'cab'].map((v) => (
        <TouchableOpacity key={v} onPress={() => set('vehicleType')(v)} style={[s.chip, f.vehicleType === v && s.chipOn]}><Text>{t(v)}</Text></TouchableOpacity>))}</View>
      {field('vehicleNo', t('vehNo'), { autoCapitalize: 'characters' })}
      {field('aadhaarLast4', t('aadhaar'), { keyboardType: 'number-pad', maxLength: 4 })}
      {field('dlNo', t('dl'), { autoCapitalize: 'characters' })}
      {field('rcNo', t('rc'), { autoCapitalize: 'characters' })}
      <TouchableOpacity style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit}><Text style={s.btnTxt}>{t('submit')}</Text></TouchableOpacity>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  h: { fontSize: 24, fontWeight: '800', color: C.ink, marginBottom: 12 }, rej: { backgroundColor: '#F8E1DF', color: C.bad, padding: 10, borderRadius: 8, marginBottom: 12 },
  label: { color: C.muted, marginBottom: 4, marginTop: 8 }, input: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 8, padding: 11, fontSize: 17 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper }, chipOn: { backgroundColor: C.gold, borderColor: C.gold },
  btn: { backgroundColor: C.gold, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20 }, btnTxt: { color: C.goldInk, fontWeight: '800', fontSize: 17 },
});
