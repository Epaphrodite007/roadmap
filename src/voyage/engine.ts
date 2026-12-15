import type { VoyageData, VoyageStation, VoyageWeekItem } from './model'

/*
 * Moteur du « voyage » : une scène WebGL de particules (sans bibliothèque) et
 * l'interface posée dessus. Il se branche sur le balisage de VoyagePage et
 * rend une fonction de nettoyage pour React.
 */

/** Bleu système d'Apple en mode sombre : la couleur du chemin et des phases. */
const ACCENT = '#409CFF'
const SEG = 14
const CAMZ = 9.5
const CAMY = -3.6

const esc = (s: unknown) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace('#', ''), 16) || 0x409cff
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const clampPct = (v: number) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0))

const VS = `
attribute vec3 aPos; attribute vec3 aCol; attribute vec2 aMeta;
uniform vec3 uCam, uAccent; uniform float uTime, uAspect, uWarp, uDpr, uSelZ, uSince, uFar;
varying vec3 vCol; varying float vA;
void main(){
  vec3 p = aPos; float k = aMeta.x;
  float seed = fract(sin(dot(aPos.xy, vec2(12.9898,78.233)))*43758.5453);
  if (k < 0.5) { float a = uTime*0.025 + p.z*0.006; float c = cos(a), s = sin(a); p.xy = mat2(c,-s,s,c)*p.xy; }
  if (k > 2.5 && k < 3.5) { float a = uTime*0.45; float c = cos(a), s = sin(a); p.xy = mat2(c,-s,s,c)*p.xy; }
  if (k > 4.5) { p.z = uCam.z - 95.0 + mod(seed*95.0 + uTime*32.0, 96.0) + aPos.z; }
  float sel = (k > 0.5 && k < 4.5) ? smoothstep(2.5, 0.0, abs(aPos.z - uSelZ)) : 0.0;
  float ripple = sel*exp(-uSince*3.2);
  if (k > 0.5 && k < 4.5 && k != 3.0) p.xy *= 1.0 + ripple*0.22;
  vec3 r = p - uCam; float d = -r.z;
  gl_Position = vec4(r.x/uAspect, r.y, 0.0, d);
  float tw = 0.65 + 0.35*sin(uTime*(0.8+seed*2.5) + seed*6.283);
  float pulse = 1.0 + sel*0.3*(0.5 + 0.5*sin(uTime*2.6));
  float sz = aMeta.y*(1.0 + uWarp*(k < 0.5 ? 1.6 : 0.25))*pulse;
  gl_PointSize = clamp(sz*14.0*uDpr/max(d, 0.1), 0.0, 64.0*uDpr);
  float fade = smoothstep(uFar, uFar*0.3, d)*smoothstep(0.4, 2.5, d);
  bool acc = (k > 0.5 && k < 1.5) || (k > 3.5 && k < 4.5);
  vCol = acc ? uAccent*aCol.x : aCol;
  float a = k < 0.5 ? tw*(1.0 + uWarp*0.8) : (1.0 + sel*0.6 + ripple*1.5);
  if (k > 4.5) a = 0.9;
  vA = fade*a;
}`
const FS = `precision mediump float; varying vec3 vCol; varying float vA;
void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a *= a; gl_FragColor = vec4(vCol*a*vA, 1.0); }`

type Uniforms = Record<'cam' | 'accent' | 'time' | 'aspect' | 'warp' | 'dpr' | 'selZ' | 'since' | 'far', WebGLUniformLocation | null>

