'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import { useUser, run } from '../../lib/useUser'
export default function Admin() {
  const user = useUser()
  const [list,setList] = useState([])
  const load = useCallback(async () => { if (user?.admin) setList((await supabase.from('restaurants').select('id,name,status').order('status')).data || []) },[user])
  useEffect(() => { load() },[load])
  if (!user?.admin) return <p className="p-5">Admins only.</p>
  return (<main className="mx-auto max-w-xl px-5 py-6">
    <h1 className="font-display text-4xl font-bold text-burgundy">Admin</h1>
    <Link href="/posts" className="underline">Moderate posts</Link>
    {list.map(r=><div key={r.id} className="border-b border-charcoal/15 py-4">
      <Link href={`/restaurant/${r.id}`} className="font-bold underline">{r.name}</Link> ({r.status})
      <div>{['approved','rejected','suspended'].map(s=><button key={s} className="mr-4 underline" onClick={()=>run(supabase.rpc('set_restaurant_status',{ r:r.id, s }), load)}>Set {s}</button>)}</div></div>)}
  </main>)
}
