'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { leaveView } from '@/server/actions/support'

/** The bar over every page while admin looks as a member. Only admin sees it, so it is in English. */
export function Looking({ name, ends, over }: { name: string; ends: string; over: boolean }) {
  const router = useRouter()
  useEffect(() => { if (over) return; const timer = setTimeout(() => router.refresh(), Math.max(0, Date.parse(ends) - Date.now()) + 1000); return () => clearTimeout(timer) }, [ends, over, router])
  return <div className="looking" role="status"><div className="w"><p>{over ? <><b>The 15 minutes are over.</b> Go back to your own account.</> : <><b>You see the site as {name}.</b> Look only, until {new Date(ends).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}.</>}</p>
    <form action={leaveView}><button>Leave</button></form></div></div>
}
