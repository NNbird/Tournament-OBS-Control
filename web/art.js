// Original miniature cityscapes. Only fixed drawing primitives enter the SVG.
const palette = [
  ['#f6a85b', '#ffe6a2', '#dc8749', '#a65036', '#622f39'],
  ['#4193df', '#c6eff9', '#78adcb', '#35638d', '#163454'],
  ['#fe8276', '#ffda96', '#eb8351', '#aa433c', '#542841'],
  ['#25a794', '#e9f5bd', '#79b382', '#267364', '#0d3d3d'],
  ['#b58cf4', '#ffcecb', '#ad78b6', '#694881', '#30244f'],
  ['#fc835a', '#ffe2a5', '#e69957', '#9e4b3e', '#492647'],
  ['#3fb7ee', '#fff1c7', '#ebb36d', '#c3724e', '#643957'],
]
const names = ['dustii', 'nuke', 'mirage', 'ancient', 'train', 'inferno', 'anubis']
const cache = new Map()
const svgURL = (content) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(content)
const emblem = {
  orbit:
    '<g transform="rotate(-32 32 32)" fill="none" stroke="currentColor"><circle cx="32" cy="32" r="19" stroke-width="8"/><ellipse cx="32" cy="32" rx="32" ry="8" stroke-width="3"/></g><circle cx="32" cy="32" r="6"/>',
  relay: '<path d="M3 11h58L31 58l-6-10 18-28H9zm11 15h19L22 43z"/>',
  shield:
    '<path fill-rule="evenodd" d="M32 4 56 13V30Q56 48 32 60Q8 48 8 30V13ZM32 11 15 17V30Q15 44 32 52Q49 44 49 30V17Z"/><path d="m32 19 12 12-12 12-12-12z"/>',
}
export function badge(match, side) {
  const img = document.createElement('img')
  img.className = 'badge ' + side
  img.alt = ''
  const value = match[side + 'Logo']
  const color = side === 'left' ? '#4dc8ff' : '#ff965e'
  img.src = value?.startsWith('data:image/png;base64,')
    ? value
    : svgURL(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" color="${color}" fill="${color}">${emblem[value] || emblem.shield}</svg>`,
      )
  return img
}
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
function scene(i) {
  const [sky, light, far, mid, shade] = palette[i]
  const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
  const path = (d, c) => `<path fill="${c}" d="${d}"/>`
  const round = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const facade = (x, y, w, n) =>
    rect(x, y, w, 220, mid) +
    rect(x, y, 5, 220, light) +
    rect(x - 3, y - 4, w + 6, 6, far) +
    repeat(3, (j) => repeat(n, (k) => rect(x + 9 + (k * (w - 10)) / n, y + 10 + j * 24, 5, 11, shade)))
  const palm = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${path('M-5 130Q7 55 0 0Q15 36 4 130', shade)}${repeat(8, (j) => `<path transform="rotate(${j * 37 - 130})" fill="${shade}" d="M0 0Q20 -19 44 3L29 -2 30 1 18 -3 19 0Z"/>`)}</g>`
  const styles = [
    () =>
      facade(18, 104, 58, 4) +
      rect(47, 61, 18, 45, mid) +
      round(56, 63, 10, mid) +
      rect(55, 44, 2, 17, shade) +
      rect(42, 73, 28, 4, far) +
      rect(0, 135, 120, 75, far) +
      path('M19 207V164Q19 143 49 135Q79 143 79 164V207', shade) +
      palm(94, 91, 0.86),
    () =>
      rect(74, 45, 9, 104, shade) +
      repeat(4, (j) => rect(74, 47 + j * 16, 9, 6, light)) +
      path('M15 73H56Q49 125 74 155H0Q23 125 15 73', mid) +
      rect(14, 71, 44, 4, light) +
      path('M43 76H56Q49 125 74 155H40Z', shade) +
      facade(35, 138, 80, 6) +
      rect(7, 123, 85, 5, far) +
      rect(88, 103, 3, 60, light),
    () =>
      facade(65, 94, 50, 3) +
      facade(-15, 128, 43, 3) +
      rect(36, 77, 20, 57, mid) +
      rect(33, 69, 26, 10, far) +
      round(46, 65, 10, mid) +
      rect(45, 44, 2, 18, mid) +
      rect(30, 100, 32, 7, far) +
      rect(45, 77, 5, 16, shade) +
      path('M0 145 47 125 111 147V208H0', shade) +
      palm(12, 72, 0.89) +
      palm(106, 112, 0.56),
    () =>
      path('M0 152 48 80 114 149V200H0', mid) +
      repeat(7, (j) => rect(31 - 6 * j, 89 + j * 10, 44 + 12 * j, 6, far)) +
      rect(29, 65, 49, 26, mid) +
      rect(22, 60, 63, 8, light) +
      rect(45, 72, 14, 19, shade) +
      path('M45 94H59L77 169H19Z', shade) +
      repeat(9, (j) => rect(44 - j * 1.5, 94 + j * 7, 16 + j * 3, 2, far)) +
      palm(0, 55, 0.9) +
      palm(103, 95, 0.74),
    () =>
      rect(46, 39, 4, 101, shade) +
      rect(3, 53, 110, 5, mid) +
      rect(77, 50, 16, 14, shade) +
      path('M9 53 48 33 97 53H91L48 37 15 53Z', shade) +
      rect(20, 57, 1, 40, shade) +
      facade(-3, 103, 52, 3) +
      facade(67, 87, 55, 3) +
      rect(13, 139, 78, 45, shade) +
      repeat(8, (j) => rect(16 + j * 9, 142, 4, 35, mid)),
    () =>
      facade(50, 84, 35, 2) +
      path('M44 83 67 45 91 83Z', shade) +
      rect(66, 35, 2, 15, shade) +
      round(67, 99, 9, light) +
      rect(66, 93, 2, 7, mid) +
      facade(-10, 121, 65, 4) +
      path('M-12 120 20 97 62 120Z', shade) +
      facade(75, 143, 45, 3) +
      repeat(4, (j) => round(3 + j * 9, 127 - j * 5, 9, mid)),
    () =>
      path('M20 135 73 61 124 135Z', far) +
      path('M73 61 89 135H119Z', mid) +
      path('M16 160 24 55 31 43 37 55 43 160Z', mid) +
      path('M31 43 37 55 43 160H31Z', shade) +
      rect(40, 128, 70, 71, mid) +
      rect(36, 121, 75, 10, light) +
      repeat(3, (j) => rect(48 + j * 19, 133, 10, 42, shade)) +
      palm(105, 100, 0.66),
  ]
  const peaks = repeat(2, (k) =>
    path(
      'M0 200V' +
        (90 + k * 12) +
        repeat(11, (j) => ' L' + j * 12 + ' ' + (84 + k * 24 + Math.sin((i + 1) * j + 1) * 11)) +
        ' V200Z',
      k ? far : light,
    ),
  )
  return svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 210" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".64" stop-color="${light}"/></linearGradient></defs>
 <rect width="110" height="210" fill="url(#a)"/>${round(i % 2 ? 30 : 79, 54, 21, light)}
 <g opacity=".55">${peaks}${repeat(5, (j) => rect(((j * 33 + i * 19) % 100) - 15, 30 + j * 10, 40 - j * 4, 1.6, light))}</g>
 ${styles[i]()}<path stroke="${shade}" stroke-width="1.2" fill="none" d="M21 37q4 -1 6 3q1 -4 6 -4m2 -9q3 0 4 2q2 -3 5 -2M-8 96Q50 128 119 86"/>
 </svg>`)
}
export function landscape(name) {
  const slug = name.toLowerCase().replace(/[\s_-]/g, '')
  let id = names.indexOf(slug)
  if (id < 0) id = Array.from(slug).reduce((a, c) => a + c.charCodeAt(0), 0) % 7
  if (!cache.has(id)) cache.set(id, scene(id))
  const img = document.createElement('img')
  img.src = cache.get(id)
  img.alt = ''
  img.className = 'land'
  return img
}
