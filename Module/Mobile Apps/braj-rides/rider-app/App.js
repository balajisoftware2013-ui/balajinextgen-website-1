import React, { useEffect, useState, useCallback } from 'react';
import { SafeAreaView, View, Text, ActivityIndicator, TouchableOpacity, StatusBar, StyleSheet } from 'react-native';
import { useT } from './src/i18n';
import LangProvider from './src/LangProvider';
import Settings from './src/Settings';
import { api, getToken, setToken } from './src/api';
import { C } from './src/theme';
import Login from './src/Login';
import Home from './src/Home';
import Track from './src/Track';
import History from './src/History';

function Shell({ onLogout }) {
  const t = useT();
  const [screen, setScreen] = useState('home');
  const [rideId, setRideId] = useState(null);

  // Resume a ride in progress after the app is reopened
  useEffect(() => {
    api('/rider/rides/active').then((r) => { if (r) { setRideId(r.id); setScreen('track'); } }).catch(() => {});
  }, []);

  const openRide = useCallback((id) => { setRideId(id); setScreen('track'); }, []);

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.yamuna} />
      <View style={s.bar}>
        <Text style={s.title}>{t('appName')}</Text>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {screen !== 'home' && screen !== 'track' ? <TouchableOpacity onPress={() => setScreen('home')}><Text style={s.link}>{t('home')}</Text></TouchableOpacity>
            : screen === 'home' ? <>
              <TouchableOpacity onPress={() => setScreen('history')}><Text style={s.link}>{t('history')}</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setScreen('settings')}><Text style={s.link}>{t('settings')}</Text></TouchableOpacity>
            </> : null}
        </View>
      </View>
      {screen === 'home' && <Home onBooked={openRide} />}
      {screen === 'track' && <Track rideId={rideId} onDone={() => setScreen('home')} />}
      {screen === 'history' && <History />}
      {screen === 'settings' && <Settings onLogout={onLogout} />}
    </SafeAreaView>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => { getToken().then((tk) => { setSignedIn(!!tk); setReady(true); }); }, []);
  const logout = async () => { await setToken(null); setSignedIn(false); };

  if (!ready) return <View style={s.center}><ActivityIndicator color={C.yamuna} size="large" /></View>;
  return (
    <LangProvider>
      {signedIn ? <Shell onLogout={logout} /> : <Login onDone={() => setSignedIn(true)} />}
    </LangProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.mist },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { backgroundColor: C.yamuna, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  link: { color: '#CFE3E6', fontSize: 15 },
});
