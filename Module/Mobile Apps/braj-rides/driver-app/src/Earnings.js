import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View, StyleSheet } from 'react-native';
import { api } from './api';
import { useT, rupees } from './i18n';
import { C } from './theme';

export default function Earnings() {
  const t = useT();
  const [e, setE] = useState(null);
  useEffect(() => { api('/driver/earnings').then(setE).catch(() => {}); }, []);
  if (!e) return null;
  const Box = ({ label, value, warn }) => (<View style={[s.box, warn && { borderColor: C.gold, backgroundColor: '#FBEFD0' }]}><Text style={s.v}>{value}</Text><Text style={s.l}>{label}</Text></View>);
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={s.grid}>
        <Box label={t('today')} value={rupees(e.today_paise)} />
        <Box label={t('week')} value={rupees(e.week_paise)} />
        <Box label={`${t('rides')} · ${t('today')}`} value={String(e.rides_today)} />
        <Box label={t('wallet')} value={rupees(e.wallet_paise)} />
        <Box label={t('owed')} value={rupees(e.commission_due_paise)} warn={+e.commission_due_paise > 30000} />
      </View>
      {e.payouts.map((p, i) => (<View key={i} style={s.row}><Text style={s.rowTxt}>{new Date(p.period_end).toLocaleDateString('en-IN')}</Text><Text style={s.rowTxt}>{rupees(p.amount_paise)} · {p.status === 'paid' ? '✓' : '…'}</Text></View>))}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  box: { width: '48%', backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 14 }, v: { fontSize: 26, fontWeight: '800', color: C.ink }, l: { color: C.muted, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }, rowTxt: { color: C.ink, fontSize: 16 },
});
