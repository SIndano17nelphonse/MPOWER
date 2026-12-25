import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const fmt = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const input = 'border border-slate-200 rounded-lg px-3 py-2 text-sm w-full';
const button = 'px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const FixedAssets: React.FC = () => {
  const { activeClient, db, addFixedAsset, postDepreciation, disposeAsset } = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const empty = { name: '', acquired: today, cost: '', residual: '0', months: '36' };
  const [f, setF] = useState(empty);
  const [period, setPeriod] = useState(today.slice(0, 7));
  const [sale, setSale] = useState({ id: '', date: today, proceeds: '', account: '' });
  if (!activeClient) return null;
  const assets = activeClient.fixedAssets ?? [];

  const posted = (id: string) =>
    db.journals
      .filter((j) => j.clientId === activeClient.id && j.sourceId?.startsWith(`dep:${id}:`))
      .reduce((s, j) => s + j.lines.reduce((t, l) => t + l.debit, 0), 0);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Number(f.cost), residual = Number(f.residual), months = Number(f.months);
    if (!f.name.trim() || !f.acquired || !(cost > 0) || !(residual >= 0 && residual < cost) || !(Number.isInteger(months) && months > 0)) {
      alert('Vérifiez le nom, la date, le coût, la valeur résiduelle (inférieure au coût) et la durée en mois.');
      return;
    }
    addFixedAsset({ name: f.name.trim(), acquired: f.acquired, cost, residual, months });
    setF(empty);
  };

  const field = (label: string, key: keyof typeof empty, type: string) => (
    <label className="text-xs text-slate-600">
      {label}
      <input className={input} type={type} step="any" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">Immobilisations et amortissements</h1>
      <p className="text-xs text-slate-500">
        Amortissement linéaire. L’ajout d’une fiche ne comptabilise pas l’achat : saisissez-le par une facture fournisseur ou une écriture.
      </p>
      <form onSubmit={save} className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3 md:grid-cols-6 items-end">
        {field('Désignation', 'name', 'text')}
        {field('Date d’acquisition', 'acquired', 'date')}
        {field('Coût', 'cost', 'number')}
        {field('Valeur résiduelle', 'residual', 'number')}
        {field('Durée (mois)', 'months', 'number')}
        <button className={button}>Ajouter</button>
      </form>
      <div className="flex gap-2 items-center">
        <input type="month" className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={period} onChange={(e) => setPeriod(e.target.value)} />
        <button className={button} onClick={() => postDepreciation(period)}>Comptabiliser jusqu’à ce mois</button>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <select className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={sale.id} onChange={(e) => setSale({ ...sale, id: e.target.value })}>
          <option value="">Actif à céder…</option>
          {assets.filter((a) => !a.disposed).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={sale.account} onChange={(e) => setSale({ ...sale, account: e.target.value })}>
          <option value="">Compte du coût d’acquisition…</option>
          {activeClient.accounts.filter((a) => a.type === 'ASSET' && a.subType === 'Fixed Asset' && a.name !== 'Amortissements cumulés').map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}
        </select>
        <input type="date" className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={sale.date} onChange={(e) => setSale({ ...sale, date: e.target.value })} />
        <input type="number" className="border border-slate-200 rounded-lg px-3 py-2 text-sm" placeholder="Prix de cession (0 = rebut)" value={sale.proceeds} onChange={(e) => setSale({ ...sale, proceeds: e.target.value })} />
        <button className={button} onClick={() => {
          if (sale.proceeds === '' || !confirm('Confirmer la cession ?')) return;
          const error = disposeAsset(sale.id, sale.date, Number(sale.proceeds), sale.account);
          if (error) alert(error);
          else setSale({ ...sale, id: '', proceeds: '' });
        }}>Céder</button>
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>{['Actif', 'Acquis le', 'Coût', 'Amortissement cumulé', 'Valeur nette'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="p-3">{a.name}{a.disposed && ` (cédé le ${a.disposed})`}</td>
                <td className="p-3">{a.acquired}</td>
                <td className="p-3">{fmt(a.cost)}</td>
                <td className="p-3">{fmt(posted(a.id))}</td>
                <td className="p-3">{fmt(a.disposed ? 0 : a.cost - posted(a.id))}</td>
              </tr>
            ))}
            {!assets.length && <tr><td className="p-3 text-slate-500" colSpan={5}>Aucune immobilisation.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};
