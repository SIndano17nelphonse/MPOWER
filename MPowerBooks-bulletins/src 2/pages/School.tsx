import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';
const button = 'px-3 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const School: React.FC = () => {
  const { activeClient, db, updateClient, postSchool, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [student, setStudent] = useState({ name: '', level: '' });
  const [op, setOp] = useState({ id: '', amount: '', date: new Date().toISOString().slice(0, 10) });
  if (!activeClient) return null;
  const all = activeClient.records ?? {};
  const students = all['Élèves'] ?? [];

  // Balance comes from the ledger: fees billed minus payments.
  const total = (id: string, kind: 'fee' | 'payment') =>
    db.journals
      .filter((j) => j.clientId === activeClient.id && j.sourceId === `school:${id}:${kind}`)
      .reduce((s, j) => s + j.lines[0].debit, 0);

  const add = () => {
    if (!student.name.trim()) return;
    updateClient({ records: { ...all, 'Élèves': [...students, { id: crypto.randomUUID(), name: student.name.trim(), level: student.level }] } });
    setStudent({ name: '', level: '' });
  };

  const post = (kind: 'fee' | 'payment') => {
    const amount = Number(op.amount);
    const s = students.find((x) => x.id === op.id);
    if (!s || !(amount > 0) || !op.date) return alert(L("Choisissez un élève, un montant et une date.", "Choose a student, an amount and a date."));
    if (kind === 'payment' && amount > total(s.id, 'fee') - total(s.id, 'payment') + 0.001) return alert(L("Le paiement dépasse le solde dû.", "The payment exceeds the balance due."));
    postSchool(kind, s.id, `${kind === 'fee' ? 'Frais' : 'Paiement'} · ${s.name}`, amount, op.date);
    setOp({ ...op, amount: '' });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">{L("École : frais et débiteurs", "School: fees and debtors")}</h1>
      <div className="flex flex-wrap gap-2">
        <input className={box} placeholder={L("Nom de l’élève", "Student name")} value={student.name} onChange={(e) => setStudent({ ...student, name: e.target.value })} />
        <input className={box} placeholder={L("Classe", "Class")} value={student.level} onChange={(e) => setStudent({ ...student, level: e.target.value })} />
        <button className={button} onClick={add}>{L("Inscrire", "Enrol")}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <select className={box} value={op.id} onChange={(e) => setOp({ ...op, id: e.target.value })}>
          <option value="">{L("Élève…", "Student…")}</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input className={box} type="number" placeholder={L("Montant", "Amount")} value={op.amount} onChange={(e) => setOp({ ...op, amount: e.target.value })} />
        <input className={box} type="date" value={op.date} onChange={(e) => setOp({ ...op, date: e.target.value })} />
        <button className={button} onClick={() => post('fee')}>{L("Facturer les frais", "Bill fees")}</button>
        <button className={button} onClick={() => post('payment')}>{L("Encaisser", "Receive payment")}</button>
      </div>
      <table className="w-full text-sm bg-white border border-slate-200">
        <thead><tr className="text-left text-xs text-slate-500">{[L("Élève", "Student"), L("Classe", "Class"), L("Facturé", "Billed"), L("Payé", "Paid"), L("Solde dû", "Balance due")].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>
          {students.map((s) => {
            const fee = total(s.id, 'fee'), paid = total(s.id, 'payment');
            return (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="p-3">{s.name}</td><td className="p-3">{s.level}</td><td className="p-3">{fee.toFixed(2)}</td>
                <td className="p-3">{paid.toFixed(2)}</td><td className={`p-3 ${fee - paid > 0.001 ? 'text-red-600 font-semibold' : ''}`}>{(fee - paid).toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
