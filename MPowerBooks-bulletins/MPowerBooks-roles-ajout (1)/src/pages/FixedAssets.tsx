import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const fmt = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const input = 'border border-slate-200 rounded-lg px-3 py-2 text-sm w-full';
const button = 'px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const FixedAssets: React.FC = () => {
  const { activeClient, db, addFixedAsset, postDepreciation, disposeAsset, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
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
      alert(L("Vérifiez le nom, la date, le coût, la valeur résiduelle (inférieure au coût) et la durée en mois.", "Check the name, date, cost, residual value (below cost) and life in months."));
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
      <h1 className="text-xl font-display font-bold text-slate-900">{L("Immobilisations et amortissements", "Fixed assets and depreciation")}</h1>
      <p className="text-xs text-slate-500">
        {L('Amortissement linéaire. L’ajout d’une fiche ne comptabilise pas l’achat : saisissez-le par une facture fournisseur ou une écriture.', 'Straight-line depreciation. Adding an asset does not post the purchase: record it with a supplier bill or a journal entry.')}
      </p>
      <form onSubmit={save} className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3 md:grid-cols-6 items-end">
        {field(L("Désignation", "Name"), 'name', 'text')}
        {field(L("Date d’acquisition", "Acquisition date"), 'acquired', 'date')}
        {field(L("Coût", "Cost"), 'cost', 'number')}
        {field(L("Valeur résiduelle", "Residual value"), 'residual', 'number')}
        {field(L("Durée (mois)", "Life (months)"), 'months', 'number')}
        <button className={button}>{L("Ajouter", "Add")}</button>
      </form>
      <div className="flex gap-2 items-center">
        <input type="month" className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={period} onChange={(e) => setPeriod(e.target.value)} />
        <button className={button} onClick={() => postDepreciation(period)}>{L("Comptabiliser jusqu’à ce mois", "Post up to this month")}</button>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <select className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={sale.id} onChange={(e) => setSale({ ...sale, id: e.target.value })}>
          <option value="">{L("Actif à céder…", "Asset to dispose of…")}</option>
          {assets.filter((a) => !a.disposed).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={sale.account} onChange={(e) => setSale({ ...sale, account: e.target.value })}>
          <option value="">{L("Compte du coût d’acquisition…", "Acquisition cost account…")}</option>
          {activeClient.accounts.filter((a) => a.type === 'ASSET' && a.subType === 'Fixed Asset' && a.name !== 'Amortissements cumulés').map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}
        </select>
        <input type="date" className="border border-slate-200 rounded-lg px-3 py-2 text-sm" value={sale.date} onChange={(e) => setSale({ ...sale, date: e.target.value })} />
        <input type="number" className="border border-slate-200 rounded-lg px-3 py-2 text-sm" placeholder={L("Prix de cession (0 = rebut)", "Sale price (0 = scrapped)")} value={sale.proceeds} onChange={(e) => setSale({ ...sale, proceeds: e.target.value })} />
        <button className={button} onClick={() => {
          if (sale.proceeds === '' || !confirm(L("Confirmer la cession ?", "Confirm the disposal?"))) return;
          const error = disposeAsset(sale.id, sale.date, Number(sale.proceeds), sale.account);
          if (error) alert(error);
          else setSale({ ...sale, id: '', proceeds: '' });
        }}>{L("Céder", "Dispose")}</button>
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>{[L("Actif", "Asset"), L("Acquis le", "Acquired"), L("Coût", "Cost"), L("Amortissement cumulé", "Accumulated depreciation"), L("Valeur nette", "Net value")].map((h) => <th key={h} className="p-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="p-3">{a.name}{a.disposed && ` (${L('cédé le', 'disposed on')} ${a.disposed})`}</td>
                <td className="p-3">{a.acquired}</td>
                <td className="p-3">{fmt(a.cost)}</td>
                <td className="p-3">{fmt(posted(a.id))}</td>
                <td className="p-3">{fmt(a.disposed ? 0 : a.cost - posted(a.id))}</td>
              </tr>
            ))}
            {!assets.length && <tr><td className="p-3 text-slate-500" colSpan={5}>{L("Aucune immobilisation.", "No fixed assets.")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};
