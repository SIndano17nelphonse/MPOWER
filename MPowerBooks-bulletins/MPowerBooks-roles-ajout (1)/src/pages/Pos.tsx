import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm w-full';
const button = 'w-full px-3 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-semibold';
type Row = { itemId: string; name: string; qty: number; price: number };

export const Pos: React.FC = () => {
  const { activeClient, posSale, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [f, setF] = useState({ id: '', qty: '1', price: '' });
  const [cart, setCart] = useState<Row[]>([]);
  const [taxed, setTaxed] = useState(false);
  const [receipt, setReceipt] = useState<{ client: string; number: string; total: number; rows: Row[] } | null>(null);
  const [cartClient, setCartClient] = useState('');
  if (!activeClient) return null;
  const rows = cartClient === activeClient.id ? cart : [];

  const add = () => {
    const item = (activeClient.stock ?? []).find((s) => s.id === f.id);
    const qty = Number(f.qty), price = Number(f.price);
    if (!item || !(qty > 0) || !(price > 0)) return alert(L("Choisissez un article, une quantité et un prix.", "Choose an item, a quantity and a price."));
    setCart([...rows, { itemId: item.id, name: item.name, qty, price }]);
    setCartClient(activeClient.id);
    setReceipt(null);
    setF({ id: '', qty: '1', price: '' });
  };

  const sell = () => {
    const result = posSale(rows, taxed);
    if ('error' in result) return alert(result.error);
    setReceipt({ client: activeClient.id, number: result.number, total: result.total, rows });
    setCart([]);
  };

  return (
    <div className="space-y-3 max-w-md">
      <style>{'@media print { body * { visibility: hidden } #receipt, #receipt * { visibility: visible } #receipt { position: absolute; top: 0; left: 0 } }'}</style>
      <h1 className="text-xl font-display font-bold text-slate-900">{L("Point de vente", "Point of sale")}</h1>
      <p className="text-xs text-slate-500">{L("Encaissement sur le premier compte de trésorerie. Prix hors TVA.", "Paid into the first cash account. Prices exclude VAT.")}</p>
      <select className={box} value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })}>
        <option value="">{L("Article…", "Item…")}</option>
        {(activeClient.stock ?? []).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.qty} en stock)</option>)}
      </select>
      <input className={box} type="number" placeholder={L("Quantité", "Quantity")} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} />
      <input className={box} type="number" placeholder={L("Prix de vente unitaire", "Unit selling price")} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
      <button className={button} onClick={add}>{L("Ajouter au panier", "Add to cart")}</button>
      <ul className="text-sm space-y-1">
        {rows.map((r, i) => (
          <li key={i} className="flex justify-between">
            <span>{r.name} × {r.qty} à {r.price.toFixed(2)}</span>
            <button className="text-red-600 text-xs" onClick={() => setCart(rows.filter((_, j) => j !== i))}>{L("Retirer", "Remove")}</button>
          </li>
        ))}
      </ul>
      <label className="text-xs flex gap-2"><input type="checkbox" checked={taxed} onChange={(e) => setTaxed(e.target.checked)} /> {L("Appliquer la TVA", "Apply VAT")}</label>
      {rows.length > 0 && <button className={button} onClick={sell}>{L("Encaisser", "Take payment")}</button>}
      {receipt && receipt.client === activeClient.id && (
        <>
          <div id="receipt" className="bg-white text-black border border-slate-200 p-4 text-sm w-72">
            <p className="font-bold">{activeClient.name}</p>
            <p>Reçu {receipt.number}</p>
            <p>{new Date().toLocaleDateString('fr-FR')}</p>
            {receipt.rows.map((r, i) => <p key={i}>{r.name} × {r.qty} : {(r.qty * r.price).toFixed(2)}</p>)}
            <p className="font-bold border-t mt-2 pt-1">Total payé : {receipt.total.toFixed(2)}</p>
          </div>
          <button className={button} onClick={() => window.print()}>{L("Imprimer le reçu", "Print receipt")}</button>
        </>
      )}
    </div>
  );
};
