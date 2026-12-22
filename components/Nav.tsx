'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Nav({ waiting, member, admin }: { waiting: number; member: boolean; admin: boolean }) {
  const at = usePathname()
  const items = [['/', 'Horses'], ['/farms', 'Stud farms'], ...(member ? [['/approvals', 'Approvals' + (waiting ? ` (${waiting})` : '')], ['/add', 'Add horse']] : []), ...(admin ? [['/members', 'Members']] : [])]
  return <nav aria-label="Main">{items.map(([to, name]) => <Link key={to} href={to} prefetch={false} aria-current={at === to ? 'page' : undefined}>{name}</Link>)}</nav>
}
