import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export const Budgets: React.FC = () => {
  const { activeClient, db, updateClient, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  if (!activeClient) return null;
  const budgets = activeClient.budgets ?? {};
  const journals = db.journals.filter((j) => j.clientId === activeClient.id && j.date.startsWith(period) && j.source !== 'OPENING');
  const actual = (id: string) =>
    journals.reduce((s, j) => s + j.lines.reduce((t, l) => t + (l.accountId === id ? l.debit - l.credit : 0), 0), 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">{L("Budgets : prévu et réalisé", "Budgets: planned and actual")}</h1>
      <input type="month" className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={period} onChange={(e) => setPeriod(e.target.value)} />
      <table className="w-full text-sm bg-white border border-slate-200">
        <thead><tr className="text-left text-xs text-slate-500">{[L("Compte de charge", "Expense account"), L("Budget", "Budget"), L("Réalisé", "Actual"), L("Reste", "Remaining")].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>
          {activeClient.accounts.filter((a) => a.type === 'EXPENSE').map((a) => {
            const key = `${period}:${a.id}`;
            const planned = budgets[key] ?? 0;
            const spent = actual(a.id);
            return (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="p-3">{a.code} · {a.name}</td>
                <td className="p-3">
                  <input type="number" min="0" className="border border-slate-200 rounded px-2 py-1 w-28" value={budgets[key] ?? ''}
                    onChange={(e) => updateClient({ budgets: { ...budgets, [key]: Number(e.target.value) } })} />
                </td>
                <td className="p-3">{spent.toFixed(2)}</td>
                <td className={`p-3 ${planned && spent > planned ? 'text-red-600 font-semibold' : ''}`}>{planned ? (planned - spent).toFixed(2) : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
