// One timeline per graphic. The underlying DOM always holds the final frame.
// No delayed callbacks: hiding, replacing or interrupting a cue is immediate.
const ease = 'cubic-bezier(.18,.78,.2,1)'
const motionOK = () =>
  typeof Element.prototype.animate === 'function' &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches

function cue(el, frames, delay, duration, easing = ease) {
  if (!el) return
  for (const anim of el.getAnimations()) {
    if (anim.id === 'entry') anim.cancel()
  }
  el.animate(frames, { id: 'entry', duration, delay, easing, fill: 'backwards' })
}
function enter(el, from, at, duration = 420) {
  cue(
    el,
    [
      { opacity: 0, transform: from },
      { opacity: 1, transform: 'none' },
    ],
    at,
    duration,
  )
}
function stamp(el, at) {
  cue(
    el,
    [
      { opacity: 0, transform: 'scale(.6)' },
      { opacity: 1, transform: 'scale(1.11)', offset: 0.63 },
      { opacity: 1, transform: 'scale(1)' },
    ],
    at,
    370,
  )
}
function reveal(tile, at) {
  const get = (s) => tile.querySelector(s)
  enter(tile, 'translateY(13%) scale(.96)', at, 490)
  cue(get('.scenery'), [{ transform: 'scale(1.28)' }, { transform: 'scale(1)' }], at, 900)
  enter(get('.step'), 'translateY(-70%)', at + 85, 280)
  enter(get('.mapname'), 'translateY(65%)', at + 130)
  if (tile.classList.contains('pending')) return
  // Keep a full-colour copy only during the veto, then expose the muted image.
  cue(get('.before-ban'), [{ opacity: 1 }, { opacity: 0 }], at + 230, 340)
  stamp(get('.owner'), at + 255)
  stamp(get('.verdict'), at + 290)
  enter(get('.mode'), 'translateY(100%)', at + 290, 310)
  cue(
    get('.sweep'),
    [
      { transform: 'translateX(-160%) skewX(-16deg)', opacity: 0 },
      { opacity: 0.85, offset: 0.4 },
      { transform: 'translateX(320%) skewX(-16deg)', opacity: 0 },
    ],
    at + 235,
    620,
    'ease-in-out',
  )
}
export function play(card) {
  if (!card || !motionOK()) return
  for (const a of card.getAnimations({ subtree: true })) {
    if (a.id === 'entry') a.cancel()
  }
  enter(card, 'translateY(3%)', 0, 320)
  enter(card.querySelector('.cap b'), 'translateX(15%)', 80)
  enter(card.querySelector('.strip .left'), 'translateX(-11%)', 105)
  enter(card.querySelector('.strip .right'), 'translateX(11%)', 105)
  stamp(card.querySelector('.series'), 190)
  card.querySelectorAll('.tile').forEach((el, i) => reveal(el, 270 + i * 310))
  card.querySelectorAll('.match').forEach((el, i) => enter(el, 'translateY(32%)', 145 + i * 145))
  for (const table of card.querySelectorAll('.stat-table')) {
    const left = table.classList.contains('left')
    Array.from(table.children).forEach((row, i) => {
      const at = 235 + i * 110
      enter(row, left ? 'translateX(-8%)' : 'translateX(8%)', at)
      if (i) stamp(row.querySelector('span:last-child'), at + 140)
    })
  }
}

function pulse(el) {
  cue(
    el,
    [
      { transform: 'translateY(.24em) scale(.9)', opacity: 0.5 },
      { transform: 'translateY(-.05em) scale(1.14)', opacity: 1, color: '#ffdf8c', offset: 0.48 },
      { transform: 'none', opacity: 1 },
    ],
    0,
    400,
  )
}

// Reconcile the fixed program layout by slot. Keep untouched nodes, including
// their running animations, even when a different output was just published.
function patch(old, next, animate) {
  if (old.isEqualNode(next)) return
  if (next.matches('.tile')) {
    old.replaceWith(next)
    if (animate) reveal(next, 0)
    return
  }
  if (old.tagName !== next.tagName || !next.children.length || !old.children.length) {
    old.replaceWith(next)
    if (!animate) return
    if (next.matches('.digit, .numbers > span')) pulse(next)
    else if (next.matches('.numbers, .empty, .badge')) enter(next, 'translateY(10%)', 0, 270)
    return
  }
  if (old.className !== next.className) {
    old.className = next.className
    if (animate && old.matches('.match.current')) enter(old, 'translateX(-2%)', 0, 320)
  }
  const before = Array.from(old.children)
  const after = Array.from(next.children)
  before.slice(after.length).forEach((el) => el.remove())
  after.forEach((el, i) => {
    if (before[i]) patch(before[i], el, animate)
    else {
      old.append(el)
      if (animate) enter(el, 'translateY(15%)', 0, 300)
    }
  })
}
export function present(target, card) {
  const old = target.firstElementChild
  if (!old || old.className !== card.className || old.dataset.slot !== card.dataset.slot) {
    target.replaceChildren(card)
    play(card)
  } else patch(old, card, motionOK())
}
