import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

// [label, input type]; the first field is required.
const REGISTERS: Record<string, Array<[string, string]>> = {
  'CRM': [['Prospect', 'text'], ['Contact', 'text'], ['Étape', 'text'], ['Montant estimé', 'number'], ['Relance', 'date']],
  'Projets': [['Projet', 'text'], ['Client', 'text'], ['Budget', 'number'], ['Début', 'date'], ['Fin', 'date']],
  'Employés': [['Nom complet', 'text'], ['Poste', 'text'], ['Département', 'text'], ['Date d’embauche', 'date'], ['Salaire de base', 'number']],
  'Flotte': [['Immatriculation', 'text'], ['Conducteur', 'text'], ['Kilométrage', 'number'], ['Fin d’assurance', 'date']],
};
const EN: Record<string, string> = {
  'CRM': 'CRM', 'Projets': 'Projects', 'Employés': 'Employees', 'Flotte': 'Fleet', 'Prospect': 'Lead', 'Contact': 'Contact', 'Étape': 'Stage',
  'Montant estimé': 'Estimated amount', 'Relance': 'Follow-up', 'Projet': 'Project', 'Client': 'Client', 'Budget': 'Budget', 'Début': 'Start', 'Fin': 'End',
  'Nom complet': 'Full name', 'Poste': 'Job title', 'Département': 'Department', 'Date d’embauche': 'Hire date', 'Salaire de base': 'Base salary',
  'Immatriculation': 'Plate number', 'Conducteur': 'Driver', 'Kilométrage': 'Mileage', 'Fin d’assurance': 'Insurance expiry',
};
const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm';

export const Registers: React.FC = () => {
  const { activeClient, updateClient, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [tab, setTab] = useState('CRM');
  const [form, setForm] = useState<Record<string, string>>({});
  if (!activeClient) return null;
  const all = activeClient.records ?? {};
  const rows = all[tab] ?? [];
  const fields = REGISTERS[tab];
  const save = (next: Array<Record<string, string>>) => updateClient({ records: { ...all, [tab]: next } });

  const add = () => {
    if (!form[fields[0][0]]?.trim()) return alert(L(`Le champ « ${fields[0][0]} » est obligatoire.`, `The “${EN[fields[0][0]]}” field is required.`));
    save([...rows, { ...form, id: crypto.randomUUID() }]);
    setForm({});
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {Object.keys(REGISTERS).map((k) => (
          <button key={k} onClick={() => { setTab(k); setForm({}); }}
            className={`px-3 py-2 rounded-lg text-xs font-semibold ${k === tab ? 'bg-[#0F2942] text-white' : 'bg-white border border-slate-200'}`}>{lang === 'fr' ? k : EN[k]}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 items-end">
        {fields.map(([label, type]) => (
          <label key={label} className="text-xs text-slate-600">{lang === 'fr' ? label : EN[label]}<br />
            <input className={box} type={type} value={form[label] ?? ''} onChange={(e) => setForm({ ...form, [label]: e.target.value })} />
          </label>
        ))}
        <button className="px-3 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold" onClick={add}>{L("Ajouter", "Add")}</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm bg-white border border-slate-200">
          <thead><tr className="text-left text-xs text-slate-500">{fields.map(([l]) => <th key={l} className="p-3">{lang === 'fr' ? l : EN[l]}</th>)}<th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                {fields.map(([l]) => <td key={l} className="p-3">{r[l]}</td>)}
                <td className="p-3"><button className="text-red-600 text-xs" onClick={() => confirm(L("Supprimer cette fiche ?", "Delete this record?")) && save(rows.filter((x) => x.id !== r.id))}>{L("Supprimer", "Delete")}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
