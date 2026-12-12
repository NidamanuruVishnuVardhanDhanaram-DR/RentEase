import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSeedData } from './seed.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), 'rentease-db.json')
  : path.join(__dirname, 'db.json')

let memoryFallback = null

export function readDb() {
  if (memoryFallback && process.env.VERCEL) {
    if (fs.existsSync(DB_PATH)) {
      try { return JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) } catch {}
    }
    return memoryFallback
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData()
    writeDb(seed)
    return seed
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'))
  } catch {
    const seed = createSeedData()
    writeDb(seed)
    return seed
  }
}

export function writeDb(data) {
  memoryFallback = data
  try {
    const tmpPath = `${DB_PATH}.tmp`
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8')
    fs.renameSync(tmpPath, DB_PATH)
  } catch {
    // Fallback to in-memory copy if filesystem is read-only
  }
  return data
}

export function resetDb() {
  const seed = createSeedData()
  return writeDb(seed)
}
