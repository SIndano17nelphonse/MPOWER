import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';
const button = 'px-3 py-1 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const Commitments: React.FC = () => {
  const { activeClient, db, currentUser, updateClient } = useApp();
  const empty = { subject: '', account: '', amount: '', date: new Date().toISOString().slice(0, 10) };
  const [f, setF] = useState(empty);
  if (!activeClient) return null;
  const all = activeClient.records ?? {};
  const rows = all['Engagements'] ?? [];
  const save = (next: typeof rows) => updateClient({ records: { ...all, Engagements: next } });

  // Available = monthly budget - posted expenses - approved commitments not yet settled.
  const available = (account: string, month: string) => {
    const spent = db.journals
      .filter((j) => j.clientId === activeClient.id && j.date.startsWith(month) && j.source !== 'OPENING')
      .reduce((s, j) => s + j.lines.reduce((t, l) => t + (l.accountId === account ? l.debit - l.credit : 0), 0), 0);
    const reserved = rows
      .filter((r) => r.status === 'Approuvé' && r.account === account && r.date.startsWith(month))
      .reduce((s, r) => s + Number(r.amount), 0);
    return (activeClient.budgets?.[`${month}:${account}`] ?? 0) - spent - reserved;
  };

  const add = () => {
    if (!f.subject.trim() || !f.account || !(Number(f.amount) > 0) || !f.date) return alert('Saisie incomplète.');
    save([...rows, { ...f, id: crypto.randomUUID(), status: 'En attente', by: '' }]);
    setF(empty);
  };

  const decide = (id: string, status: 'Approuvé' | 'Rejeté' | 'Réglé') => {
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    if (status === 'Approuvé' && Number(row.amount) > available(row.account, row.date.slice(0, 7))) return alert('Budget disponible insuffisant.');
    if (status === 'Réglé' && !confirm('La dépense est-elle bien comptabilisée ?')) return;
    save(rows.map((r) => (r.id === id ? { ...r, status, by: currentUser?.fullName ?? '' } : r)));
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">Engagements de dépenses</h1>
      <p className="text-xs text-slate-500">Définissez d’abord le budget mensuel. Après comptabilisation de la dépense, marquez l’engagement « Réglé ».</p>
      <div className="flex flex-wrap gap-2">
        <input className={box} placeholder="Objet" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
        <select className={box} value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })}>
          <option value="">Compte de charge…</option>
          {activeClient.accounts.filter((a) => a.type === 'EXPENSE').map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}
        </select>
        <input className={box} type="number" placeholder="Montant" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
        <input className={box} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        <button className={button} onClick={add}>Demander</button>
      </div>
      <table className="w-full text-sm bg-white border border-slate-200">
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-slate-100">
              <td className="p-3">{r.date} · {r.subject}</td>
              <td className="p-3">{Number(r.amount).toFixed(2)}</td>
              <td className="p-3">{r.status}{r.by && ` · ${r.by}`}</td>
              <td className="p-3 space-x-1">
                {r.status === 'En attente' && <><button className={button} onClick={() => decide(r.id, 'Approuvé')}>Approuver</button><button className={button} onClick={() => decide(r.id, 'Rejeté')}>Rejeter</button></>}
                {r.status === 'Approuvé' && <button className={button} onClick={() => decide(r.id, 'Réglé')}>Réglé</button>}
              </td>
            </tr>
          ))}
          {!rows.length && <tr><td className="p-3 text-slate-500">Aucun engagement.</td></tr>}
        </tbody>
      </table>
    </div>
  );
};
