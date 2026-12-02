import React, { useEffect, useState, useCallback } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ActivityIndicator, StatusBar, StyleSheet, Modal } from 'react-native';
import { useT } from './src/i18n';
import LangProvider from './src/LangProvider';
import Settings from './src/Settings';
import { api, getToken, setToken } from './src/api';
import { C } from './src/theme';
import Login from './src/Login';
import Register from './src/Register';
import Home from './src/Home';
import Earnings from './src/Earnings';

function Shell({ onLogout }) {
  const t = useT();
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState('home');
  const [showSettings, setShowSettings] = useState(false);
  const load = useCallback(() => api('/driver/me').then(setMe).catch((e) => e.code === 401 && onLogout()), []);
  useEffect(() => { load(); }, []);

  if (!me) return <View style={s.center}><ActivityIndicator size="large" color={C.yamuna} /></View>;
  const approved = me.kyc_status === 'approved';

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.yamuna} />
      <Modal visible={showSettings} animationType="slide" onRequestClose={() => setShowSettings(false)}>
        <SafeAreaView style={s.root}><Settings onLogout={onLogout} onClose={() => setShowSettings(false)} /></SafeAreaView>
      </Modal>
      <View style={s.bar}>
        <Text style={s.title}>{t('appName')}</Text>
        <TouchableOpacity onPress={() => setShowSettings(true)}><Text style={s.link}>{t('settings')}</Text></TouchableOpacity>
      </View>
      {!me.vehicle_type || me.kyc_status === 'rejected' ? <Register me={me} onDone={load} />
        : !approved ? (
          <View style={s.pend}>
            <Text style={s.pendTxt}>{t('pending')}</Text>
            <TouchableOpacity style={s.btn} onPress={load}><Text style={s.btnTxt}>{t('refresh')}</Text></TouchableOpacity>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>{tab === 'home' ? <Home /> : <Earnings />}</View>
            <View style={s.tabs}>
              {[['home', t('home')], ['earn', t('earnings')]].map(([k, label]) => (
                <TouchableOpacity key={k} style={[s.tab, tab === k && s.tabOn]} onPress={() => setTab(k)}><Text style={[s.tabTxt, tab === k && { fontWeight: '800' }]}>{label}</Text></TouchableOpacity>
              ))}
            </View>
          </View>
        )}
    </SafeAreaView>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => { getToken().then((tk) => { setSignedIn(!!tk); setReady(true); }); }, []);
  const logout = async () => { await setToken(null); setSignedIn(false); };
  if (!ready) return <View style={s.center}><ActivityIndicator size="large" color={C.yamuna} /></View>;
  return <LangProvider>{signedIn ? <Shell onLogout={logout} /> : <Login onDone={() => setSignedIn(true)} />}</LangProvider>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.mist },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { backgroundColor: C.yamuna, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 19, fontWeight: '700' }, link: { color: '#CFE3E6', fontSize: 15 },
  pend: { flex: 1, padding: 24, justifyContent: 'center' }, pendTxt: { fontSize: 18, color: C.ink, marginBottom: 16, lineHeight: 26 },
  btn: { backgroundColor: C.gold, padding: 14, borderRadius: 8, alignItems: 'center' }, btnTxt: { color: C.goldInk, fontWeight: '700', fontSize: 16 },
  tabs: { flexDirection: 'row', backgroundColor: C.paper, borderTopWidth: 1, borderColor: C.line },
  tab: { flex: 1, padding: 14, alignItems: 'center' }, tabOn: { borderTopWidth: 3, borderColor: C.gold }, tabTxt: { color: C.ink, fontSize: 16 },
});
