'use strict'
const key = 'picoArcade.ranks.v1'
const labels = ['Wardrobe', 'Skills', 'Blitz', 'Adventure', 'Endless']
const board = document.querySelector('#boards')
const status = document.querySelector('#status')
const fullscreen = document.querySelector('#fullscreen')

function render() {
  let saved = []
  try {
    saved = JSON.parse(localStorage.getItem(key) || '[]')
    status.textContent = 'Live scores from the same browser and address. No internet required when running locally.'
  } catch {
    status.textContent = 'Score storage unavailable. Open arcade and booth display in the same browser profile.'
  }
  const panels = labels.map((label, i) => {
    const panel = document.createElement('section')
    panel.className = 'board'
    const title = document.createElement('h2')
    title.textContent = label
    const list = document.createElement('ol')
    const rows = Array.isArray(saved?.[i]) ? saved[i].filter(row =>
      typeof row?.name === 'string' && Number.isSafeInteger(row.score) && row.score >= 0
    ).sort((a,b) => b.score - a.score).slice(0,5) : []
    for (let j = 0; j < 5; j++) {
      const item = document.createElement('li')
      const name = document.createElement('span')
      name.className = 'name'
      name.textContent = rows[j]?.name ?? '—'
      if (rows[j]) name.title = rows[j].name
      else item.className = 'empty'
      const score = document.createElement('strong')
      score.textContent = rows[j] ? rows[j].score.toLocaleString('en-US') : '—'
      item.append(name, score)
      list.append(item)
    }
    panel.append(title, list)
    return panel
  })
  board.replaceChildren(...panels)
}
render()
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) render()
})
window.addEventListener('pageshow', render)
fullscreen.hidden = !document.fullscreenEnabled
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    status.textContent = 'Full screen unavailable on this browser. Try the browser’s full-screen control.'
  }
}
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
})
