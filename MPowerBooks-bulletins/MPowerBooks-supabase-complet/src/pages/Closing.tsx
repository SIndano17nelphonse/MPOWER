import React from 'react';
import { useApp } from '../context/AppContext';
import { CloudSync } from './CloudSync';

const button = 'px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';

export const Closing: React.FC = () => {
  const { activeClient, db, updateClient, restoreDatabase } = useApp();
  if (!activeClient) return null;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const lock = (date: string) => {
    if (date > yesterday) return alert('Choisissez une date passée.');
    if (confirm(date ? `Clôturer jusqu’au ${date} ?` : 'Rouvrir toutes les périodes ?')) updateClient({ lockedUntil: date });
  };

  const backup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `mpowerbooks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const restore = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const keys = Object.keys(db) as Array<keyof typeof db>;
      if (!keys.every((k) => (Array.isArray(db[k]) ? Array.isArray(data[k]) : k in data))) throw new Error();
      if (confirm('Remplacer TOUTES les données actuelles par cette sauvegarde ?')) restoreDatabase(data);
    } catch {
      alert('Ce fichier n’est pas une sauvegarde MPowerBooks valide.');
    }
  };

  return (
    <div className="space-y-4 max-w-lg">
      <h1 className="text-xl font-display font-bold text-slate-900">Clôture et sauvegarde</h1>
      <p className="text-sm">Périodes clôturées jusqu’au : <b>{activeClient.lockedUntil || 'aucune'}</b></p>
      <input type="date" max={yesterday} className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
        id="lock-date" />
      <div className="flex gap-2">
        <button className={button} onClick={() => { const d = (document.getElementById('lock-date') as HTMLInputElement).value; if (d) lock(d); }}>Clôturer</button>
        <button className={button} onClick={() => lock('')}>Rouvrir</button>
      </div>
      <p className="text-xs text-slate-500">La sauvegarde contient toutes les entreprises et les comptes utilisateurs : conservez-la en lieu sûr.</p>
      <button className={button} onClick={backup}>Télécharger la sauvegarde</button>
      <label className="block text-xs">Restaurer une sauvegarde
        <input type="file" accept="application/json" className="block mt-1" onChange={(e) => { const f = e.target.files?.[0]; if (f) restore(f); e.target.value = ''; }} />
      </label>
      <CloudSync />
    </div>
  );
};
