'use client'
import Link from 'next/link'
export default function Failed({ reset }: { error: Error; reset: () => void }) {
  return <div className="w page"><h1>This page did not open</h1><p>Something went wrong on our side. Nothing you saved is lost.</p><div className="row"><button type="button" onClick={reset}>Try again</button><Link className="btn quiet" href="/">All horses</Link></div></div>
}
