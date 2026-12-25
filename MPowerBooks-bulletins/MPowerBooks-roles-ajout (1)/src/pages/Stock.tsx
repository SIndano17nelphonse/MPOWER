import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';
const button = 'px-3 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const Stock: React.FC = () => {
  const { activeClient, updateClient, issueStock, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [name, setName] = useState('');
  const [min, setMin] = useState('');
  const [move, setMove] = useState({ id: '', qty: '', cost: '', date: new Date().toISOString().slice(0, 10) });
  if (!activeClient) return null;
  const items = activeClient.stock ?? [];

  const add = () => {
    if (!name.trim()) return;
    updateClient({ stock: [...items, { id: crypto.randomUUID(), name: name.trim(), qty: 0, value: 0, min: Number(min) || 0 }] });
    setName('');
    setMin('');
  };
  const receive = () => {
    const qty = Number(move.qty), cost = Number(move.cost);
    if (!move.id || !(qty > 0) || !(cost > 0)) return alert(L("Choisissez un article, une quantité et un coût unitaire.", "Choose an item, a quantity and a unit cost."));
    updateClient({
      stock: items.map((s) => (s.id === move.id ? { ...s, qty: s.qty + qty, value: Math.round((s.value + qty * cost) * 100) / 100 } : s)),
    });
    setMove({ ...move, qty: '', cost: '' });
  };
  const issue = () => {
    const error = issueStock(move.id, Number(move.qty), move.date);
    if (error) alert(error);
    else setMove({ ...move, qty: '' });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">{L("Stocks", "Inventory")}</h1>
      <p className="text-xs text-slate-500">
        {L("Coût moyen pondéré. Une réception ne crée pas d’écriture : saisissez la facture fournisseur sur le compte « Stock de marchandises ».", "Weighted average cost. A receipt posts no entry: record the supplier bill on the inventory account.")}
      </p>
      <div className="flex flex-wrap gap-2">
        <input className={box} placeholder={L("Nouvel article", "New item")} value={name} onChange={(e) => setName(e.target.value)} />
        <input className={box} type="number" placeholder={L("Stock minimum", "Minimum stock")} value={min} onChange={(e) => setMin(e.target.value)} />
        <button className={button} onClick={add}>{L("Ajouter", "Add")}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <select className={box} value={move.id} onChange={(e) => setMove({ ...move, id: e.target.value })}>
          <option value="">{L("Article…", "Item…")}</option>
          {items.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input className={box} type="date" value={move.date} onChange={(e) => setMove({ ...move, date: e.target.value })} />
        <input className={box} type="number" placeholder={L("Quantité", "Quantity")} value={move.qty} onChange={(e) => setMove({ ...move, qty: e.target.value })} />
        <input className={box} type="number" placeholder={L("Coût unitaire (entrée)", "Unit cost (stock in)")} value={move.cost} onChange={(e) => setMove({ ...move, cost: e.target.value })} />
        <button className={button} onClick={receive}>{L("Entrée", "Stock in")}</button>
        <button className={button} onClick={issue}>{L("Sortie", "Stock out")}</button>
      </div>
      <table className="w-full text-sm bg-white border border-slate-200">
        <thead><tr className="text-left text-xs text-slate-500">{[L("Article", "Item"), L("Quantité", "Quantity"), L("Valeur", "Value"), L("Alerte", "Alert")].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id} className="border-t border-slate-100">
              <td className="p-3">{s.name}</td>
              <td className="p-3">{s.qty}</td>
              <td className="p-3">{s.value.toFixed(2)}</td>
              <td className="p-3 text-red-600">{s.qty <= s.min ? L("Stock bas", "Low stock") : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
