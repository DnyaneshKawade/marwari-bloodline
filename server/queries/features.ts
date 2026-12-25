import 'server-only'
import type { Feature } from '../../domain/features'
import { db } from '../db'

export const isOn = async (name: Feature) => (await db()<{ is_on: boolean }[]>`select is_on from features where name = ${name}`)[0]?.is_on ?? false
export const allFeatures = async () => Object.fromEntries((await db()<{ name: string; is_on: boolean }[]>`select name, is_on from features`).map(f => [f.name, f.is_on])) as Partial<Record<Feature, boolean>>
