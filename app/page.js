import Link from 'next/link'
import { supabase } from '../lib/supabase'
export const dynamic = 'force-dynamic'
const cuisines = ['African','Grill','Italian','Indian','Seafood','Café']
export default async function Home({ searchParams }) {
  const q = ((await searchParams).q || '').replace(/[^\p{L}\p{N} '-]/gu,'').trim()
  let list = [], failed = !supabase
  if (supabase) {
    let query = supabase.from('restaurants').select('id,name,suburb,city,cuisine,price_band').eq('status','approved').order('featured',{ascending:false}).limit(24)
    if (q) query = query.or(['name','suburb','city','cuisine'].map(c=>`${c}.ilike.%${q}%`).join(','))
    const { data, error } = await query
    list = data || []; failed = !!error
  }
  return (<main>
    <section className="bg-burgundy px-5 pb-10 pt-8 text-cream"><div className="mx-auto max-w-4xl">
      <h1 className="font-display text-5xl font-extrabold leading-none md:text-7xl">Find your place.<br/>Book your table.</h1>
      <form className="mt-7 flex flex-col gap-3 sm:flex-row">
        <input name="q" defaultValue={q} aria-label="Search restaurants" placeholder="Restaurant, area or cuisine" className="field"/>
        <button className="btn">Search</button>
      </form></div></section>
    <div className="mx-auto max-w-4xl px-5 py-8">
      <nav aria-label="Cuisines" className="flex gap-2 overflow-x-auto pb-2">{cuisines.map(c=>
        <Link key={c} href={`/?q=${encodeURIComponent(c)}`} className="shrink-0 rounded-full border border-burgundy px-4 py-2 text-burgundy">{c}</Link>)}</nav>
      <h2 className="mt-8 font-display text-3xl font-bold">{q ? `Results for “${q}”` : 'Places to eat'}</h2>
      {failed ? <p className="mt-3">Restaurants couldn’t load. Check the Supabase setup and try again.</p>
      : !list.length ? <p className="mt-3">No restaurants found yet. Try another area or cuisine.</p>
      : <ul className="mt-4 divide-y divide-charcoal/15">{list.map(r=>
        <li key={r.id} className="py-4"><h3 className="font-display text-xl font-bold text-burgundy"><Link href={`/restaurant/${r.id}`}>{r.name}</Link></h3>
          <p>{[r.cuisine, r.suburb, r.city].filter(Boolean).join(', ')} {'R'.repeat(r.price_band||0)}</p></li>)}</ul>}
    </div></main>)
}
