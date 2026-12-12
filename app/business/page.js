'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'
import { useUser, run } from '../../lib/useUser'
export default function Business() {
  const user = useUser()
  const [list,setList] = useState([])
  const load = useCallback(async () => { if (user) setList((await supabase.from('restaurants').select('id,name,status').eq('owner_id',user.id)).data || []) },[user])
  useEffect(() => { load() },[load])
  async function upload(rid, file) {
    if (!file) return
    const path = `${rid}/${crypto.randomUUID()}`
    const { error } = await supabase.storage.from('photos').upload(path, file)
    if (error) return alert(error.message)
    run(supabase.from('photos').insert({ restaurant_id:rid, path }), ()=>alert('Photo added.'))
  }
  if (!user) return <p className="p-5"><a href="/login" className="underline">Sign in</a> to manage your business.</p>
  return (<main className="mx-auto max-w-xl px-5 py-6">
    <h1 className="font-display text-4xl font-bold text-burgundy">My business</h1>
    {list.map(r=><div key={r.id} className="border-b border-charcoal/15 py-4">
      <Link href={`/restaurant/${r.id}`} className="font-bold underline">{r.name}</Link> ({r.status})
      <label className="mt-2 block">Add a photo (up to 5 MB) <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>upload(r.id,e.target.files[0])}/></label></div>)}
    <form className="mt-6 space-y-3" onSubmit={e=>{e.preventDefault(); const f=e.target
        run(supabase.from('restaurants').insert({ name:f.rname.value, suburb:f.suburb.value }), ()=>{f.reset(); load()})}}>
      <h2 className="font-display text-2xl font-bold">Register a restaurant</h2>
      <input name="rname" required aria-label="Restaurant name" placeholder="Restaurant name" className="field"/>
      <input name="suburb" required aria-label="Area" placeholder="Area" className="field"/>
      <button className="btn">Send for approval</button></form>
  </main>)
}
