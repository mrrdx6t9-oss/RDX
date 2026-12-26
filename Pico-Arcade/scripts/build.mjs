import './restore-assets.mjs'
// Dependency-free, allowlisted static output for hosting.
import { mkdir, cp, rm, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
const out = path.join(root, 'dist')
const files = [
  'index.html','arcade.css','arcade.js','stars.svg','leaderboard.html','leaderboard.css','leaderboard.js',
  'P1-Wardrobe/index.html','P1-Wardrobe/style.css','P1-Wardrobe/game.js','P1-Wardrobe/pico.png','P1-Wardrobe/sprint.png',
  'P2-Skills/index.html','P2-Skills/game.js','P2-Skills/assets.js','P2-Skills/assets',
  'P3-Adventure/index.html','P3-Adventure/game.js','P3-Adventure/assets.js','P3-Adventure/assets'
]
for (const file of files) await stat(path.join(root,file))
await rm(out, {recursive:true,force:true})
for (const file of files) {
  const target = path.join(out,file)
  await mkdir(path.dirname(target), {recursive:true})
  await cp(path.join(root,file), target, {recursive:true})
}
console.log('Pico Arcade static deployment ready in dist/')
