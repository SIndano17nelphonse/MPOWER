import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';
const button = 'px-3 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const Purchasing: React.FC = () => {
  const { activeClient, updateClient, createBill, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const today = new Date().toISOString().slice(0, 10);
  const empty = { supplier: '', itemId: '', qty: '', price: '' };
  const [f, setF] = useState(empty);
  const [vat, setVat] = useState(false);
  if (!activeClient) return null;
  const orders = activeClient.orders ?? [];
  const items = activeClient.stock ?? [];

  const add = () => {
    const qty = Number(f.qty), unitPrice = Number(f.price);
    if (!f.supplier.trim() || !f.itemId || !(qty > 0) || !(unitPrice > 0)) return alert(L("Saisie incomplète.", "Incomplete entry."));
    const number = `BC-${String(orders.length + 1).padStart(4, '0')}`;
    updateClient({ orders: [...orders, { id: crypto.randomUUID(), number, supplier: f.supplier.trim(), itemId: f.itemId, qty, unitPrice, date: today }] });
    setF(empty);
  };

  const receive = (id: string) => {
    const order = orders.find((o) => o.id === id);
    const item = items.find((s) => s.id === order?.itemId);
    if (!order || !item || order.received) return;
    let accounts = activeClient.accounts;
    let stockAccount = accounts.find((a) => a.name === 'Stock de marchandises');
    if (!stockAccount) {
      let code = 1300;
      while (accounts.some((a) => a.code === String(code) || a.id === String(code))) code++;
      stockAccount = { id: String(code), code: String(code), name: 'Stock de marchandises', type: 'ASSET', subType: 'Current Asset', defaultTaxCode: 'OUT_OF_SCOPE' };
      accounts = [...accounts, stockAccount];
    }
    const due = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const taxCode = vat ? (activeClient.country === 'CD' ? 'DRC_TVA_16' : 'STANDARD_15') : 'OUT_OF_SCOPE';
    const bill = createBill({
      number: order.number, supplierName: order.supplier, issueDate: today, dueDate: due, status: 'UNPAID',
      lines: [{ id: crypto.randomUUID(), description: item.name, quantity: order.qty, unitPrice: order.unitPrice, accountId: stockAccount.id, taxCode }],
    });
    if (!bill) return;
    updateClient({
      accounts,
      stock: items.map((s) => (s.id === item.id ? { ...s, qty: s.qty + order.qty, value: Math.round((s.value + order.qty * order.unitPrice) * 100) / 100 } : s)),
      orders: orders.map((o) => (o.id === id ? { ...o, received: today } : o)),
    });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-display font-bold text-slate-900">{L("Achats : bons de commande", "Purchasing: purchase orders")}</h1>
      <p className="text-xs text-slate-500">{L("La réception met le stock à jour et crée la facture fournisseur. Créez d’abord l’article dans Stocks. Prix hors TVA.", "Receiving updates stock and creates the supplier bill. Create the item in Inventory first. Prices exclude VAT.")}</p>
      <div className="flex flex-wrap gap-2">
        <input className={box} placeholder={L("Fournisseur", "Supplier")} value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })} />
        <select className={box} value={f.itemId} onChange={(e) => setF({ ...f, itemId: e.target.value })}>
          <option value="">{L("Article…", "Item…")}</option>
          {items.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input className={box} type="number" placeholder={L("Quantité", "Quantity")} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} />
        <input className={box} type="number" placeholder={L("Prix unitaire", "Unit price")} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        <button className={button} onClick={add}>{L("Commander", "Order")}</button>
      </div>
      <label className="text-xs flex gap-2"><input type="checkbox" checked={vat} onChange={(e) => setVat(e.target.checked)} /> {L("Appliquer la TVA à la réception", "Apply VAT on receipt")}</label>
      <table className="w-full text-sm bg-white border border-slate-200">
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-t border-slate-100">
              <td className="p-3">{o.number} · {o.supplier}</td>
              <td className="p-3">{items.find((s) => s.id === o.itemId)?.name} × {o.qty}</td>
              <td className="p-3">{(o.qty * o.unitPrice).toFixed(2)}</td>
              <td className="p-3">{o.received ? `Reçu le ${o.received}` : <button className={button} onClick={() => receive(o.id)}>{L("Réceptionner", "Receive")}</button>}</td>
            </tr>
          ))}
          {!orders.length && <tr><td className="p-3 text-slate-500">{L("Aucune commande.", "No orders.")}</td></tr>}
        </tbody>
      </table>
    </div>
  );
};
