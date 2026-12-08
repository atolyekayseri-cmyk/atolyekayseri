import React, { useEffect, useState, useCallback, useRef } from 'react';
import { sb } from './supabase.js';
import Login from './Login.jsx';
import Requests from './Requests.jsx';
import Settings from './Settings.jsx';
import Quotes from './Quotes.jsx';
import { bip } from './util.js';

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = yükleniyor
  const [tab, setTab] = useState('talepler');
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(null);
  const [tick, setTick] = useState(0); // liste yenileme sinyali
  const [quoteFor, setQuoteFor] = useState(null);
  const toastTimer = useRef();

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const refreshUnread = useCallback(async () => {
    const { count } = await sb.from('talepler').select('id', { count: 'exact', head: true }).eq('okundu', false);
    setUnread(count || 0);
  }, []);

  // Canlı bildirim
  useEffect(() => {
    if (!session) return;
    refreshUnread();
    const ch = sb.channel('talepler-canli')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talepler' }, (p) => {
        setTick((t) => t + 1);
        refreshUnread();
        if (p.eventType === 'INSERT') {
          bip();
          setToast(`Yeni talep: ${p.new.ad}`);
          clearTimeout(toastTimer.current);
          toastTimer.current = setTimeout(() => setToast(null), 6000);
        }
      })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [session, refreshUnread]);

  useEffect(() => {
    document.title = unread ? `(${unread}) Atölye Yönetim` : 'Atölye Yönetim';
    if (navigator.setAppBadge) { unread ? navigator.setAppBadge(unread).catch(() => {}) : navigator.clearAppBadge?.().catch(() => {}); }
  }, [unread]);

  if (session === undefined) return <div className="splash">Yükleniyor…</div>;
  if (!session) return <Login />;

  return (
    <div className="app">
      <header className="top">
        <div className="top__brand"><span className="dot" />Atölye Yönetim</div>
        <button className="ghost" onClick={() => sb.auth.signOut()}>Çıkış</button>
      </header>
      {toast && <div className="toast" onClick={() => { setTab('talepler'); setToast(null); }}>🔔 {toast}</div>}
      <main className="content">
        {tab === 'talepler' && <Requests tick={tick} onChange={refreshUnread} onQuote={(r) => { setQuoteFor(r); setTab('teklifler'); }} />}
        {tab === 'teklifler' && <Quotes start={quoteFor} onStarted={() => setQuoteFor(null)} />}
        {tab === 'ayarlar' && <Settings />}
      </main>
      <nav className="tabs">
        <button className={tab === 'talepler' ? 'on' : ''} onClick={() => setTab('talepler')}>
          <svg viewBox="0 0 24 24"><path d="M4 4h16v12H5.2L4 17.2V4zm3 4v2h10V8H7zm0 3.5v2h7v-2H7z"/></svg>
          Talepler{unread > 0 && <b className="badge">{unread}</b>}
        </button>
        <button className={tab === 'teklifler' ? 'on' : ''} onClick={() => setTab('teklifler')}>
          <svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15H6V2zm8 1.500V8h4.500zM9 12v1.800h8V12zm0 3.600v1.800h8v-1.800z"/></svg>
          Teklifler
        </button>
        <button className={tab === 'ayarlar' ? 'on' : ''} onClick={() => setTab('ayarlar')}>
          <svg viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.4 5.1-1.7-1a6.800 6.800 0 0 0 0-1.200l1.700-1-1.800-3.100-1.900.9a7 7 0 0 0-1-.6L15.400 5h-3.600l-.3 2.100c-.4.200-.7.400-1 .6l-1.900-.9L6.800 9.900l1.700 1a6.800 6.800 0 0 0 0 1.200l-1.700 1 1.800 3.100 1.900-.9c.3.200.7.400 1 .6l.3 2.100h3.600l.3-2.100c.4-.2.700-.4 1-.6l1.900.9z"/></svg>
          Ayarlar
        </button>
      </nav>
    </div>
  );
}
