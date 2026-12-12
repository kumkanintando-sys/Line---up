'use client'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '../../../lib/supabase'
import { useUser, run } from '../../../lib/useUser'
export default function Restaurant() {
  const { id } = useParams(), user = useUser()
  const [r,setR] = useState(), [photos,setPhotos] = useState([])
  const load = useCallback(async () => {
    if (!supabase) return
    setR((await supabase.from('restaurants').select('name,suburb,owner_id').eq('id',id).maybeSingle()).data)
    setPhotos((await supabase.from('photos').select('id,path,photo_likes(user_id),photo_comments(id,user_id,author_name,body,hidden,created_at)').eq('restaurant_id',id)).data || [])
  },[id])
  useEffect(() => { load() },[load,user])
  if (!r) return <p className="p-5">{r===null?'Restaurant not found.':'Loading…'}</p>
  const boss = user && (user.admin || user.id===r.owner_id)
  return (<main className="mx-auto max-w-xl px-5 py-6">
    <h1 className="font-display text-4xl font-bold text-burgundy">{r.name}</h1><p>{r.suburb}</p>
    {!photos.length && <p className="mt-4">No photos yet.</p>}
    {photos.map(p => { const liked = p.photo_likes.some(l=>l.user_id===user?.id)
      return (<article key={p.id} className="mt-6">
        <img src={supabase.storage.from('photos').getPublicUrl(p.path).data.publicUrl} alt={`Photo of ${r.name}`} className="w-full rounded-lg"/>
        <button disabled={!user} aria-pressed={liked} className="mt-2 font-bold text-burgundy" onClick={()=>run(liked
          ? supabase.from('photo_likes').delete().match({ photo_id:p.id, user_id:user.id })
          : supabase.from('photo_likes').insert({ photo_id:p.id, restaurant_id:id }), load)}>{liked?'♥':'♡'} {p.photo_likes.length}</button>
        {boss && <button className="ml-4 underline" onClick={()=>confirm('Delete this photo?') && run(supabase.from('photos').delete().eq('id',p.id), async()=>{await supabase.storage.from('photos').remove([p.path]); load()})}>Delete photo</button>}
        {p.photo_comments.sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(c =>
          <p key={c.id} className="mt-2"><b>{c.author_name}</b> {c.body} {c.hidden && <em>(hidden)</em>}
            {boss && <button className="ml-2 underline" onClick={()=>run(supabase.from('photo_comments').update({ hidden:!c.hidden }).eq('id',c.id), load)}>{c.hidden?'Show':'Hide'}</button>}
            {(boss || c.user_id===user?.id) && <button className="ml-2 underline" onClick={()=>run(supabase.from('photo_comments').delete().eq('id',c.id), load)}>Delete</button>}</p>)}
        {user ? <form className="mt-2 flex gap-2" onSubmit={e=>{e.preventDefault(); const f=e.target
            run(supabase.from('photo_comments').insert({ photo_id:p.id, restaurant_id:id, body:f.body.value }), ()=>{f.reset(); load()})}}>
          <input name="body" required maxLength={500} aria-label="Comment" placeholder="Add a comment" className="field"/><button className="btn">Post</button></form>
          : <p><a href="/login" className="underline">Sign in</a> to like and comment.</p>}
      </article>) })}
  </main>)
}
