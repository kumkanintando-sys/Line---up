'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useUser, run } from '../../lib/useUser'
export default function Posts() {
  const user = useUser()
  const [posts,setPosts] = useState([]), [places,setPlaces] = useState([]), [mine,setMine] = useState(false)
  const load = useCallback(async () => {
    if (!supabase) return
    setPosts((await supabase.from('posts').select('*,restaurants(name)').order('created_at',{ascending:false}).limit(50)).data || [])
    setPlaces((await supabase.from('restaurants').select('id,name').eq('status','approved').order('name')).data || [])
  },[])
  useEffect(() => { load() },[load,user])
  return (<main className="mx-auto max-w-xl px-5 py-6">
    <h1 className="font-display text-4xl font-bold text-burgundy">Experiences</h1>
    {user ? <form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault(); const f=e.target
        run(supabase.from('posts').insert({ body:f.body.value, restaurant_id:f.place.value||null }), ()=>{f.reset(); load()})}}>
      <select name="place" aria-label="Restaurant" className="field"><option value="">Choose a restaurant (optional)</option>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <textarea name="body" required maxLength={2000} rows={3} aria-label="Your experience" placeholder="How was it?" className="field"/>
      <button className="btn">Share</button>
      <label className="ml-4"><input type="checkbox" checked={mine} onChange={e=>setMine(e.target.checked)}/> Only my posts</label>
    </form> : <p className="mt-3"><a href="/login" className="underline">Sign in</a> to share yours.</p>}
    {!posts.length && <p className="mt-4">No posts yet.</p>}
    {posts.filter(p=>!mine || p.user_id===user?.id).map(p=><article key={p.id} className="border-b border-charcoal/15 py-4">
      <b>{p.author_name}</b>{p.restaurants && <> at {p.restaurants.name}</>}<p>{p.body}</p>{p.hidden && <em>Hidden by admin </em>}
      {user?.admin && <button className="mr-3 underline" onClick={()=>run(supabase.from('posts').update({ hidden:!p.hidden }).eq('id',p.id), load)}>{p.hidden?'Show':'Hide'}</button>}
      {user && (user.admin || p.user_id===user.id) && <button className="underline" onClick={()=>confirm('Delete this post?') && run(supabase.from('posts').delete().eq('id',p.id), load)}>Delete</button>}
    </article>)}
  </main>)
}
