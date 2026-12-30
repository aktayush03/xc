import { db } from '@/lib/supabase';
import { redirect } from 'next/navigation';
async function act(f: FormData) {
  'use server';
  const s = await db(); const v = (k: string) => String(f.get(k) ?? '').trim();
  const op = v('op'); let error: unknown = null;
  if (op === 'out') { await s.auth.signOut(); redirect('/login'); }
  if (op === 'password') error = v('password').length < 10 ? true : (await s.auth.updateUser({ password: v('password') })).error;
  if (op === 'support') error = f.get('consent') ? (await s.from('support_requests').insert({ mentor_id: v('mentor'), message: v('message') })).error : true;
  if (op === 'project') error = (await s.rpc('create_project', { p_title: v('title'), p_faculty: v('faculty') })).error;
  if (op === 'invite') error = (await s.rpc('invite_member', { p: v('id'), p_email: v('email') })).error;
  if (op === 'task') error = (await s.from('tasks').insert({ project_id: v('id'), assignee_id: v('who'), title: v('title'), due: v('due') || null })).error;
  if (op === 'done') error = (await s.from('tasks').update({ done: true }).eq('id', v('id'))).error;
  if (op === 'evidence') error = (await s.from('evidence').insert({ task_id: v('id'), note: v('note') })).error;
  if (op === 'dispute') error = (await s.from('disputes').insert({ evidence_id: v('id'), reason: v('reason') })).error;
  redirect(error ? '/dashboard?m=That did not save. Check the fields and your access.' : '/dashboard?m=Saved.');
}
const Op = ({ op, id, label, children }: { op: string; id?: string; label: string; children?: React.ReactNode }) =>
  <form action={act}><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={id ?? ''} />{children}<button>{label}</button></form>;
export default async function Dash({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const s = await db(); const { data: { user } } = await s.auth.getUser();
  if (!user) redirect('/login');
  const [{ data: people }, { data: projects }, { data: inbox }] = await Promise.all([
    s.from('profiles').select('id,full_name,role,institution_id'),
    s.from('projects').select('id,title,project_members(user_id),tasks(id,title,due,done,assignee_id,evidence(id,note,created_at,author_id,disputes(reason)))'),
    s.rpc('mentor_inbox'),
  ]);
  const me = people?.find(p => p.id === user.id);
  const name = (id: string) => people?.find(p => p.id === id)?.full_name ?? 'Unknown';
  const faculty = <>{people?.filter(p => p.role === 'faculty').map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</>;
  const { m } = await searchParams;
  return <>{m && <p role="status">{m}</p>}<h1>{me?.full_name}</h1><Op op="out" label="Sign out" />
    <Op op="password" label="Set new password"><input name="password" type="password" placeholder="New password" required /></Op>
    {!me?.institution_id && <p>Your account is waiting for your institution to approve it.</p>}
    {me?.role === 'student' && me.institution_id && <><h2>Ask a mentor for help</h2>
      <Op op="support" label="Send privately"><select name="mentor">{faculty}</select><textarea name="message" required maxLength={2000} />
        <label><input type="checkbox" name="consent" required /> I agree to share this with the chosen mentor.</label></Op>
      <h2>New project</h2><Op op="project" label="Create project"><input name="title" placeholder="Project title" required /><select name="faculty">{faculty}</select></Op></>}
    {me?.role === 'faculty' && <><h2>Support requests</h2>{inbox?.length ? inbox.map((r: { student: string; message: string; created_at: string }) => <section key={r.created_at}><b>{r.student}</b><p>{r.message}</p></section>) : <p>No requests.</p>}</>}
    <h2>Projects</h2>{!projects?.length && <p>No projects yet.</p>}
    {projects?.map(p => { const member = p.project_members.some(x => x.user_id === user.id); return <section key={p.id}><h3>{p.title}</h3>
      <ul>{p.project_members.map(x => { const t = p.tasks.filter(t => t.assignee_id === x.user_id); return <li key={x.user_id}>{name(x.user_id)}: {t.filter(t => t.done).length} of {t.length} tasks marked done, {p.tasks.flatMap(t => t.evidence).filter(e => e.author_id === x.user_id).length} evidence notes</li>; })}</ul>
      <p><small>Limits: notes are self-reported and unverified, and counts do not measure quality or effort.</small></p>
      {p.tasks.map(t => <section key={t.id}><b>{t.title}</b>, {name(t.assignee_id)}{t.due && `, due ${t.due}`}{t.done && ' (done)'}
        {t.evidence.map(e => <div key={e.id}>{e.created_at.slice(0, 10)} {name(e.author_id)}: {e.note}{e.disputes.map((d, i) => <p key={i}>Disputed: {d.reason}</p>)}
          {member && <Op op="dispute" id={e.id} label="Dispute"><input name="reason" placeholder="Why is this wrong?" required /></Op>}</div>)}
        {member && <><Op op="evidence" id={t.id} label="Add evidence"><input name="note" placeholder="What was done, with a link" required /></Op>{!t.done && <Op op="done" id={t.id} label="Mark done" />}</>}</section>)}
      {member && <><Op op="invite" id={p.id} label="Add teammate"><input name="email" type="email" placeholder="Teammate email" required /></Op>
        <Op op="task" id={p.id} label="Add task"><input name="title" placeholder="Task" required /><select name="who">{p.project_members.map(x => <option key={x.user_id} value={x.user_id}>{name(x.user_id)}</option>)}</select><input name="due" type="date" /></Op></>}
    </section>; })}</>;
}
