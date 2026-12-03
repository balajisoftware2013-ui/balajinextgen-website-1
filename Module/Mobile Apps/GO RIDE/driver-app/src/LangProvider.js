import React, { useEffect, useState, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { getLocales } from 'expo-localization';
import { LangCtx, LANGS, setCurrentLang } from './i18n';
import { api, getToken } from './api';

// English is the default. If the phone is set to a language we support, use that.
const fromDevice = () => {
  try {
    const c = getLocales()?.[0]?.languageCode;
    if (LANGS.some((l) => l.code === c)) return c;
  } catch {}
  return 'en';
};

export default function LangProvider({ children }) {
  const [lang, setLangState] = useState('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      let saved = null;
      try { saved = await SecureStore.getItemAsync('lang'); } catch {}
      const next = LANGS.some((l) => l.code === saved) ? saved : fromDevice();
      setCurrentLang(next); setLangState(next); setReady(true);
    })();
  }, []);

  const setLang = useCallback(async (code) => {
    setCurrentLang(code); setLangState(code);
    try { await SecureStore.setItemAsync('lang', code); } catch {}
    try { if (await getToken()) await api('/driver/me', { method: 'PATCH', body: { lang: code } }); } catch {}
  }, []);

  if (!ready) return null;
  return <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>;
}
