'use strict'

const $ = selector => document.querySelector(selector)
const games = ['Wardrobe', 'Skills', 'Adventure']
const modes = ['Blitz', 'Adventure', 'Endless']
const bestKeys = ['picoBest', 'picoSkillsBest', 'picoP3_0', 'picoP3_1', 'picoP3_2']
const scoreKey = 'picoArcade.ranks.v1'
const cards = [...document.querySelectorAll('.game')]
const ranking = $('#ranking')
const profile = $('#profile')
const nickname = $('#nickname')
const session = $('#session')
let player = 'Player 1'
let current = -1
let frame
let selected = 0
let mode = 0
let persistent = true

// Preserve existing device records without counting the same best after each reload.
function readBoards() {
  const empty = bestKeys.map(() => [])
  try {
    const saved = localStorage.getItem(scoreKey)
    if (saved) {
      const rows = JSON.parse(saved)
      return empty.map((_, i) => Array.isArray(rows?.[i]) ? rows[i].filter(row =>
        typeof row?.name === 'string' && Number.isSafeInteger(row.score) && row.score >= 0
      ).slice(0, 5) : [])
    }
    return bestKeys.map(key => {
      const score = Number(localStorage.getItem(key))
      return score > 0 && Number.isSafeInteger(score) ? [{name:'Previous best', score}] : []
    })
  } catch {
    persistent = false
    return empty
  }
}

let boards = readBoards()
function save() {
  if (!persistent) return
  try { localStorage.setItem(scoreKey, JSON.stringify(boards)) }
  catch { persistent = false }
}
save()
window.addEventListener('storage', event => {
  if (!persistent || (event.key !== scoreKey && event.key !== null)) return
  boards = readBoards()
  if (ranking.open) renderRanks()
})

window.addEventListener('message', event => {
  if (!frame || event.source !== frame.contentWindow) return
  // Browsers may report a local file's opaque origin as "null".
  if (event.origin !== location.origin && !(location.protocol === 'file:' && event.origin === 'null')) return
  if (event.data?.type !== 'pico:score') return
  const {score, mode: roundMode = 0} = event.data
  if (!Number.isSafeInteger(score) || score < 0) return
  if (!Number.isInteger(roundMode) || roundMode < 0 || roundMode > (current === 2 ? 2 : 0)) return
  selected = current
  mode = roundMode
  const rows = boards[selected + mode]
  rows.push({name:player, score})
  rows.sort((a,b) => b.score - a.score)
  rows.splice(5)
  save()
})

function launch(index) {
  if (frame) return
  selected = current = index
  mode = 0
  $('#lobby').hidden = true
  session.hidden = false
  $('.bar span').textContent = player
  frame = document.createElement('iframe')
  frame.title = $('.bar strong').textContent = 'Pico’s ' + games[index]
  frame.src = 'P' + (index + 1) + '-' + games[index] + '/index.html'
  frame.addEventListener('load', event => event.currentTarget.focus(), {once:true})
  session.append(frame)
}

function leave() {
  if (!frame) return
  frame.remove()
  frame = null
  session.hidden = true
  $('#lobby').hidden = false
  cards[current].focus({preventScroll:true})
  current = -1
}

cards.forEach((card, i) => card.onclick = () => {
  history.pushState({arcade:i}, '', '#' + games[i].toLowerCase())
  launch(i)
})
$('#back').onclick = () => {
  leave()
  if (history.state?.arcade != null) history.back()
}
window.addEventListener('popstate', event => {
  leave()
  if (cards[event.state?.arcade]) launch(event.state.arcade)
})
if (cards[history.state?.arcade]) launch(history.state.arcade)
document.addEventListener('keydown', event => {
  if (frame || ranking.open || profile.open || event.altKey || event.metaKey || event.ctrlKey) return
  const direction = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[event.key]
  if (!direction) return
  event.preventDefault()
  const i = cards.indexOf(document.activeElement)
  cards[i === -1 ? 0 : (i + direction + cards.length) % cards.length].focus()
})

$('#player').onclick = () => {
  nickname.value = player
  profile.showModal()
  nickname.select()
}
$('#profile .close').onclick = () => profile.close()
$('#rename').onsubmit = event => {
  event.preventDefault()
  if (!nickname.value.trim()) return
  player = nickname.value.trim()
  $('#player span').textContent = player
  profile.close()
}

function choices(selector, labels, select) {
  labels.forEach((label, i) => {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => { select(i); renderRanks() }
    $(selector).append(button)
  })
}
choices('#boards', games, index => {selected = index})
choices('#modes', modes, index => {mode = index})

function renderRanks() {
  $('#modes').hidden = selected !== 2
  for (const [id,index] of [['#boards',selected],['#modes',mode]]) {
    Array.from($(id).children).forEach((button,i) => button.setAttribute('aria-pressed', i === index))
  }
  const rows = boards[selected + (selected === 2 ? mode : 0)]
  const results = $('#results')
  if (rows.length) {
    const list = document.createElement('ol')
    for (const row of rows) {
      const li = document.createElement('li')
      const value = document.createElement('strong')
      value.textContent = row.score.toLocaleString('en-US')
      li.append(row.name, value)
      list.append(li)
    }
    results.replaceChildren(list)
  } else {
    const empty = document.createElement('p')
    empty.textContent = 'Finish a round to post the first score.'
    results.replaceChildren(empty)
  }
  $('#storage').textContent = persistent ? 'Top 5 rounds on this browser' : 'Storage unavailable. Scores last until you reload.'
}
$('#scores').onclick = () => { renderRanks(); ranking.showModal() }
