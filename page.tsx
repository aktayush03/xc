import Link from 'next/link';
export default function Home() {
  return <>
    <h1>Every contribution on record. Every request heard in private.</h1>
    <p>Sakshya helps colleges run fairer group projects and gives students a quiet way to ask for help.</p>
    <p><Link href="/login">Create your account</Link></p>
    <section><h2>Private support</h2><p>You choose the mentor. Only you and that mentor can read your request through the app. Nobody is scored or diagnosed.</p></section>
    <section><h2>Contribution evidence</h2><p>Tasks, dated evidence notes and disputes. Faculty judge the grade; the software does not.</p></section>
  </>;
}
