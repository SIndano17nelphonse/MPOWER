import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { call } from './CloudSync';

const box = 'border border-slate-200 rounded-lg px-3 py-2 text-sm w-full';
const button = 'px-3 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold';
type Company = { id: string; name: string; updated_at: string };

export const Team: React.FC<{ token: string }> = ({ token }) => {
  const { db, activeClient, restoreDatabase, lang } = useApp();
  const L = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const [list, setList] = useState<Company[]>([]);
  const [id, setId] = useState('');
  const [member, setMember] = useState({ email: '', role: 'viewer' });
  const [status, setStatus] = useState('');

  const run = async (action: () => Promise<string>) => {
    try { setStatus(await action()); }
    catch (e) { setStatus(`${L('Échec', 'Failed')} : ${e instanceof Error ? e.message : ''}`); }
  };
  // Everything that belongs to one company.
  const bundle = () => ({
    client: activeClient,
    tables: Object.fromEntries(Object.entries(db).filter(([k, v]) => k !== 'clients' && Array.isArray(v))
      .map(([k, v]) => [k, (v as { clientId?: string }[]).filter((x) => x.clientId === activeClient?.id)])),
  });
  const refresh = () => run(async () => {
    setList(await call('/rest/v1/team_companies?select=id,name,updated_at', token));
    return L('Liste mise à jour.', 'List updated.');
  });
  const share = () => run(async () => {
    if (!activeClient || !confirm(L(`Partager « ${activeClient.name} » ?`, `Share “${activeClient.name}”?`))) return '';
    setId(await call('/rest/v1/rpc/create_team', token, { company_name: activeClient.name, company_data: bundle() }));
    setList(await call('/rest/v1/team_companies?select=id,name,updated_at', token));
    return L('Entreprise partagée.', 'Company shared.');
  });
  const open = () => run(async () => {
    const [row] = await call(`/rest/v1/team_companies?select=data,updated_at&id=eq.${id}`, token);
    if (!row || !confirm(L('Remplacer cette entreprise sur cet appareil ?', 'Replace this company on this device?'))) return '';
    const { client, tables } = row.data;
    const next: Record<string, unknown> = { ...db, clients: [client, ...db.clients.filter((c) => c.id !== client.id)] };
    for (const [k, rows] of Object.entries(tables)) {
      next[k] = [...((next[k] as { clientId?: string }[]) ?? []).filter((x) => x.clientId !== client.id), ...(rows as unknown[])];
    }
    restoreDatabase(next as unknown as typeof db);
    localStorage.setItem(`team:${id}`, row.updated_at);
    return L('Entreprise récupérée. Revenez sur cet écran pour la renvoyer.', 'Company downloaded. Come back here to send it.');
  });
  // Refuses to overwrite a version you have not downloaded.
  const send = () => run(async () => {
    const saved = localStorage.getItem(`team:${id}`);
    if (!saved || activeClient === null) return L('Récupérez d’abord cette entreprise.', 'Download this company first.');
    const [row] = await call(`/rest/v1/team_companies?select=data&id=eq.${id}`, token);
    if (row?.data.client.id !== activeClient.id) return L('L’entreprise active est différente.', 'The active company is a different one.');
    const now = new Date().toISOString();
    const done = await call(`/rest/v1/team_companies?id=eq.${id}&updated_at=eq.${encodeURIComponent(saved)}`, token,
      { data: bundle(), updated_at: now }, 'return=representation', 'PATCH');
    if (!done.length) return L('Refusé : rôle en lecture seule ou version plus récente en ligne.', 'Refused: read-only role or a newer online version.');
    localStorage.setItem(`team:${id}`, done[0].updated_at);
    return L('Modifications envoyées.', 'Changes sent.');
  });
  const invite = () => run(async () => {
    await call('/rest/v1/rpc/add_member', token, { cid: id, member_email: member.email, member_role: member.role });
    return L('Membre ajouté.', 'Member added.');
  });

  return (
    <div className="space-y-2 border-t border-slate-200 pt-3">
      <h3 className="font-bold text-slate-900">{L('Équipe et rôles', 'Team and roles')}</h3>
      <div className="flex flex-wrap gap-2">
        <button className={button} onClick={refresh}>{L('Voir les entreprises', 'Show companies')}</button>
        <button className={button} onClick={share}>{L('Partager l’entreprise active', 'Share active company')}</button>
      </div>
      <select className={box} value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">{L('Entreprise partagée…', 'Shared company…')}</option>
        {list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {id && (
        <>
          <div className="flex gap-2">
            <button className={button} onClick={open}>{L('Récupérer', 'Download')}</button>
            <button className={button} onClick={send}>{L('Envoyer mes changements', 'Send my changes')}</button>
          </div>
          <input className={box} type="email" placeholder={L('E-mail du membre', 'Member email')} value={member.email} onChange={(e) => setMember({ ...member, email: e.target.value })} />
          <select className={box} value={member.role} onChange={(e) => setMember({ ...member, role: e.target.value })}>
            <option value="viewer">{L('Lecture seule', 'Read only')}</option>
            <option value="accountant">{L('Comptable', 'Accountant')}</option>
            <option value="admin">{L('Administrateur', 'Administrator')}</option>
          </select>
          <button className={button} onClick={invite}>{L('Ajouter le membre', 'Add member')}</button>
        </>
      )}
      <p className="text-sm">{status}</p>
    </div>
  );
};
