import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

// Public values: access is protected by Row Level Security (supabase/cloud.sql).
const URL_BASE = 'https://gywztlxosbeehtusxgbg.supabase.co';
const KEY = 'sb_publishable_vd2leP7_KVafmrVOQf27-g_xaeuo_x';
const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm w-full';
const button = 'px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold disabled:opacity-50';

const call = async (path: string, token?: string, body?: unknown, prefer?: string) => {
  const res = await fetch(URL_BASE + path, {
    method: body ? 'POST' : 'GET',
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
  const { db, restoreDatabase } = useApp();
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
    return 'Connecté au compte en ligne.';
  });
  const signUp = () => run(async () => {
    const s = await call('/auth/v1/signup', undefined, { email, password });
    if (s.access_token) setToken(s.access_token);
    return s.access_token ? 'Compte créé et connecté.' : 'Compte créé. Confirmez votre e-mail, puis connectez-vous.';
  });
  const remote = async () => (await call('/rest/v1/user_data?select=data,updated_at', token))[0];
  const when = (d: string) => new Date(d).toLocaleString('fr-FR');

  const upload = () => run(async () => {
    const old = await remote();
    if (old && !confirm(`Remplacer la version en ligne du ${when(old.updated_at)} ?`)) return 'Envoi annulé.';
    // Local logins are never uploaded.
    await call('/rest/v1/user_data?on_conflict=user_id', token,
      { data: { ...db, users: [], currentUserId: null }, updated_at: new Date().toISOString() },
      'resolution=merge-duplicates,return=minimal');
    return 'Données envoyées en ligne.';
  });
  const download = () => run(async () => {
    const row = await remote();
    if (!row) return 'Aucune donnée en ligne.';
    if (!confirm(`Remplacer les données de cet appareil par la version du ${when(row.updated_at)} ?`)) return 'Récupération annulée.';
    restoreDatabase({ ...row.data, users: db.users, currentUserId: db.currentUserId });
    return 'Données récupérées.';
  });

  return (
    <div className="space-y-2 border-t border-slate-200 pt-4">
      <h2 className="font-bold text-slate-900">Données en ligne (Supabase)</h2>
      {!token ? (
        <>
          <input className={box} type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={box} type="password" placeholder="Mot de passe du compte en ligne" value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex gap-2">
            <button className={button} disabled={busy} onClick={signIn}>Se connecter</button>
            <button className={button} disabled={busy} onClick={signUp}>Créer le compte</button>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <button className={button} disabled={busy} onClick={upload}>Envoyer en ligne</button>
          <button className={button} disabled={busy} onClick={download}>Récupérer</button>
          <button className={button} disabled={busy} onClick={() => setToken('')}>Déconnecter</button>
        </div>
      )}
      <p className="text-sm">{status}</p>
    </div>
  );
};
