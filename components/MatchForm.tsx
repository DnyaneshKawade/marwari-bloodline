'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Hit } from '@/domain/types'
import { Picker } from './Picker'

export function MatchForm({ sire, dam }: { sire: Hit | null; dam: Hit | null }) {
  const router = useRouter(), [problem, setProblem] = useState('')
  return <form className="fields" onSubmit={e => {
    e.preventDefault()
    const f = new FormData(e.currentTarget), s = f.get('sire'), d = f.get('dam')
    if (!s || !d) return setProblem('Choose both a stallion and a mare.')
    setProblem(''); router.push(`/match?sire=${s}&dam=${d}`, { scroll: false })
  }}><Picker name="sire" label="Stallion" sex="male" start={sire} listedOnly /><Picker name="dam" label="Mare" sex="female" start={dam} listedOnly />{problem ? <p className="err" role="alert">{problem}</p> : null}<div><button>Check</button></div></form>
}
