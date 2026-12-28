'use client';
import { useMemo, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';

type Mode = 'public' | 'live' | 'demo' | 'demo-public';
const CATS = ['Power tools', 'Garden', 'Kitchen', 'Camping', 'Other'];
const fmt = (t: number) => new Date(t).toISOString().slice(0, 10);

export default function Board({ mode }: { mode: Mode }) {
  if (mode === 'public') return <PublicBoard />;
  if (mode === 'live') return <LiveBoard />;
  return <DemoBoard signedIn={mode === 'demo'} />;
}

function PublicBoard() {
  const tools = useQuery(api.lendloop.publicTools, {});
  const [cat, setCat] = useState('All');
  const shown = (tools ?? []).filter((t) => cat === 'All' || t.category === cat);
  return (
    <>
      <div className="row" style={{ marginTop: 22 }}>
        <label>Category <select value={cat} onChange={(e) => setCat(e.target.value)}><option>All</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <span className="muted">Public read-only view — owner details hidden. Sign in to lend or borrow.</span>
      </div>
      {tools === undefined ? <p className="muted">Loading tools…</p> : shown.length === 0 ? <p className="muted">No tools listed yet — be the first to lend one.</p> : (
        <section className="grid">{shown.map((t) => (
          <article className="card" key={t.id}><span className="pill">{t.category}</span><h3>{t.name}</h3><p>✅ Available</p></article>
        ))}</section>
      )}
    </>
  );
}

function LiveBoard() {
  const tools = useQuery(api.lendloop.allTools, {});
  const views = useQuery(api.lendloop.myViews, {});
  const createTool = useMutation(api.lendloop.createTool);
  const requestBorrow = useMutation(api.lendloop.requestBorrow);
  const setStatus = useMutation(api.lendloop.setRequestStatus);
  const deleteTool = useMutation(api.lendloop.deleteTool);
  const [cat, setCat] = useState('All');
  const [msg, setMsg] = useState('');
  const shown = useMemo(() => (tools ?? []).filter((t) => cat === 'All' || t.category === cat), [tools, cat]);
  const toolName = (id: Id<'tools'>) => tools?.find((t) => t._id === id)?.name ?? 'Tool';
  const mine = new Set((views?.myListings ?? []).map((t) => t._id));

  async function guard(fn: () => Promise<unknown>, ok: string) {
    try { await fn(); setMsg(ok); } catch (e) { setMsg(e instanceof Error ? e.message : 'Something went wrong'); }
  }

  return (
    <>
      <div className="row" style={{ marginTop: 22 }}>
        <label>Category <select value={cat} onChange={(e) => setCat(e.target.value)}><option>All</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <span className="muted">Signed in{views ? ` · role: ${views.role}${views.trustedLender ? ' · Trusted Lender' : ''}` : ''}</span>
      </div>
      {msg && <p className="card" role="status">{msg}</p>}
      {tools === undefined ? <p className="muted">Loading tools…</p> : shown.length === 0 ? <p className="muted">No tools yet — list the first one below.</p> : (
        <section className="grid">{shown.map((t) => (
          <article className="card" key={t._id}>
            <span className="pill">{t.category}</span>{mine.has(t._id) && <span className="pill">Mine</span>}
            <h3>{t.name}</h3><p>{t.description}</p><p className="muted">Condition: {t.condition}</p>
            <p>{t.available ? '✅ Available' : '⏳ On loan'}</p>
            {t.available && !mine.has(t._id) && (
              <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
                guard(() => requestBorrow({ toolId: t._id, start: Date.parse(String(f.get('start'))), end: Date.parse(String(f.get('end'))) }), 'Request sent — owner notified via automation.'); }}>
                <label>From <input name="start" type="date" required /></label>
                <label>To <input name="end" type="date" required /></label>
                <button>Request to borrow</button>
              </form>
            )}
            {mine.has(t._id) && <button onClick={() => guard(() => deleteTool({ id: t._id }), 'Listing removed.')}>Remove listing</button>}
          </article>
        ))}</section>
      )}
      <h2>List a tool</h2>
      <form className="card" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
        guard(() => createTool({ name: String(f.get('name')), category: String(f.get('category')), condition: String(f.get('condition')), description: String(f.get('description')) }), 'Tool listed.'); e.currentTarget.reset(); }}>
        <input name="name" required maxLength={80} placeholder="Tool name" />
        <select name="category">{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <input name="condition" required maxLength={40} placeholder="Condition" />
        <textarea name="description" required maxLength={500} placeholder="Short description" />
        <button>Add listing</button>
      </form>
      {views && ([
        ['My listings', views.myListings.map((t) => ({ id: t._id as string, title: t.name, detail: t.available ? 'available' : 'on loan', req: null as null | Id<'requests'>, status: '' }))],
        ['My requests', views.myRequests.map((r) => ({ id: r._id as string, title: toolName(r.toolId), detail: `${fmt(r.start)} → ${fmt(r.end)}`, req: r._id, status: r.status }))],
        ['Incoming requests', views.incoming.map((r) => ({ id: r._id as string, title: toolName(r.toolId), detail: `${fmt(r.start)} → ${fmt(r.end)}`, req: r._id, status: r.status }))],
      ] as const).map(([title, rows]) => (
        <section key={title}><h2>{title}</h2>
          {rows.length === 0 ? <p className="muted">Nothing here yet.</p> : (
            <div className="grid">{rows.map((r) => (
              <article className="card" key={r.id}><h3>{r.title}</h3><p>{r.status ? `${r.status} · ` : ''}{r.detail}</p>
                {title === 'Incoming requests' && r.status === 'pending' && r.req && (
                  <div className="row">
                    <button onClick={() => guard(() => setStatus({ id: r.req!, status: 'approved' }), 'Approved.')}>Approve</button>
                    <button onClick={() => guard(() => setStatus({ id: r.req!, status: 'declined' }), 'Declined.')}>Decline</button>
                  </div>)}
                {r.status === 'approved' && r.req && <button onClick={() => guard(() => setStatus({ id: r.req!, status: 'returned' }), 'Marked returned.')}>Mark returned</button>}
              </article>))}
            </div>)}
        </section>
      ))}
    </>
  );
}

