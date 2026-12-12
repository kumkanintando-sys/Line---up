'use client'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
export function useUser() {
  const [user,setUser] = useState(null)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(async ({ data:{ user } }) => {
      if (!user) return
      const { data } = await supabase.from('profiles').select('is_admin').eq('id',user.id).single()
      setUser({ id:user.id, admin:!!data?.is_admin })
    })
  },[])
  return user
}
export const run = async (query, then) => { const { error } = await query; error ? alert(error.message) : then() }
