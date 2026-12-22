// Copies the map library to public/map. The browser loads it from there only when a map is opened, so no other page grows.
import { copyFile, mkdir } from 'node:fs/promises'
const from = new URL('../node_modules/maplibre-gl/dist/', import.meta.url), to = new URL('../public/map/', import.meta.url)
await mkdir(to, { recursive: true })
await Promise.all(['maplibre-gl.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl.css'].map(f => copyFile(new URL(f, from), new URL(f, to))))
