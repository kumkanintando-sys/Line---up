import './globals.css'
import Link from 'next/link'
import { Bricolage_Grotesque, Figtree } from 'next/font/google'
const d = Bricolage_Grotesque({ subsets:['latin'], variable:'--display' })
const b = Figtree({ subsets:['latin'], variable:'--body' })
export const metadata = { title:'LINEUP: Find your place. Book your table.' }
export default function Layout({ children }) {
  return (<html lang="en-ZA" className={`${d.variable} ${b.variable}`}><body>
    <header className="flex items-center justify-between bg-burgundy px-5 py-4 text-cream">
      <Link href="/" className="font-display text-2xl font-extrabold">LINEUP</Link>
      <nav className="flex gap-4 text-sm"><Link href="/posts">Posts</Link><Link href="/business">Business</Link><Link href="/admin">Admin</Link><Link href="/login">Sign in</Link></nav>
    </header>{children}</body></html>)
}
