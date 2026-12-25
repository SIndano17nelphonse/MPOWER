import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';
const r2 = (n: number) => Math.round(n * 100) / 100;

// Brackets "floor:rate%" applied progressively, e.g. "0:0; 1000:10".
const progressive = (base: number, text: string) => {
  const b = text.split(';').map((p) => p.split(':').map(Number)).sort((x, y) => x[0] - y[0]);
  return r2(b.reduce((sum, [floor, rate], i) => sum + Math.max(0, Math.min(base, b[i + 1]?.[0] ?? Infinity) - floor) * rate / 100, 0));
};

export const Payroll: React.FC = () => {
  const { activeClient, postPayroll } = useApp();
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [f, setF] = useState({ employee: '', employer: '', brackets: '' });
  const [extra, setExtra] = useState<Record<string, { bonus?: string; held?: string }>>({});
  const [slipId, setSlipId] = useState('');
  if (!activeClient) return null;
  const valid = f.employee !== '' && f.employer !== '' && /^\s*\d+(\.\d+)?\s*:\s*\d+(\.\d+)?(\s*;\s*\d+(\.\d+)?\s*:\s*\d+(\.\d+)?)*\s*$/.test(f.brackets)
    && [f.employee, f.employer].every((v) => Number(v) >= 0 && Number(v) <= 100);
  const slips = (activeClient.records?.['Employés'] ?? []).map((e) => {
    const base = r2(Number(e['Salaire de base']) || 0);
    const bonus = r2(Math.max(0, Number(extra[`${period}:${e.id}`]?.bonus) || 0));
    const deductions = r2(Math.max(0, Number(extra[`${period}:${e.id}`]?.held) || 0));
    const gross = r2(base + bonus);
    const employee = r2(gross * Number(f.employee) / 100);
    const employer = r2(gross * Number(f.employer) / 100);
    const tax = valid ? progressive(gross - employee, f.brackets) : 0;
    return { id: e.id, name: e['Nom complet'], base, bonus, deductions, gross, employee, employer, tax, net: r2(gross - employee - tax - deductions) };
  });
  const sum = (k: 'gross' | 'employee' | 'employer' | 'tax' | 'deductions') => r2(slips.reduce((s, x) => s + x[k], 0));

  const post = () => {
    if (!valid || !(sum('gross') > 0) || !period) return alert('Saisissez les taux, les tranches et les salaires.');
    if (slips.some((s) => s.net < 0)) return alert('Une retenue dépasse le salaire.');
    if (!confirm(`Comptabiliser la paie ${period} ?`)) return;
    const error = postPayroll(period, { gross: sum('gross'), employee: sum('employee'), employer: sum('employer'), tax: sum('tax'), deductions: sum('deductions') });
    if (error) alert(error);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">Paie</h1>
      <p className="text-xs text-slate-500">Aucun taux officiel n’est préenregistré : faites valider vos taux par un comptable. Les employés viennent du registre RH.</p>
      <div className="flex flex-wrap gap-2">
        <input type="month" className={box} value={period} onChange={(e) => setPeriod(e.target.value)} />
        <input type="number" className={box} placeholder="Cotisation salarié %" value={f.employee} onChange={(e) => setF({ ...f, employee: e.target.value })} />
        <input type="number" className={box} placeholder="Cotisation patronale %" value={f.employer} onChange={(e) => setF({ ...f, employer: e.target.value })} />
        <input className={`${box} w-80`} placeholder="Tranches d’impôt seuil:taux ; seuil:taux" value={f.brackets} onChange={(e) => setF({ ...f, brackets: e.target.value })} />
      </div>
      <table className="w-full text-sm bg-white border border-slate-200">
        <thead><tr className="text-left text-xs text-slate-500">{['Employé', 'Prime', 'Retenue', 'Brut', 'Cotisation', 'Impôt', 'Net', 'Bulletin'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>
          {slips.map((s) => (
            <tr key={s.id} className="border-t border-slate-100">
              <td className="p-3">{s.name}</td>
              {(['bonus', 'held'] as const).map((k) => (
                <td key={k} className="p-3"><input type="number" min="0" aria-label={k === 'bonus' ? 'Prime' : 'Retenue'} className={`${box} w-24`}
                  value={extra[`${period}:${s.id}`]?.[k] ?? ''}
                  onChange={(e) => setExtra({ ...extra, [`${period}:${s.id}`]: { ...extra[`${period}:${s.id}`], [k]: e.target.value } })} /></td>
              ))}<td className="p-3">{s.gross.toFixed(2)}</td><td className="p-3">{s.employee.toFixed(2)}</td>
              <td className="p-3">{s.tax.toFixed(2)}</td><td className="p-3">{s.net.toFixed(2)}</td>
              <td className="p-3"><button className="underline text-xs" onClick={() => setSlipId(s.id)}>Voir</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {valid && slips.filter((s) => s.id === slipId).map((s) => (
        <div key={s.id} className="space-y-2">
          <style>{'@media print { body * { visibility: hidden } #payslip, #payslip * { visibility: visible } #payslip { position: absolute; top: 0; left: 0 } }'}</style>
          <div id="payslip" className="bg-white text-black border border-slate-200 p-4 text-sm w-80">
            <p className="font-bold">{activeClient.name}</p>
            <p>Bulletin de paie {period} · {s.name}</p>
            {([['Salaire de base', s.base], ['Prime', s.bonus], ['Brut', s.gross], ['Cotisation salarié', -s.employee], ['Impôt', -s.tax], ['Retenue', -s.deductions], ['Net à payer', s.net]] as const).map(([label, v]) => (
              <p key={label} className="flex justify-between"><span>{label}</span><span>{v.toFixed(2)}</span></p>
            ))}
          </div>
          <button className="underline text-sm" onClick={() => window.print()}>Imprimer le bulletin</button>
        </div>
      ))}
      <button className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold" onClick={post}>Comptabiliser la paie</button>
    </div>
  );
};
