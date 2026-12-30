// No app bridge or storage here: the same renderer works in the main page and in a restricted native overlay.
const ReminderCards = (() => {
  const names = Object.freeze({
    spring: '清泉',
    beat: '律动岛',
    hills: '山岚',
    paper: '手帐纸笺',
    cat: '像素猫',
    plain: '素简',
    orbit: '星轨',
    stamp: '风景邮票',
    pulse: '经典心电波',
    glass: '玻璃胶囊',
  })
  const normalize = (value) => (typeof value === 'string' && Object.hasOwn(names, value) ? value : 'glass')
  // Local CC0 / public-domain landscapes, with credits in scenery/CREDITS.txt.
  const photo = Object.fromEntries(
    Object.entries({ water: 'morning-15', stand: 'afternoon-11', eye: 'morning-27' }).map(([k, v]) => [
      k,
      new URL('../scenery/' + v + '.avif', document.currentScript.src).href,
    ]),
  )
  let uid = 0
  const svg = (vb, content, attr = '') => `<svg viewBox="${vb}" aria-hidden="true" ${attr}>${content}</svg>`
  const lineIcon = (paths, size = 18, width = 1.9) =>
    svg(
      '0 0 24 24',
      paths,
      `width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`,
    )
  const check = (size = 18, weight = 2.25) => lineIcon('<path d="M5 12.2 9.4 16.6 19 7"/>', size, weight)
  const smallClock = lineIcon('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>', 13, 1.7)
  function droplet(id) {
    return svg(
      '0 0 52 54',
      `<defs><linearGradient id="${id}deep" x1=".25" y1=".08" x2=".8" y2="1"><stop stop-color="#9cefff"/><stop offset=".49" stop-color="#50c5ff"/><stop offset=".88" stop-color="#2082fa"/><stop offset="1" stop-color="#72c6ff"/></linearGradient><radialGradient id="${id}pool" cx=".34" cy=".84" r=".75"><stop stop-color="#79f5fd"/><stop offset=".64" stop-color="#1494ff"/><stop offset="1" stop-color="#125eff"/></radialGradient></defs>
 <ellipse cx="26" cy="49.3" rx="14" ry="1.8" fill="#64b4fa" opacity=".23"/><g class="rc-liquid"><path fill="url(#${id}deep)" stroke="#4aaaf4" stroke-width=".65" d="M26 3C24 3 8 21.1 8 30a18 18 0 0 0 36 0C44 20.8 28 3 26 3Z"/><path d="M10 29Q18 23 26 28T42 28C43 40 34 46 26 46S9 40 10 29" fill="url(#${id}pool)"/><path d="M10.5 29C23 19.8 30 36 41.5 27.1" stroke="#e8fffe" stroke-width="1.1" fill="none" opacity=".87"/><path d="M17 21Q18 17 24 11" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/><circle class="rc-speck" cx="15" cy="25.7" r="1.7"/><path d="M34 41q5-3 5-9" fill="none" stroke="#c4fbff" stroke-width="1.7" stroke-linecap="round" opacity=".8"/></g><circle cx="44" cy="10" r="3.2" fill="#76d3ff"/><circle cx="43" cy="9" r="1.15" fill="#fff"/><circle cx="5" cy="37" r="2.2" fill="#7bcfff"/>`,
      'width="49" height="51"',
    )
  }
  function wavelets() {
    return svg(
      '0 0 318 27',
      '<path d="M0 8 Q46 -3 117 14T247 13T330 3V29H0" fill="#bbebff" opacity=".65"/><path d="M-4 11 C55 34 125 0 182 12 S262 30 326 1 L326 29H-4" fill="#8ccefa" opacity=".45"/><path d="M0 7 C74 1 132 31 202 18 S289 1 318 11" stroke="#fff" stroke-width="1.4" opacity=".8" fill="none"/>',
      'preserveAspectRatio="none"',
    )
  }
  function hills(id) {
    const pine = (x, y, s, color) =>
      `<g transform="translate(${x},${y}) scale(${s})" fill="${color}"><path d="M0 0l-2 -2 -6 1 3 -3 -5 1 6 -6 -3 1 5 -6 -3 1 4 -6 -2 1 3 -9 3 9 -2 -1 4 7 -3 -1 5 6 -4 -1 7 7 -6 -1 2 2z"/><path d="M-1 -7h2v12h-2z"/></g>`
    const treeLine = Array.from({ length: 44 }, (_, j) => {
      let x = 206 + j * 3,
        y = 90 - (x - 206) * 0.23 + 3 * Math.sin(j * 0.55)
      return pine(x, y, 0.22 + 0.22 * Math.abs(Math.sin(j * 13.25)), '#387e76')
    }).join('')
    return svg(
      '0 0 330 98',
      `<defs><linearGradient id="${id}sky" x1="0" y1="1" x2=".2" y2="0"><stop stop-color="#f5f2ce"/><stop offset=".54" stop-color="#e5f2de"/><stop offset="1" stop-color="#b7e6df"/></linearGradient><linearGradient id="${id}mist"><stop offset="0" stop-color="#f1f6dd" stop-opacity=".85"/><stop offset=".26" stop-color="#e8f7e6" stop-opacity=".77"/><stop offset=".66" stop-color="#eaf6e1" stop-opacity="0"/></linearGradient><linearGradient id="${id}water" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f5f7d9"/><stop offset="1" stop-color="#97cfc1"/></linearGradient></defs>
 <path fill="url(#${id}sky)" d="M0 0H330V98H0z"/><circle cx="226" cy="33" r="19" fill="#fff4c8" opacity=".52"/><circle cx="226" cy="33" r="14.5" fill="#ff996a"/><g fill="#fffadf" opacity=".79"><path d="M148 34q20-2 23-3t13 0q15 0 24 2zM199 39l17-2 10 1 22 1zM275 18l-34 1 17-3z"/></g>
 <path fill="#a2cfc0" d="M0 41l19-5 21 7 26-5 42 14 36-8 9-5 7 1 16-12 5 3 3-1 7 5 8 3 4 3 14 3 20-8 5-4 5 1 8-4 3-5 6 1 12-7 6 4 7-1 13-10 10 4 18-7V98H0Z"/>
 <path fill="#73af9e" d="M40 62l47-6 20 4 31-8 15 2 27-9 11 1 12 5 6-1 5 2 20-6 14-8 10 3 9-1 10-6 16-8 14 1 8-6 18 4v73H40z"/><path fill="#508f83" d="M330 37l-22-5-10 9-14-1-19 10-22 6-38 8-24-4-12 1-16-3-18 5-37-1-35 10h267z"/>
 <path d="M0 67h330v31H0Z" fill="url(#${id}water)"/><g fill="#fffce3"><path d="M189 69h54l-27 1zM209 72h33l-21 1zM218 76h14l-5 1zM170 79h36l-15 1zM128 86h51l-28 1z"/></g><path d="M0 54Q34 52 75 65T169 73L0 81Z" fill="#6aa192"/><path d="M0 0h330v98H0Z" fill="url(#${id}mist)"/>
 <path fill="#478479" d="M0 64Q40 72 77 78T155 91L0 98Z"/><path fill="#285f59" d="M0 74l24 5 4-1 22 7 15 1 20 6 33 6H0z"/>
 ${treeLine}<path fill="#387e76" d="M188 92l34-9 35-6 39-10 34-6v37H188z"/><path fill="#184f4a" d="M330 62q-22 15-41 13t-48 11l-45 8-32 4h166z"/>
 ${[
   [234, 92, 0.5],
   [252, 88, 0.74],
   [264, 88, 0.52],
   [278, 82, 0.75],
   [299, 83, 0.87],
   [317, 77, 1.18],
   [330, 72, 1.6],
   [10, 87, 0.65],
   [22, 88, 0.43],
   [36, 92, 0.48],
   [48, 93, 0.6],
   [59, 98, 0.7],
 ]
   .map((a) => pine(...a, '#184f4a'))
   .join('')}
 <g fill="none" stroke="#295550" stroke-linecap="round"><path d="M126 25q4-2 7 2 1-4 6-5M146 16q3 0 4 2 1-3 5-3M146 30q2-1 4 1 2-3 4-3"/></g>`,
      'preserveAspectRatio="none"',
    )
  }
  function sketch(k) {
    const shapes = {
      water: `<g transform="rotate(-7 30 32)"><path fill="#fcffef" d="M10 14q13 4 36-1l-5 36q-11 5-25 1Z"/><path fill="#8ddbe9" stroke="none" d="M15 27q4-4 13 0t13-1l-2 21q-9 4-21 1Z"/><path d="M12 15Q27 10 46 13M15 27q4-4 13 0t13-1M21 36v2m14-3v2m-10 5q4 4 7-1M18 7l-2-4m11 4 1-6M39 7l4-3"/><path d="M7 54h40" opacity=".5"/></g><path d="M49 24q2-6 4-7l3 5q2 6-4 6-3 0-3-4" fill="#99dbdf"/>`,
      eye: `<path d="M4 28Q28 1 55 28 31 54 4 28Z" fill="#fffceb"/><circle cx="30" cy="27" r="10" fill="#85c7bc"/><circle cx="31" cy="27" r="5" fill="#442d1c"/><path d="M14 14l-4-6m17 2V3m14 10 5-6M20 49l-2 4m19-5 3 4"/>`,
      stand: `<circle cx="29" cy="12" r="7" fill="#f9fbdb"/><path fill="#f5b176" d="M21 23l8-2 8 1 1 18-18-1z"/><path d="M22 24Q5 18 6 9m31 16q14-5 16-16M24 39l-4 14h-6m21-14 4 14h6M5 6 4 2m48 4 2-4"/>`,
      bell: `<path d="M9 43Q16 36 15 23Q16 9 29 9q15 0 15 14 1 17 8 20Z" fill="#ffb45c"/><path d="M25 46Q30 56 36 46M27 7V4m-17 9-5-3m43 3 6-4"/>`,
    }
    return svg(
      '0 0 60 60',
      shapes[k],
      `width="53" height="53" fill="none" stroke="#623c22" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"`,
    )
  }
  function cat(k) {
    const sprite = [
      '...##........##.......',
      '...#w#......#w#.......',
      '...#wp######pw#.......',
      '..#wwwwwoowwwww#......',
      '..#wwwwwoowwwww#......',
      '.#wwwwwwwwwwwwww#.....',
      '.#ww#wwwwwww#www#.....',
      '.#ww#wwwwwww#www#.....',
      '.#wppww#ww#wwppw#.....',
      '..#wwwww##wwwww#......',
      '...##wwwwwwww##....##.',
      '...#wwwwwwwwww#...#wo#',
      '..#wwwwwwwwwwwo#..#o#.',
      '..#owwwwwwwwwwwo##wo#.',
      '..#oowwwwwwwwwwooow#..',
      '...#oowwwwwwwwooo##...',
      '....#############.....',
    ]
    const cols = { w: '#fffdf8', o: '#f4b35a', p: '#ff959c', '#': '#312449' }
    let points = ''
    for (let j = 0; j < sprite.length; j++)
      for (let i = 0; i < sprite[j].length; i++)
        if (cols[sprite[j][i]])
          points += `<path d="M${i + 1} ${j + 4}h1v1h-1z" fill="${cols[sprite[j][i]]}"/>`
    const tea = `<path d="M13 13h10v1h2v5h-3v2h-8v-2h-1z" fill="#342856"/><path d="M14 14h8v2h-1v4h-6v-2h-1zM22 15h2v3h-2z" fill="#baf5ff"/><path d="M15 17h6v3h-6z" fill="#62bce9"/><path d="M18 12v-2h-1V8h1V7 M21 12v-2h1V8" stroke="#655495" fill="none"/>`
    return svg(
      '0 0 29 23',
      `<ellipse cx="14" cy="21" rx="12" ry="1.1" fill="#3d2365" opacity=".26"/>${points}${k === 'water' ? tea : ''}<g class="rc-heart"><path fill="#ed558e" d="M20 2h2v1h1V2h2v1h1v2h-1v1h-1v1h-1v1h-1V7h-1V6h-1V5h-1V3h1z"/><path d="M21 3h1v1h-1z" fill="#ffcfeb"/></g><path d="M2 1v4M0 3h4M26 9h3M27.5 7.5v3" stroke="#7958cf" fill="none"/>`,
      'shape-rendering="crispEdges"',
    )
  }
  function sky() {
    return svg(
      '0 0 325 88',
      `<g fill="none" stroke="#cbb6fc" stroke-width=".6"><path d="M-11 63Q44 -8 180 -9 M49 107Q161 96 300 -7 M175 92Q296 70 332 31" opacity=".29"/></g>${[
        [13, 18],
        [80, 14],
        [187, 20],
        [225, 60],
        [313, 61],
        [281, 74],
        [156, 80],
        [88, 71],
        [28, 72],
        [18, 80],
        [272, 21],
        [297, 10],
        [211, 40],
        [199, 68],
        [242, 14],
        [103, 9],
        [299, 70],
        [169, 8],
        [74, 49],
        [276, 63],
      ]
        .map(
          ([x, y], i) =>
            `<circle cx="${x}" cy="${y}" r="${0.5 + (i % 4) * 0.22}" opacity="${0.4 + (i % 3) * 0.25}" fill="#fbe9c8"/>`,
        )
        .join('')}<g fill="#ffecbf">${[
        [212, 23, 5],
        [242, 69, 3],
        [66, 72, 3],
        [306, 18, 2.5],
        [21, 26, 2],
      ]
        .map(
          ([x, y, r]) =>
            `<path class="rc-tStar" d="M${x} ${y - r}q.4 ${r} ${r} ${r}q-${r} .4 -${r} ${r}q-.4 -${r} -${r} -${r}q${r} -.4 ${r} -${r}"/>`,
        )
        .join('')}</g>`,
      'preserveAspectRatio="none"',
    )
  }
  function orbit(id) {
    return svg(
      '0 0 64 64',
      `<defs><linearGradient id="${id}sun" x1="0" y1="0" x2=".45" y2="1"><stop stop-color="#fff8cd"/><stop offset=".46" stop-color="#ffc5a3"/><stop offset=".78" stop-color="#ff8f93"/><stop offset="1" stop-color="#c570b8"/></linearGradient><clipPath id="${id}clip"><circle cx="32" cy="32" r="17"/></clipPath></defs><circle cx="32" cy="32" r="30" fill="none" stroke="#d3c3ff44"/><circle class="rc-sweep" cx="32" cy="32" r="30" fill="none" stroke="#d7c6ff" stroke-width="1.7" pathLength="100" stroke-linecap="round" transform="rotate(-90 32 32)"/><g transform="rotate(-26,32,32)"><ellipse cx="32" cy="32" rx="30" ry="7" fill="none" stroke="#ffcc97"/><circle class="rc-planet" cx="32" cy="32" r="17" fill="url(#${id}sun)"/><g clip-path="url(#${id}clip)" fill="none" opacity=".48"><path d="M11 25q23 7 43 1M12 27q19 6 43 1M15 38q22 4 36-1" stroke="#fff9e2"/><path d="M11 41q21 4 43 0" stroke="#d86da6" stroke-width="4"/></g><path d="M2 32a30 7 0 0 0 60 0" fill="none" stroke="#fff4cb" stroke-width="1.8"/></g>`,
      'width="57" height="57"',
    )
  }
  function postmark(k) {
    return `<span class="rc-pic"><span class="rc-perfs"></span><span class="rc-photo" style="background-image:url(${photo[k] || photo.water})"></span>${svg('0 0 42 26', '<circle cx="25" cy="13" r="11.5"/><circle cx="25" cy="13" r="8.9"/><path d="M0 8Q5 10 10 8T20 8M0 12Q5 14 10 12T20 12M0 16Q5 18 10 16T20 16M20 14l3-4 2 3 2-5 4 6"/>', 'width="39" height="24" stroke="currentColor" fill="none" stroke-width="1.25"')}</span>`
  }
  function classic(id) {
    const path =
      'M0 19H22Q27 19 30 16T38 16L42 18L45 19L48 24L52 6L55 25L59 19Q63 19 67 16T76 17L85 19H120L129 17L140 19L144 23L149 2L154 30L159 12L163 17L169 19H181Q185 19 188 16T197 16L208 19H252L262 17L273 19L278 23L283 6L287 25L291 20L306 19H316'
    return `<span class="rc-wave">${svg('0 0 316 32', `<defs><linearGradient id="${id}ecg"><stop stop-color="#388aff" stop-opacity="0"/><stop offset=".15" stop-color="#33aeef"/><stop offset=".32" stop-color="#7985ed"/><stop offset=".51" stop-color="#22efdf"/><stop offset=".81" stop-color="#5d91ff"/><stop offset="1" stop-color="#388aff" stop-opacity="0"/></linearGradient></defs><g stroke="url(#${id}ecg)" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${path}" opacity=".14" stroke-width="6"/><path d="${path}" stroke-width="1.4"/></g><circle cx="169" cy="19" r="7" fill="#65feec" opacity=".3"/><circle cx="169" cy="19" r="2.6" fill="white"/>`)}</span>`
  }

  function render(root, item, live = true) {
    const style = normalize(item.style),
      id = 'rc' + ++uid,
      k = resolveReminderIcon(item.text, item.icon)
    const long =
      (style === 'beat' && item.preview) ||
      Array.from(item.text).length > (['beat', 'hills'].includes(style) ? 4 : 6)
    const minutes = Math.max(1, Math.min(720, Math.round(Number(item.minutes) || 40)))
    const interval = `${item.preview ? '预览 · ' : ''}每 ${minutes} 分钟`
    const action = (inside = check()) =>
      live
        ? `<button class="rc-action" aria-label="知道了">${inside}</button>`
        : `<span class="rc-action">${inside}</span>`
    const desc = (prefix = '', end = '') =>
      `<span class="rc-txt"><strong class="rc-title"></strong><span class="rc-meta">${prefix}${interval}${end}</span></span>`
    const icon = (size, shape = k) => reminderGlyphMarkup(id, shape, size)
    const decor = (svg) => `<span class="rc-decor">${svg}</span>`,
      symbol = (svg, cls = '') => `<span class="rc-symbol ${cls}">${svg}</span>`
    let out = ''
    switch (style) {
      case 'spring':
        out =
          decor(wavelets()) +
          symbol(k === 'water' ? droplet(id) : icon(36)) +
          desc() +
          action('知道了') +
          '<span class="rc-trace"></span>'
        break
      case 'beat':
        out =
          `<span class="rc-bars">${[8, 17, 27, 13, 21, 11].map((h, i) => `<i style="height:${h}px;--c:${['#5adffb', '#52befa', '#7d97ff', '#9f83ff', '#c87cfa', '#f597e7'][i]};--delay:${i * 90}ms"></i>`).join('')}</span>` +
          desc() +
          action()
        break
      case 'hills':
        out = decor(hills(id)) + desc(smallClock) + action()
        break
      case 'paper':
        out = '<span class="rc-tape"></span>' + symbol(sketch(k)) + desc() + action(check(24, 2.4))
        break
      case 'cat':
        out =
          '<span class="rc-mascot">' +
          cat(k) +
          '</span>' +
          desc('', '<span class="rc-caret"></span>') +
          action('收到')
        break
      case 'plain':
        out =
          symbol(
            svg(
              '0 0 36 36',
              '<circle cx="18" cy="18" r="16" fill="none" stroke="#8692a637" stroke-width="1.6"/><circle class="rc-sweep" cx="18" cy="18" r="16" pathLength="100" stroke="#578aff" stroke-width="2.1" fill="none" stroke-linecap="round"/>',
            ) + icon(20),
            'rc-ring',
          ) +
          desc() +
          action('知道了')
        break
      case 'orbit':
        out = decor(sky()) + symbol(orbit(id)) + desc() + action('知道了')
        break
      case 'stamp':
        out = postmark(k) + desc() + '<span class="rc-perf"></span>' + action('收到')
        break
      case 'pulse':
        out =
          symbol(
            svg(
              '0 0 24 24',
              '<path d="M5 15q2-2 2-6a5 5 0 0 1 4-5q1-3 2 0a5 5 0 0 1 4 5q0 4 2 6l1 2H4zM9 19h6q-3 5-6 0" fill="currentColor"/>',
              'width="23" height="23"',
            ),
          ) +
          desc('间奏 · ') +
          action('知道了') +
          classic(id)
        break
      case 'glass':
        out =
          `<span class="rc-pill">${symbol(icon(28))}${desc()}<span class="rc-track"></span></span>` +
          action(check(21))
        break
    }

    // Only static drawing templates are inserted as markup. Reminder text is never HTML.
    root.classList.add('reminder-skin')
    root.classList.toggle('live', live)
    root.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches)
    root.dataset.style = style
    const card = document.createElement('div')
    card.className = `rc-toast rc-${style}${long ? ' rc-long' : ''}`
    card.innerHTML = out
    card.querySelector('strong').textContent = item.text
    if (!live) card.style.setProperty('--pct', 0.63)
    root.replaceChildren(card)
    if (live) {
      const glyph = card.querySelector('[data-gkind]')?.parentElement
      if (glyph) {
        glyph.id = 'rbGlyph'
        playGlyphContainer(glyph, k)
      }
      card.querySelector('button').classList.add('rb-check')
    }
    return card
  }
  function progress(card, fraction, paused = false) {
    card.classList.toggle('rc-frozen', paused)
    card.style.setProperty('--pct', Math.min(1, Math.max(0, fraction)))
  }
  return { names, normalize, render, progress }
})()
