import './globals.css';
import Link from 'next/link';
export const metadata = { title: 'Sakshya', description: 'Private student support and fair group-work evidence.' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <nav><Link href="/"><b>Sakshya</b></Link><span><Link href="/dashboard">Dashboard</Link> <Link href="/login">Sign in</Link></span></nav>
    <main>{children}</main>
    <footer>Founded and developed by AKT.Ayush<br />© 2026–2027 AKT.Ayush. All Rights Reserved.</footer>
  </body></html>;
}
