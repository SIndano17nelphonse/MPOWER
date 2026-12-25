import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';
const button = 'px-3 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';
const r2 = (n: number) => Math.round(n * 100) / 100;

// Records: 'Nomenclature' = one line per component (product, component, quantity per unit).
export const Production: React.FC = () => {
  const { activeClient, updateClient, pushToast, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [line, setLine] = useState({ product: '', component: '', per: '' });
  const [order, setOrder] = useState({ product: '', qty: '' });
  if (!activeClient) return null;
  const stock = activeClient.stock ?? [];
  const all = activeClient.records ?? {};
  const bom = all['Nomenclature'] ?? [];
  const done = all['Production'] ?? [];
  const name = (id: string) => stock.find((s) => s.id === id)?.name ?? '?';

  const addLine = () => {
    const { product, component, per } = line;
    if (!product || !component || product === component || !(Number(per) > 0)) return alert(L("Choisissez un produit, un composant différent et une quantité.", "Choose a product, a different component and a quantity."));
    const others = bom.filter((b) => !(b.product === product && b.component === component));
    updateClient({ records: { ...all, Nomenclature: [...others, { id: crypto.randomUUID(), ...line }] } });
    setLine({ ...line, component: '', per: '' });
  };

  // Moves value from components to the finished product inside the same inventory account.
  const produce = () => {
    const qty = Number(order.qty);
    const parts = bom.filter((b) => b.product === order.product);
    if (!(qty > 0) || !parts.length || !stock.some((s) => s.id === order.product)) return alert(L("Choisissez un produit avec une nomenclature et une quantité.", "Choose a product with a bill of materials and a quantity."));
    let next = stock;
    let cost = 0;
    for (const p of parts) {
      const item = next.find((s) => s.id === p.component);
      const need = r2(Number(p.per) * qty);
      if (!item || need <= 0 || need > item.qty) return alert(`Stock insuffisant : ${name(p.component)} (besoin ${need}).`);
      const used = need === item.qty ? item.value : r2((item.value / item.qty) * need);
      cost = r2(cost + used);
      next = next.map((s) => (s.id === item.id ? { ...s, qty: r2(s.qty - need), value: r2(s.value - used) } : s));
    }
    next = next.map((s) => (s.id === order.product ? { ...s, qty: r2(s.qty + qty), value: r2(s.value + cost) } : s));
    const entry = { id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), product: order.product, qty: String(qty), cost: cost.toFixed(2) };
    updateClient({ stock: next, records: { ...all, Production: [...done, entry] } });
    setOrder({ product: '', qty: '' });
    pushToast('Fabrication enregistrée', `${name(order.product)} × ${qty}`);
  };

  const select = (value: string, label: string, onChange: (v: string) => void) => (
    <select className={box} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {stock.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">{L('Production', 'Manufacturing')}</h1>
      <p className="text-xs text-slate-500">{L("Créez d’abord les matières et les produits finis dans Stocks.", "Create materials and finished goods in Inventory first.")}</p>
      <div className="flex flex-wrap gap-2">
        {select(line.product, L("Produit fini…", "Finished product…"), (product) => setLine({ ...line, product }))}
        {select(line.component, L("Composant…", "Component…"), (component) => setLine({ ...line, component }))}
        <input className={box} type="number" placeholder={L("Quantité par unité", "Quantity per unit")} value={line.per} onChange={(e) => setLine({ ...line, per: e.target.value })} />
        <button className={button} onClick={addLine}>{L("Ajouter à la nomenclature", "Add to bill of materials")}</button>
      </div>
      <ul className="text-sm">
        {bom.map((b) => (
          <li key={b.id}>{name(b.product)} : {b.per} × {name(b.component)}{' '}
            <button className="text-red-600 text-xs" onClick={() => updateClient({ records: { ...all, Nomenclature: bom.filter((x) => x.id !== b.id) } })}>{L("Retirer", "Remove")}</button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        {select(order.product, L("Produit à fabriquer…", "Product to make…"), (product) => setOrder({ ...order, product }))}
        <input className={box} type="number" placeholder={L("Quantité", "Quantity")} value={order.qty} onChange={(e) => setOrder({ ...order, qty: e.target.value })} />
        <button className={button} onClick={produce}>{L("Fabriquer", "Manufacture")}</button>
      </div>
      <ul className="text-sm">{done.map((d) => <li key={d.id}>{d.date} · {name(d.product)} × {d.qty} · coût {d.cost}</li>)}</ul>
    </div>
  );
};
