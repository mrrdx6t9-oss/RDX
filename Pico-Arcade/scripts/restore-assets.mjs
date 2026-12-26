// Restore the losslessly bundled GitHub artwork before running a game/build.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
const entries = JSON.parse(gunzipSync(await readFile(path.join(root,'assets-pack.json.gz'))).toString('utf8'))
const digest = data => createHash('sha256').update(data).digest('hex')
for (const entry of entries) {
  if (!/^(?:P1-Wardrobe|P2-Skills|P3-Adventure)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:png|webp)$/.test(entry.path)) throw new Error('Invalid asset path')
  const bytes = Buffer.from(entry.data,'base64')
  if (digest(bytes)!==entry.sha256) throw new Error('Asset checksum mismatch: '+entry.path)
  const target = path.join(root,entry.path)
  let present
  try { present = await readFile(target) } catch (error) { if (error.code!=='ENOENT') throw error }
  if (present && digest(present)===entry.sha256) continue
  if (present) throw new Error('Asset differs from the release; back it up and remove it before restoring: '+entry.path)
  await mkdir(path.dirname(target),{recursive:true})
  await writeFile(target,bytes)
}
console.log('Verified/restored '+entries.length+' original sprite files')
