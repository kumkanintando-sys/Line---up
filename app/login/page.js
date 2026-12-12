'use client'
import { useState } from 'react'
import { supabase } from '../../lib/supabase'
export default function Login() {
  const [isNew,setNew] = useState(false), [msg,setMsg] = useState(''), [busy,setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (!supabase) return setMsg('Add your Supabase keys to .env.local first.')
    const { email, password, name } = Object.fromEntries(new FormData(e.target))
    setBusy(true)
    const { data, error } = isNew
      ? await supabase.auth.signUp({ email, password, options:{ data:{ full_name:name } } })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    setMsg(error ? error.message : data.session ? 'You’re signed in.' : 'Check your email to confirm your account.')
  }
  return (<main className="mx-auto max-w-sm px-5 py-10">
    <h1 className="font-display text-4xl font-bold text-burgundy">{isNew?'Create account':'Sign in'}</h1>
    <form onSubmit={submit} className="mt-6 space-y-3">
      {isNew && <input name="name" required placeholder="Full name" aria-label="Full name" className="field"/>}
      <input name="email" type="email" required placeholder="Email" aria-label="Email" className="field"/>
      <input name="password" type="password" minLength={8} required placeholder="Password" aria-label="Password" className="field"/>
      <button disabled={busy} className="btn w-full">{isNew?'Create account':'Sign in'}</button>
    </form>
    <p role="status" className="mt-3">{msg}</p>
    <button onClick={()=>{setNew(!isNew);setMsg('')}} className="mt-3 underline">{isNew?'I already have an account':'Create an account'}</button>
  </main>)
}
