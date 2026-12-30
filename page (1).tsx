import { db } from '@/lib/supabase';
import { redirect } from 'next/navigation';
async function auth(f: FormData) {
  'use server';
  const s = await db(), email = String(f.get('email')).trim(), password = String(f.get('password') ?? ''), mode = f.get('mode');
  const to = `${process.env.SITE_URL}/auth/confirm`;
  if (mode === 'reset') { await s.auth.resetPasswordForEmail(email, { redirectTo: to }); redirect('/login?m=If that account exists, a reset link is on its way.'); }
  if (password.length < 10) redirect('/login?m=Use a password of at least 10 characters.');
  if (mode === 'up') {
    const { error } = await s.auth.signUp({ email, password, options: { emailRedirectTo: to, data: { full_name: String(f.get('name')).slice(0, 80) } } });
    redirect('/login?m=' + (error ? 'Could not create the account. Try again later.' : 'Check your email to verify your account.'));
  }
  const { error } = await s.auth.signInWithPassword({ email, password });
  redirect(error ? '/login?m=Email or password is incorrect, or the email is not verified.' : '/dashboard');
}
export default async function Login({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const field = (mode: string, label: string) => <form action={auth}>
    <input type="hidden" name="mode" value={mode} />
    {mode === 'up' && <input name="name" placeholder="Full name" required />}
    <input name="email" type="email" placeholder="College email" required />
    {mode !== 'reset' && <input name="password" type="password" placeholder="Password" required />}
    <button>{label}</button></form>;
  return <>{m && <p role="status">{m}</p>}
    <h2>Sign in</h2>{field('in', 'Sign in')}
    <h2>Create account</h2>{field('up', 'Create account')}
    <h2>Forgot password</h2>{field('reset', 'Send reset link')}</>;
}