/* Demo fallback when Clerk/Convex keys are absent (local preview only). */
type Tool = { id: number; name: string; category: string; condition: string; description: string; available: boolean; mine?: boolean; trusted?: boolean };
type Req = { id: number; tool: string; status: string; dates: string; kind: string; activity?: string };
const seed: Tool[] = [
  { id: 1, name: 'Cordless drill', category: 'Power tools', condition: 'Good', description: '18V drill with bits.', available: true, trusted: true },
  { id: 2, name: 'Garden spade', category: 'Garden', condition: 'Worn but solid', description: 'For weekend beds.', available: true },
  { id: 3, name: 'Camping tent (4-person)', category: 'Camping', condition: 'Excellent', description: 'Dry-season favourite.', available: false },
];
function DemoBoard({ signedIn }: { signedIn: boolean }) {
  const [tools, setTools] = useState(seed);
  const [cat, setCat] = useState('All');
  const [reqs, setReqs] = useState<Req[]>([{ id: 1, tool: 'Cordless drill', status: 'pending', dates: '2027-01-03 → 2027-01-05', kind: 'Incoming requests' }]);
  const shown = useMemo(() => tools.filter((t) => cat === 'All' || t.category === cat), [tools, cat]);
  return (
    <>
      <div className="row" style={{ marginTop: 22 }}>
        <label>Category <select value={cat} onChange={(e) => setCat(e.target.value)}><option>All</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <span className="muted">{signedIn ? 'Signed in (demo)' : 'Public read-only view — owner details hidden'}</span>
      </div>
      <section className="grid">{shown.map((t) => (
        <article className="card" key={t.id}><span className="pill">{t.category}</span>{t.trusted && <span className="pill">Trusted Lender</span>}
          <h3>{t.name}</h3>{signedIn && <><p>{t.description}</p><p className="muted">Condition: {t.condition}</p></>}
          <p>{t.available ? '✅ Available' : '⏳ On loan'}</p>
          {signedIn && t.available && !t.mine && <button onClick={() => setReqs([...reqs, { id: Date.now(), tool: t.name, status: 'pending', dates: 'Requested dates', kind: 'My requests', activity: 'n8n notification queued' }])}>Request to borrow</button>}
        </article>))}
      </section>
      {signedIn && <>
        <h2>List a tool</h2>
        <form className="card" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
          setTools([...tools, { id: Date.now(), name: String(f.get('name')), category: String(f.get('category')), condition: String(f.get('condition')), description: String(f.get('description')), available: true, mine: true }]); e.currentTarget.reset(); }}>
          <input name="name" required maxLength={80} placeholder="Tool name" />
          <select name="category">{CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <input name="condition" required placeholder="Condition" />
          <textarea name="description" required maxLength={500} placeholder="Short description" />
          <button>Add listing</button>
        </form>
        {['My listings', 'My requests', 'Incoming requests'].map((v) => (
          <section key={v}><h2>{v}</h2><div className="grid">
            {(v === 'My listings'
              ? tools.filter((t) => t.mine).map((t) => ({ id: t.id, tool: t.name, status: t.available ? 'available' : 'on loan', dates: t.category, activity: undefined as string | undefined }))
              : reqs.filter((r) => r.kind === v)).map((r) => (
              <article className="card" key={r.id}><h3>{r.tool}</h3><p>{r.status} · {r.dates}</p>{r.activity && <p className="muted">Automation: {r.activity}</p>}
                {v === 'Incoming requests' && r.status === 'pending' && <div className="row">
                  <button onClick={() => setReqs(reqs.map((x) => x.id === r.id ? { ...x, status: 'approved' } : x))}>Approve</button>
                  <button onClick={() => setReqs(reqs.map((x) => x.id === r.id ? { ...x, status: 'declined' } : x))}>Decline</button></div>}
                {r.status === 'approved' && <button onClick={() => setReqs(reqs.map((x) => x.id === r.id ? { ...x, status: 'returned' } : x))}>Mark returned</button>}
              </article>))}
          </div></section>
        ))}
      </>}
    </>
  );
}