function buildPoints(data: VoyageData): Float32Array {
  const out: number[] = []
  const R = Math.random
  const push = (x: number, y: number, z: number, r: number, g: number, b: number, k: number, s: number) => out.push(x, y, z, r, g, b, k, s)
  const n = data.stations.length
  const skillCols = [...new Set(data.stations.flatMap((s) => s.skills.map((k) => k.color)))].map(hex)
  const dcols = skillCols.length ? skillCols : [hex(ACCENT)]
  // Poussière d'étoiles, blanc froid
  for (let i = 0; i < 2600; i++) {
    const a = R() * Math.PI * 2, rad = 1.2 + Math.pow(R(), 0.55) * 11, z = 50 - R() * (n * SEG + 90), q = R()
    let c: number[]
    if (q < 0.68) { const v = 0.3 + R() * 0.6; c = [0.72 * v, 0.8 * v, 0.95 * v] }
    else if (q < 0.9) { const v = 0.35 + R() * 0.4; c = [v, v, v * 1.05] }
    else c = dcols[Math.floor(R() * dcols.length)].map((x) => x * 0.6)
    push(Math.cos(a) * rad, Math.sin(a) * rad, z, c[0], c[1], c[2], 0, 0.5 + R() * 1.1)
  }
  // Le chemin : une spirale qui relie les phases, allumée jusqu'à la phase en cours
  const pathLen = Math.max(1, n - 1) * SEG + 30
  for (let i = 0; i < 900; i++) {
    const z = 20 - (i / 900) * pathLen, a = z * 0.22 + Math.PI / 2, rr = 5.3 + (R() - 0.5) * 0.15
    const lit = z > -data.current * SEG
    push(Math.cos(a) * rr, Math.sin(a) * rr, z, lit ? 0.75 : 0.18, 0.2, 0.22, lit ? 1 : 2, lit ? 1.1 : 0.8)
  }
  data.stations.forEach((st, i) => {
    const z = -i * SEG, N = 160
    for (let j = 0; j < N; j++) {
      const t = j / N, a = Math.PI / 2 - t * Math.PI * 2, rr = 3.4 + (R() - 0.5) * 0.08
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr
      if (t < st.pct / 100) {
        push(x, y, z, 1, 1, 1, 1, 2.6)
        if (j % 3 === 0) push(x, y, z, 0.16, 0, 0, 4, 9)
      } else push(x, y, z, 0.22, 0.24, 0.27, 2, 1.5)
    }
    for (let j = 0; j < 70; j++) {
      const a = R() * Math.PI * 2, rr = 4.1 + R() * 0.5
      push(Math.cos(a) * rr, Math.sin(a) * rr, z + (R() - 0.5) * 0.6, 0.2, 0.24, 0.3, 2, 0.9)
    }
    st.skills.forEach((sk, ci) => {
      const c = hex(sk.color), base = ci * ((Math.PI * 2) / st.skills.length) + i * 0.7
      for (let j = 0; j < 18; j++) {
        const a = base + (R() - 0.5) * 0.4, rr = 1.9 + (R() - 0.5) * 0.35
        push(Math.cos(a) * rr, Math.sin(a) * rr, z + (R() - 0.5) * 0.4, c[0], c[1], c[2], 3, 1.2 + R() * 1.6)
      }
    })
  })
  // Étoiles filantes
  for (let s = 0; s < 28; s++) {
    const a = R() * Math.PI * 2, rr = 2 + R() * 8, x = Math.cos(a) * rr, y = Math.sin(a) * rr
    for (let j = 0; j < 9; j++) { const v = 1 - j / 9; push(x, y, -j * 0.35, 0.8 * v, 0.88 * v, v, 5, 1.6 * v + 0.3) }
  }
  return new Float32Array(out)
}

export type VoyageHandle = { destroy: () => void; setWeek: (items: VoyageWeekItem[]) => void }

