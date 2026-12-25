import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Team } from './Team';

// Public values: access is protected by Row Level Security (supabase/cloud.sql).
const URL_BASE = 'https://gywztlxosbeehtusxgbg.supabase.co';
const KEY = 'sb_publishable_vd2leP7_KVafmrVOQf27-g_xaeuo_x';
const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm w-full';
const button = 'px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold disabled:opacity-50';

export const call = async (path: string, token?: string, body?: unknown, prefer?: string, method?: string) => {
  const res = await fetch(URL_BASE + path, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: {
      apikey: KEY,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.msg || data?.message || data?.error_description || `Erreur ${res.status}`);
  return data;
};

export const CloudSync: React.FC = () => {
  const { db, restoreDatabase, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    try {
      setStatus(await action());
    } catch (e) {
      setStatus(`Échec : ${e instanceof Error ? e.message : 'réseau'}`);
    } finally {
      setBusy(false);
    }
  };

  const signIn = () => run(async () => {
    const s = await call('/auth/v1/token?grant_type=password', undefined, { email, password });
    setToken(s.access_token);
    setPassword('');
    return L("Connecté au compte en ligne.", "Signed in to the online account.");
  });
  const signUp = () => run(async () => {
    const s = await call('/auth/v1/signup', undefined, { email, password });
    if (s.access_token) setToken(s.access_token);
    return s.access_token ? L("Compte créé et connecté.", "Account created and signed in.") : L("Compte créé. Confirmez votre e-mail, puis connectez-vous.", "Account created. Confirm your email, then sign in.");
  });
  const remote = async () => (await call('/rest/v1/user_data?select=data,updated_at', token))[0];
  const when = (d: string) => new Date(d).toLocaleString('fr-FR');

  const upload = () => run(async () => {
    const old = await remote();
    if (old && !confirm(`Remplacer la version en ligne du ${when(old.updated_at)} ?`)) return L("Envoi annulé.", "Upload cancelled.");
    // Local logins are never uploaded.
    await call('/rest/v1/user_data?on_conflict=user_id', token,
      { data: { ...db, users: [], currentUserId: null }, updated_at: new Date().toISOString() },
      'resolution=merge-duplicates,return=minimal');
    return L("Données envoyées en ligne.", "Data uploaded.");
  });
  const download = () => run(async () => {
    const row = await remote();
    if (!row) return L("Aucune donnée en ligne.", "No online data.");
    if (!confirm(`Remplacer les données de cet appareil par la version du ${when(row.updated_at)} ?`)) return L("Récupération annulée.", "Download cancelled.");
    restoreDatabase({ ...row.data, users: db.users, currentUserId: db.currentUserId });
    return L("Données récupérées.", "Data downloaded.");
  });

  return (
    <div className="space-y-2 border-t border-slate-200 pt-4">
      <h2 className="font-bold text-slate-900">{L("Données en ligne (Supabase)", "Online data (Supabase)")}</h2>
      {!token ? (
        <>
          <input className={box} type="email" placeholder={L("E-mail", "Email")} value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={box} type="password" placeholder={L("Mot de passe du compte en ligne", "Online account password")} value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex gap-2">
            <button className={button} disabled={busy} onClick={signIn}>{L("Se connecter", "Sign in")}</button>
            <button className={button} disabled={busy} onClick={signUp}>{L("Créer le compte", "Create account")}</button>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <button className={button} disabled={busy} onClick={upload}>{L("Envoyer en ligne", "Upload")}</button>
          <button className={button} disabled={busy} onClick={download}>{L("Récupérer", "Download")}</button>
          <button className={button} disabled={busy} onClick={() => setToken('')}>{L("Déconnecter", "Sign out")}</button>
        </div>
      )}
      {token && <Team token={token} />}
      <p className="text-sm">{status}</p>
    </div>
  );
};
