'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
export function NavLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <Link href={href} className={className} prefetch={false} aria-current={usePathname() === href ? 'page' : undefined}>{children}</Link>
}
