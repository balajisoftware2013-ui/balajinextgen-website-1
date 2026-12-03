import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { api } from './api';
import { useT } from './i18n';
import { C } from './theme';

// Quick replies are stored as codes and shown to each person in THEIR OWN language,
// so a Bengali rider and a Hindi driver can understand each other without free typing.
export default function QuickChat({ role, rideId, codes, tick }) {
  const t = useT();
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const load = () => api(`/${role}/rides/${rideId}/chat`).then(setMsgs).catch(() => {});
  useEffect(() => { load(); }, [rideId, tick]);
  useEffect(() => { const id = setInterval(load, 6000); return () => clearInterval(id); }, [rideId]);

  const send = async (code) => {
    if (busy) return;
    setBusy(true);
    try { await api(`/${role}/rides/${rideId}/chat`, { method: 'POST', body: { code } }); await load(); }
    catch (e) { Alert.alert('', e.message); }
    setBusy(false);
  };

  return (
    <View style={s.box}>
      {msgs.slice(-3).map((m) => (
        <View key={m.id} style={[s.bubble, m.sender === role ? s.mine : s.theirs]}>
          <Text style={s.txt}>{t('q_' + m.code)}</Text>
        </View>
      ))}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {codes.map((c) => (
          <TouchableOpacity key={c} style={[s.chip, busy && { opacity: 0.5 }]} onPress={() => send(c)}>
            <Text style={s.chipTxt}>{t('q_' + c)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginTop: 8 },
  bubble: { maxWidth: '85%', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, marginBottom: 4 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#FBEFD0' },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#DDEEF3' },
  txt: { color: C.ink, fontSize: 15 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, marginRight: 8, backgroundColor: C.paper },
  chipTxt: { color: C.ink, fontSize: 14 },
});
