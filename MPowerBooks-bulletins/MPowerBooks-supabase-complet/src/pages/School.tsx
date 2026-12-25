import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';
const button = 'px-3 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const School: React.FC = () => {
  const { activeClient, db, updateClient, postSchool } = useApp();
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
    if (!s || !(amount > 0) || !op.date) return alert('Choisissez un élève, un montant et une date.');
    if (kind === 'payment' && amount > total(s.id, 'fee') - total(s.id, 'payment') + 0.001) return alert('Le paiement dépasse le solde dû.');
    postSchool(kind, s.id, `${kind === 'fee' ? 'Frais' : 'Paiement'} · ${s.name}`, amount, op.date);
    setOp({ ...op, amount: '' });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">École : frais et débiteurs</h1>
      <div className="flex flex-wrap gap-2">
        <input className={box} placeholder="Nom de l’élève" value={student.name} onChange={(e) => setStudent({ ...student, name: e.target.value })} />
        <input className={box} placeholder="Classe" value={student.level} onChange={(e) => setStudent({ ...student, level: e.target.value })} />
        <button className={button} onClick={add}>Inscrire</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <select className={box} value={op.id} onChange={(e) => setOp({ ...op, id: e.target.value })}>
          <option value="">Élève…</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input className={box} type="number" placeholder="Montant" value={op.amount} onChange={(e) => setOp({ ...op, amount: e.target.value })} />
        <input className={box} type="date" value={op.date} onChange={(e) => setOp({ ...op, date: e.target.value })} />
        <button className={button} onClick={() => post('fee')}>Facturer les frais</button>
        <button className={button} onClick={() => post('payment')}>Encaisser</button>
      </div>
      <table className="w-full text-sm bg-white border border-slate-200">
        <thead><tr className="text-left text-xs text-slate-500">{['Élève', 'Classe', 'Facturé', 'Payé', 'Solde dû'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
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