export function mountVoyage(root: HTMLElement, data: VoyageData, onToggleWeek: (id: string, done: boolean) => void): VoyageHandle {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#v-' + id) as T
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const N = data.stations.length
  const last = Math.max(0, N - 1)
  const cleanups: (() => void)[] = []
  const on = <K extends keyof WindowEventMap>(t: Window | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void) => {
    t.addEventListener(type, fn as EventListener)
    cleanups.push(() => t.removeEventListener(type, fn as EventListener))
  }
  let raf = 0
  let alive = true
  const timers: number[] = []

  const nowIdx = Math.min(data.current, last)
  $('ringWrap').setAttribute('aria-label', 'Préparation 2027 : ' + data.globalPct + ' %')
  $('note').textContent = data.countdown

  // ---------- WebGL ----------
  const cam = { x: 0, y: CAMY, z: reduced ? -nowIdx * SEG + CAMZ : 52 }
  const ptr = { x: 0, y: 0 }, tilt = { x: 0, y: 0, on: false }
  let camIdx = nowIdx, overview = false, since = 9
  const canvas = $<HTMLCanvasElement>('gl')
  let gl: WebGLRenderingContext | null = null
  try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }) } catch { gl = null }
  let U: Uniforms | null = null, count = 0
  let prog: WebGLProgram | null = null, buf: WebGLBuffer | null = null

  if (gl) {
    const g = gl
    const sh = (t: number, s: string) => { const o = g.createShader(t)!; g.shaderSource(o, s); g.compileShader(o); return o }
    const p = g.createProgram()!
    prog = p
    g.attachShader(p, sh(g.VERTEX_SHADER, VS))
    g.attachShader(p, sh(g.FRAGMENT_SHADER, FS))
    g.linkProgram(p)
    if (g.getProgramParameter(p, g.LINK_STATUS)) {
      g.useProgram(p)
      const pts = buildPoints({ ...data, current: nowIdx })
      count = pts.length / 8
      buf = g.createBuffer()
      g.bindBuffer(g.ARRAY_BUFFER, buf)
      g.bufferData(g.ARRAY_BUFFER, pts, g.STATIC_DRAW)
      const attr = (n: string, sz: number, off: number) => { const l = g.getAttribLocation(p, n); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, sz, g.FLOAT, false, 32, off) }
      attr('aPos', 3, 0); attr('aCol', 3, 12); attr('aMeta', 2, 24)
      const u = (n: string) => g.getUniformLocation(p, n)
      U = { cam: u('uCam'), accent: u('uAccent'), time: u('uTime'), aspect: u('uAspect'), warp: u('uWarp'), dpr: u('uDpr'), selZ: u('uSelZ'), since: u('uSince'), far: u('uFar') }
      g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE)
      g.clearColor(0, 0, 0, 1)
      g.uniform3fv(U.accent, hex(ACCENT))
    }
  }
  if (!U) root.classList.add('no-gl')

  let lastT = performance.now(), far = 80
  const t0 = lastT
  const frame = (now: number) => {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    if (!U || !gl) return
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr))
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    gl.viewport(0, 0, w, h)
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; since += dt
    const t = (now - t0) / 1000
    const tz = overview ? 34 : -camIdx * SEG + CAMZ, ty = overview ? 0 : CAMY
    const pz = cam.z, k = reduced ? 1 : 1 - Math.exp(-dt * 2.1), kx = 1 - Math.exp(-dt * 2.5)
    cam.z += (tz - cam.z) * k
    const px = tilt.on ? tilt.x : ptr.x, py = tilt.on ? tilt.y : ptr.y
    const drift = reduced ? 0 : Math.sin(t * 0.35) * 0.25
    cam.x += (px * 0.9 + drift - cam.x) * kx
    cam.y += (ty + py * 0.6 + (reduced ? 0 : Math.cos(t * 0.27) * 0.15) - cam.y) * kx
    far += ((overview ? 140 : 80) - far) * kx
    const warp = Math.min((dt > 0 ? Math.abs(cam.z - pz) / dt : 0) / 22, 1.8)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform3f(U.cam, cam.x, cam.y, cam.z)
    gl.uniform1f(U.time, reduced ? 0 : t)
    gl.uniform1f(U.aspect, w / h)
    gl.uniform1f(U.warp, warp)
    gl.uniform1f(U.dpr, dpr)
    gl.uniform1f(U.selZ, overview ? 9999 : -camIdx * SEG)
    gl.uniform1f(U.since, since)
    gl.uniform1f(U.far, far)
    gl.drawArrays(gl.POINTS, 0, count)
  }
  raf = requestAnimationFrame(frame)

  // ---------- Interface ----------
  const content = $('content'), num = $('num'), ticks = $('ticks'), grid = $('grid')
  const stateLabel = { A_FAIRE: 'À faire', EN_COURS: 'En cours', VALIDE: 'Atteint' } as const
  const goalMark = { A_FAIRE: '', EN_COURS: '<span class="half"></span>', VALIDE: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>' } as const
  const renderStation = (i: number) => {
    const st: VoyageStation | undefined = data.stations[i]
    if (!st) { content.innerHTML = '<p class="empty">Aucune phase pour l’instant.</p>'; return }
    const tag = i === nowIdx ? 'En cours' : st.pct >= 100 ? 'Accomplie' : i < nowIdx ? 'À rattraper' : 'À venir'
    const tone = i === nowIdx ? 'now' : st.pct >= 100 ? 'done' : i < nowIdx ? 'late' : 'next'
    const pct = clampPct(st.pct)
    num.textContent = String(st.number)
    const goals = st.goals.length
      ? '<section class="grp"><h3>Objectifs</h3><ul>' + st.goals.map((g) =>
          '<li class="goal st-' + g.state.toLowerCase() + '"><span class="mark" aria-hidden="true">' + goalMark[g.state] + '</span>' +
          '<span class="gt"><span class="title">' + esc(g.title) + '</span><span class="state">' + stateLabel[g.state] + '</span></span>' +
          (g.due ? '<span class="d">' + esc(g.due) + '</span>' : '') + '</li>').join('') + '</ul></section>'
      : ''
    const skills = st.skills.length
      ? '<section class="grp"><h3>Compétences</h3><ul>' + st.skills.map((s) => {
          const c = esc(s.color), p = clampPct(s.pct)
          return '<li class="srow"><i style="background:' + c + '"></i><span class="sn">' + esc(s.title) + '</span><span class="sp">' + p + ' %</span><div class="track"><div style="width:' + p + '%;background:' + c + '"></div></div></li>'
        }).join('') + '</ul></section>'
      : ''
    content.innerHTML =
      '<div class="mhead"><h2>Phase ' + st.number + '</h2><span class="tag ' + tone + '">' + tag + '</span></div>' +
      '<p class="obj">' + esc(st.objective) + '</p>' +
      '<div class="prog"><div class="prog-top"><span>' + esc(st.dates) + '</span><b>' + pct + ' %</b></div><div class="track"><div style="width:' + pct + '%"></div></div></div>' +
      goals + skills
    content.scrollTop = 0
    $<HTMLButtonElement>('prev').disabled = i === 0
    $<HTMLButtonElement>('next').disabled = i === last
    ;[...ticks.children].forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'))
    ;[...grid.children].forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'))
  }
  ticks.innerHTML = data.stations.map((s, i) => '<button type="button" class="' + (i < nowIdx ? 'past' : '') + '" aria-label="Phase ' + s.number + '"><span></span></button>').join('')
  grid.innerHTML = data.stations.map((s, i) => {
    const p = clampPct(s.pct)
    const tone = i === nowIdx ? ' now' : p >= 100 ? ' done' : ''
    return '<button type="button" class="press' + tone + '"><span class="pc-top"><b>Phase ' + s.number + '</b><span class="pc-pct">' + p + ' %</span></span><small>' + esc(s.objective) + '</small><div class="track"><div style="width:' + p + '%"></div></div></button>'
  }).join('')

  const setWeekOpen = (v: boolean) => {
    $('week').classList.toggle('open', v)
    $('weekBtn').setAttribute('aria-expanded', String(v))
    if (v && overview) setOverview(false)
  }
  function setOverview(v: boolean) {
    overview = v
    $('allBtn').setAttribute('aria-expanded', String(v))
    $('all').classList.toggle('open', v)
    content.classList.toggle('hide', v); num.classList.toggle('hide', v)
    if (v) setWeekOpen(false)
  }
  const goTo = (target: number) => {
    const n = Math.max(0, Math.min(last, target))
    if (overview) setOverview(false)
    if (n === camIdx) return
    camIdx = n; since = 0
    timers.splice(0).forEach(clearTimeout)
    content.className = 'fx out'; num.className = 'fx out'
    ;[...ticks.children].forEach((b, j) => b.setAttribute('aria-current', j === n ? 'true' : 'false'))
    timers.push(window.setTimeout(() => {
      renderStation(n)
      content.className = 'fx pre'; num.className = 'fx pre'
      requestAnimationFrame(() => requestAnimationFrame(() => { content.className = 'fx'; num.className = 'fx' }))
    }, reduced ? 0 : 380))
  }

  // Cette semaine : les objectifs de la semaine, enregistrés dans l'app
  let week: VoyageWeekItem[] = []
  const renderWeek = () => {
    const acts = $('acts')
    acts.innerHTML = week.length
      ? week.map((a) =>
          '<button type="button" class="act" aria-pressed="' + a.done + '" data-id="' + esc(a.id) + '"><span class="box press"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg></span><span class="t">' + esc(a.label) + '</span></button>').join('')
      : '<p class="none">Aucun objectif cette semaine.</p>'
    $('weekCount').textContent = week.filter((a) => a.done).length + '/' + week.length + ' faits'
  }
  on($('acts'), 'click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.act'); if (!b) return
    const item = week.find((a) => a.id === b.dataset.id); if (!item) return
    item.done = !item.done
    b.setAttribute('aria-pressed', String(item.done))
    $('weekCount').textContent = week.filter((a) => a.done).length + '/' + week.length + ' faits'
    onToggleWeek(item.id, item.done)
  })

  on($('prev'), 'click', () => goTo(camIdx - 1))
  on($('next'), 'click', () => goTo(camIdx + 1))
  on(ticks, 'click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) goTo([...ticks.children].indexOf(b)) })
  on(grid, 'click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) { setOverview(false); goTo([...grid.children].indexOf(b)) } })
  on($('allBtn'), 'click', () => setOverview(!overview))
  on($('weekBtn'), 'click', () => setWeekOpen(!$('week').classList.contains('open')))
  root.querySelectorAll<HTMLElement>('[data-close]').forEach((b) => on(b, 'click', () => { setWeekOpen(false); setOverview(false) }))
  on(window, 'keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goTo(camIdx + 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') goTo(camIdx - 1)
    else if (e.key === 'Escape') { setWeekOpen(false); setOverview(false) }
  })

  // Glisser pour voyager, et effet de profondeur
  const stage = $('stage')
  let down: { x: number; y: number } | null = null
  on(stage, 'pointerdown', (e) => { down = (e.target as HTMLElement).closest('.sheet, a, button') ? null : { x: e.clientX, y: e.clientY } })
  on(stage, 'pointercancel', () => { down = null })
  on(stage, 'pointerup', (e) => {
    if (!down) return
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null
    if (Math.abs(dx) > Math.abs(dy)) { if (dx < -45) goTo(camIdx + 1); else if (dx > 45) goTo(camIdx - 1) }
    else { if (dy < -55) goTo(camIdx + 1); else if (dy > 55) goTo(camIdx - 1) }
  })
  on(stage, 'pointermove', (e) => { ptr.x = (e.clientX / innerWidth - 0.5) * 2; ptr.y = -(e.clientY / innerHeight - 0.5) * 2 })

  // Mouvement du téléphone (iPhone : demande l'accord une fois)
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return
    tilt.on = true
    tilt.x = Math.max(-1, Math.min(1, e.gamma / 25))
    tilt.y = Math.max(-1, Math.min(1, -(e.beta - 45) / 25))
  }
  const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
  const motionBtn = $<HTMLButtonElement>('motionBtn')
  if (DOE && typeof DOE.requestPermission === 'function') {
    motionBtn.hidden = false
    on(motionBtn, 'click', () => {
      DOE.requestPermission!().then((r) => { if (r === 'granted') on(window, 'deviceorientation', onTilt); motionBtn.hidden = true }).catch(() => { motionBtn.hidden = true })
    })
  } else if (DOE) on(window, 'deviceorientation', onTilt)

  // Démarrage
  renderStation(nowIdx)
  renderWeek()
  const circ = 2 * Math.PI * 24, start = performance.now()
  const ringTxt = $('ringTxt'), ringArc = root.querySelector('#v-ringArc')!
  const countUp = (now: number) => {
    if (!alive) return
    const p = reduced ? 1 : Math.min(1, (now - start - 1800) / 1400)
    const v = p <= 0 ? 0 : Math.round(data.globalPct * (1 - Math.pow(1 - p, 3)))
    ringTxt.textContent = v + '%'
    ringArc.setAttribute('stroke-dasharray', ((circ * v) / 100).toFixed(1) + ' ' + circ.toFixed(1))
    if (p < 1) requestAnimationFrame(countUp)
  }
  requestAnimationFrame(countUp)
  timers.push(window.setTimeout(() => $('ui').classList.remove('wait'), reduced ? 0 : 2000))

  return {
    setWeek(items) { week = items.map((a) => ({ ...a })); renderWeek() },
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
      cleanups.forEach((f) => f())
      // Le contexte reste au canvas (React peut remonter la scène dessus) : on libère seulement nos ressources.
      if (gl) { gl.deleteBuffer(buf); gl.deleteProgram(prog) }
    },
  }
}
