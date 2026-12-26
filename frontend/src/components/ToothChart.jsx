// Tooth chart: realistic tooth crowns (labial / buccal view), FDI numbering.
// Each crown is drawn in millimetres from standard tooth dimensions, so every
// tooth type (incisor, canine, premolar, molar) has its own shape and size.
import { useId } from 'react'

export const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28]
export const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]

// [crown width, cervical width, crown height, root length] in mm
const DIM = {
  upper: { 1: [8.5, 7.0, 10.5, 13], 2: [6.5, 5.0, 9.0, 13], 3: [7.5, 5.5, 10.0, 17], 4: [7.0, 5.0, 8.5, 14], 5: [6.5, 5.0, 8.5, 14], 6: [10.0, 8.0, 7.5, 12.5], 7: [9.0, 7.0, 7.0, 12], 8: [8.5, 6.5, 6.5, 11] },
  lower: { 1: [5.0, 3.5, 9.0, 12.5], 2: [5.5, 4.0, 9.5, 14], 3: [7.0, 5.5, 11.0, 16], 4: [7.0, 5.0, 8.5, 14], 5: [7.0, 5.0, 8.0, 14.5], 6: [11.0, 9.0, 7.5, 14], 7: [10.5, 8.0, 7.0, 13], 8: [10.0, 7.5, 7.0, 11] },
}
const info = (n) => {
  const q = Math.floor(n / 10), p = n % 10, upper = q <= 2
  const [cw, cew, ch, rl] = DIM[upper ? 'upper' : 'lower'][p]
  const type = p <= 2 ? 'incisor' : p === 3 ? 'canine' : p <= 5 ? 'premolar' : 'molar'
  const roots = type === 'molar' ? (upper ? 3 : 2) : (upper && p === 4 ? 2 : 1)
  const names = { 1: 'central incisor', 2: 'lateral incisor', 3: 'canine', 4: 'first premolar', 5: 'second premolar', 6: 'first molar', 7: 'second molar', 8: 'third molar' }
  return { upper, p, cw, cew, ch, rl, type, roots, name: `${upper ? 'Upper' : 'Lower'} ${names[p]}`, mirror: q === 2 || q === 3 }
}

const f = (v) => +v.toFixed(2)
// ---------- crown outlines (mesial side = +x, CEJ at y=0, crown towards +y) ----------
function crownPath({ type, cw, cew, ch, upper, p }) {
  const x0 = (cw - cew) / 2, x1 = (cw + cew) / 2
  const cej = `Q${f(cw / 2)},${f(-ch * 0.13)} ${f(x0)},0 Z`
  if (type === 'incisor') {
    const r = upper && p === 1 ? 0.5 : upper ? 1.2 : 0.4      // distal corner roundness
    return `M${f(x0)},0 C${f(x0 - 0.5)},${f(ch * .28)} 0,${f(ch * .48)} 0.05,${f(ch * .66)} ` +
      `C0.1,${f(ch * .86)} ${f(r * .5)},${f(ch * .99)} ${f(r + .6)},${f(ch)} ` +
      `C${f(cw * .4)},${f(ch * 1.012)} ${f(cw * .66)},${f(ch * 1.008)} ${f(cw - .55)},${f(ch * .99)} ` +
      `C${f(cw - .15)},${f(ch * .975)} ${f(cw)},${f(ch * .9)} ${f(cw)},${f(ch * .74)} ` +
      `C${f(cw)},${f(ch * .48)} ${f(x1 + .5)},${f(ch * .26)} ${f(x1)},0 ${cej}`
  }
  if (type === 'canine' || type === 'premolar') {
    const tip = cw * (type === 'canine' ? 0.55 : 0.52), sharp = type === 'canine' ? 0.06 : 0.16
    return `M${f(x0)},0 C${f(x0 - .55)},${f(ch * .3)} 0,${f(ch * .5)} 0.1,${f(ch * .64)} ` +
      `C0.45,${f(ch * .8)} ${f(tip - cw * .28)},${f(ch * .9)} ${f(tip - cw * sharp)},${f(ch * .985)} ` +
      `Q${f(tip)},${f(ch * 1.03)} ${f(tip + cw * sharp)},${f(ch * .985)} ` +
      `C${f(tip + cw * .22)},${f(ch * .9)} ${f(cw - .3)},${f(ch * .78)} ${f(cw)},${f(ch * .6)} ` +
      `C${f(cw + .1)},${f(ch * .38)} ${f(x1 + .5)},${f(ch * .2)} ${f(x1)},0 ${cej}`
  }
  // molars: upper = 2 buccal cusps (MB > DB), lower = 3 buccal cusps (MB > DB > D)
  if (upper) {
    return `M${f(x0)},0 C${f(x0 - .7)},${f(ch * .2)} -0.25,${f(ch * .4)} 0,${f(ch * .58)} ` +
      `C0.2,${f(ch * .86)} ${f(cw * .14)},${f(ch * 1.0)} ${f(cw * .28)},${f(ch * .995)} ` +
      `C${f(cw * .4)},${f(ch * .99)} ${f(cw * .47)},${f(ch * .92)} ${f(cw * .52)},${f(ch * .86)} ` +
      `C${f(cw * .57)},${f(ch * .93)} ${f(cw * .64)},${f(ch * 1.03)} ${f(cw * .77)},${f(ch * 1.01)} ` +
      `C${f(cw * .9)},${f(ch * .99)} ${f(cw + .25)},${f(ch * .84)} ${f(cw)},${f(ch * .56)} ` +
      `C${f(cw + .25)},${f(ch * .38)} ${f(x1 + .7)},${f(ch * .2)} ${f(x1)},0 ${cej}`
  }
  return `M${f(x0)},0 C${f(x0 - .7)},${f(ch * .2)} -0.25,${f(ch * .42)} 0,${f(ch * .6)} ` +
    `C0.1,${f(ch * .86)} ${f(cw * .06)},${f(ch * .97)} ${f(cw * .15)},${f(ch * .96)} ` +
    `C${f(cw * .23)},${f(ch * .95)} ${f(cw * .27)},${f(ch * .9)} ${f(cw * .3)},${f(ch * .86)} ` +
    `C${f(cw * .34)},${f(ch * .95)} ${f(cw * .4)},${f(ch * 1.0)} ${f(cw * .46)},${f(ch * .995)} ` +
    `C${f(cw * .53)},${f(ch * .99)} ${f(cw * .58)},${f(ch * .93)} ${f(cw * .62)},${f(ch * .87)} ` +
    `C${f(cw * .66)},${f(ch * .95)} ${f(cw * .72)},${f(ch * 1.02)} ${f(cw * .8)},${f(ch * 1.01)} ` +
    `C${f(cw * .92)},${f(ch * .99)} ${f(cw + .25)},${f(ch * .85)} ${f(cw)},${f(ch * .58)} ` +
    `C${f(cw + .25)},${f(ch * .38)} ${f(x1 + .7)},${f(ch * .2)} ${f(x1)},0 ${cej}`
}

// fine surface lines (lobes, buccal grooves)
function crownDetails({ type, cw, ch, upper }) {
  if (type === 'incisor') return [`M${f(cw * .36)},${f(ch * .45)} C${f(cw * .35)},${f(ch * .7)} ${f(cw * .35)},${f(ch * .85)} ${f(cw * .36)},${f(ch * .95)}`, `M${f(cw * .66)},${f(ch * .45)} C${f(cw * .67)},${f(ch * .7)} ${f(cw * .67)},${f(ch * .85)} ${f(cw * .66)},${f(ch * .95)}`]
  if (type === 'canine' || type === 'premolar') return [`M${f(cw * .5)},${f(ch * .2)} C${f(cw * .52)},${f(ch * .5)} ${f(cw * .53)},${f(ch * .75)} ${f(cw * .54)},${f(ch * .95)}`]
  if (upper) return [`M${f(cw * .52)},${f(ch * .86)} C${f(cw * .51)},${f(ch * .7)} ${f(cw * .5)},${f(ch * .55)} ${f(cw * .5)},${f(ch * .4)}`]
  return [`M${f(cw * .62)},${f(ch * .87)} C${f(cw * .61)},${f(ch * .72)} ${f(cw * .6)},${f(ch * .6)} ${f(cw * .6)},${f(ch * .45)}`, `M${f(cw * .3)},${f(ch * .86)} C${f(cw * .31)},${f(ch * .74)} ${f(cw * .32)},${f(ch * .64)} ${f(cw * .33)},${f(ch * .55)}`]
}

function Tooth({ n, x, cejY, cond, selected, onSelect, ids, whitened }) {
  const t = info(n)
  const extracted = cond === 'extracted'
  // place: CEJ at cejY; upper crowns point down (+y), lower crowns point up (flip y)
  const sx = t.mirror ? -1 : 1, sy = t.upper ? 1 : -1
  const tf = `translate(${f(x + (t.mirror ? t.cw : 0))},${f(cejY)}) scale(${sx},${sy})`
  const crown = crownPath(t)
  const cx = t.cw / 2
  const hitY = t.upper ? cejY - 1.6 : cejY - t.ch - 0.4
  const hitH = t.ch + 2
  return (
    <g className={`tc-tooth${selected ? ' sel' : ''}`} onClick={() => onSelect(n)} role="button" tabIndex={0}
      aria-label={`Tooth ${n}, ${t.name}${cond && cond !== 'checked' ? ', ' + cond : ''}`}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(n) } }}>
      <title>{`${n} · ${t.name}${cond && cond !== 'checked' ? ' · ' + cond : ''}`}</title>
      <rect x={x - 0.2} y={hitY} width={t.cw + 0.4} height={hitH} fill="transparent" />
      {selected && <>
        <rect className="tc-glow" x={x - 0.5} y={hitY - 0.3} width={t.cw + 1} height={hitH + 0.6} rx={t.cw / 2.4} />
        <rect className="tc-ring" x={x - 0.5} y={hitY - 0.3} width={t.cw + 1} height={hitH + 0.6} rx={t.cw / 2.4} vectorEffect="non-scaling-stroke" />
      </>}
      <g transform={tf} opacity={extracted ? 0.16 : 1}>
        <path className="tc-crown" d={crown} fill={`url(#${whitened && !extracted ? ids.white : ['crown', 'veneer', 'bridge'].includes(cond) ? ids.porc : ids.enamel})`} stroke={selected ? 'var(--accent)' : '#A3957A'}
          strokeWidth={selected ? 2.6 : 0.9} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <path d={crown} fill={`url(#${ids.shade})`} />
        {cond === 'decay' && <path d={crown} fill="#DC3545" opacity="0.13" />}
        {cond === 'veneer' && <path d={crown} fill="none" stroke="#7DB4FF" strokeWidth="1.6" strokeDasharray="0" vectorEffect="non-scaling-stroke" transform={`translate(${f(t.cw * .09)},${f(t.ch * .06)}) scale(.82)`} />}
        {cond === 'bridge' && <>
          <rect x={-0.7} y={f(t.ch * .4)} width={0.95} height={f(t.ch * .16)} rx=".2" fill={`url(#${ids.metal})`} stroke="#6B7280" strokeWidth=".4" vectorEffect="non-scaling-stroke" />
          <rect x={f(t.cw - 0.25)} y={f(t.ch * .4)} width={0.95} height={f(t.ch * .16)} rx=".2" fill={`url(#${ids.metal})`} stroke="#6B7280" strokeWidth=".4" vectorEffect="non-scaling-stroke" />
        </>}
        {cond === 'crown' && <path d={`M${f((t.cw - t.cew) / 2)},0.15 Q${f(cx)},${f(-t.ch * .1)} ${f((t.cw + t.cew) / 2)},0.15`} fill="none" stroke="#C9A227" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />}
        {cond === 'implant' && <>
          <path d={crown} fill="#C7D2E3" opacity=".35" />
          <rect x={f(cx - t.cew * .3)} y={f(-t.ch * .02)} width={f(t.cew * .6)} height={f(t.ch * .3)} rx="0.5" fill={`url(#${ids.metal})`} stroke="#4B5563" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
          {[0.07, 0.14, 0.21].map((k) => <line key={k} x1={f(cx - t.cew * .3)} x2={f(cx + t.cew * .3)} y1={f(t.ch * k)} y2={f(t.ch * k + .25)} stroke="#374151" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />)}
        </>}
        {crownDetails(t).map((d, i) => <path key={i} d={d} fill="none" stroke="#C9BB9C" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />)}
        <ellipse cx={f(cx - t.cw * .14)} cy={f(t.ch * .38)} rx={f(t.cw * .08)} ry={f(t.ch * .2)} fill="#fff" opacity="0.8" />
        {cond === 'rootcanal' && <path d={`M${f(cx)},${f(t.ch * .52)} L${f(cx)},${f(t.ch * .02)}`} stroke="#E0457B" strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".9" />}
        {(cond === 'filled' || cond === 'rootcanal') && (
          <path d={`M${f(cx - t.cw * .24)},${f(t.ch * .5)} C${f(cx - t.cw * .24)},${f(t.ch * .36)} ${f(cx + t.cw * .24)},${f(t.ch * .36)} ${f(cx + t.cw * .24)},${f(t.ch * .5)} C${f(cx + t.cw * .26)},${f(t.ch * .68)} ${f(cx + t.cw * .1)},${f(t.ch * .76)} ${f(cx)},${f(t.ch * .76)} C${f(cx - t.cw * .1)},${f(t.ch * .76)} ${f(cx - t.cw * .26)},${f(t.ch * .68)} ${f(cx - t.cw * .24)},${f(t.ch * .5)} Z`}
            fill={`url(#${ids.fill})`} stroke="#0A3D91" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
        )}
        {cond === 'decay' && <>
          <path d={`M${f(cx - t.cw * .16)},${f(t.ch * .5)} C${f(cx - t.cw * .2)},${f(t.ch * .38)} ${f(cx + t.cw * .06)},${f(t.ch * .34)} ${f(cx + t.cw * .12)},${f(t.ch * .46)} C${f(cx + t.cw * .18)},${f(t.ch * .58)} ${f(cx + t.cw * .04)},${f(t.ch * .66)} ${f(cx - t.cw * .06)},${f(t.ch * .64)} C${f(cx - t.cw * .14)},${f(t.ch * .62)} ${f(cx - t.cw * .14)},${f(t.ch * .56)} ${f(cx - t.cw * .16)},${f(t.ch * .5)} Z`}
            fill={`url(#${ids.cavity})`} />
          <circle cx={f(cx + t.cw * .22)} cy={f(t.ch * .74)} r={f(t.cw * .05)} fill="#7A1F27" opacity="0.85" />
        </>}
        {whitened && !extracted && <path d={`M${f(cx + t.cw * .18)},${f(t.ch * .26)} l${f(t.cw * .07)},${f(t.ch * .11)} l${f(t.cw * .12)},${f(t.ch * .03)} l${f(-t.cw * .12)},${f(t.ch * .03)} l${f(-t.cw * .07)},${f(t.ch * .11)} l${f(-t.cw * .07)},${f(-t.ch * .11)} l${f(-t.cw * .12)},${f(-t.ch * .03)} l${f(t.cw * .12)},${f(-t.ch * .03)}Z`} fill="#fff" stroke="#7FB3FF" strokeWidth="0.9" vectorEffect="non-scaling-stroke" className="tc-sparkle" />}
      </g>
      {extracted && (
        <g stroke="#6C757D" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke">
          <line x1={x + 0.6} y1={hitY + 1.5} x2={x + t.cw - 0.6} y2={hitY + hitH - 1.5} vectorEffect="non-scaling-stroke" />
          <line x1={x + t.cw - 0.6} y1={hitY + 1.5} x2={x + 0.6} y2={hitY + hitH - 1.5} vectorEffect="non-scaling-stroke" />
        </g>
      )}
    </g>
  )
}

export default function ToothChart({ conditions = {}, selected, onSelect, braces = null, whitened = false }) {
  const uid = useId().replace(/:/g, '')
  const ids = { enamel: `tcE${uid}`, shade: `tcS${uid}`, fill: `tcF${uid}`, cavity: `tcC${uid}`, white: `tcW${uid}`, porc: `tcP${uid}`, metal: `tcM${uid}` }
  const GAP = 0.45, MID = 1.6, LABEL = 4.2
  const rowW = (arr) => arr.reduce((s, n) => s + info(n).cw, 0) + GAP * (arr.length - 1) + MID
  const WMAX = Math.max(rowW(UPPER), rowW(LOWER))
  const maxUC = Math.max(...UPPER.map((n) => info(n).ch))
  const maxLC = Math.max(...LOWER.map((n) => info(n).ch))
  const upperCEJ = LABEL + 1.8
  const lowerCEJ = upperCEJ + maxUC + 3 + maxLC
  const H = lowerCEJ + 1.8 + LABEL

  const wire = { upper: [], lower: [] }
  const row = (arr) => {
    let x = (WMAX - rowW(arr)) / 2
    return arr.map((n, i) => {
      if (i === 8) x += MID
      const t = info(n), cx = x + t.cw / 2
      const el = (
        <g key={n}>
          <text x={f(cx)} y={t.upper ? 3.1 : H - 0.9} textAnchor="middle" fontSize="2.6" fontFamily="inherit"
            fontWeight={selected === n ? 700 : 400} fill={selected === n ? 'var(--accent)' : 'currentColor'}
            opacity={selected === n ? 1 : 0.55}>{n}</text>
          <Tooth n={n} x={x} cejY={t.upper ? upperCEJ : lowerCEJ} cond={conditions[n]} selected={selected === n} onSelect={onSelect} ids={ids} whitened={whitened} />
        </g>
      )
      if (conditions[n] !== 'extracted') wire[t.upper ? 'upper' : 'lower'].push({ x: cx, y: t.upper ? upperCEJ + t.ch * .5 : lowerCEJ - t.ch * .5, w: Math.min(t.cw * .42, 3) })
      x += t.cw + GAP
      return el
    })
  }

  return (
    <svg viewBox={`-0.8 0 ${f(WMAX + 1.6)} ${f(H)}`} className="tooth-chart" role="group" aria-label="Tooth chart, FDI numbering">
      <defs>
        <linearGradient id={ids.enamel} x1="0" x2="1">
          <stop offset="0" stopColor="#E3D6B8" /><stop offset=".2" stopColor="#F8F3E6" />
          <stop offset=".5" stopColor="#FFFEFA" /><stop offset=".8" stopColor="#F5EEDD" /><stop offset="1" stopColor="#D9CAA8" />
        </linearGradient>
        <linearGradient id={ids.shade} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E6D3A6" stopOpacity=".75" /><stop offset=".3" stopColor="#fff" stopOpacity="0" />
          <stop offset=".88" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#CFDCE6" stopOpacity=".5" />
        </linearGradient>
        <linearGradient id={ids.fill} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#8DB9FF" /><stop offset=".5" stopColor="#1F6FEB" /><stop offset="1" stopColor="#0B4FBF" />
        </linearGradient>
        <linearGradient id={ids.white} x1="0" x2="1">
          <stop offset="0" stopColor="#E4EAF2" /><stop offset=".22" stopColor="#FFFFFF" /><stop offset=".5" stopColor="#FFFFFF" /><stop offset=".8" stopColor="#F4F7FB" /><stop offset="1" stopColor="#D5DEEA" />
        </linearGradient>
        <linearGradient id={ids.porc} x1="0" x2="1">
          <stop offset="0" stopColor="#E9E4DA" /><stop offset=".3" stopColor="#FFFDF8" /><stop offset=".7" stopColor="#FAF6EE" /><stop offset="1" stopColor="#DCD3C2" />
        </linearGradient>
        <linearGradient id={ids.metal} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E5E7EB" /><stop offset=".5" stopColor="#9CA3AF" /><stop offset="1" stopColor="#6B7280" />
        </linearGradient>
        <radialGradient id={ids.cavity} cx=".45" cy=".4" r=".65">
          <stop offset="0" stopColor="#3A0D12" /><stop offset=".55" stopColor="#7A1F27" /><stop offset="1" stopColor="#B4434E" stopOpacity=".55" />
        </radialGradient>
      </defs>
      <line x1={f(WMAX / 2)} y1={LABEL} x2={f(WMAX / 2)} y2={f(H - LABEL)} stroke="currentColor" opacity=".12" strokeWidth=".2" strokeDasharray="1 1" />
      <line x1="0" y1={f(upperCEJ + maxUC + 1.5)} x2={f(WMAX)} y2={f(upperCEJ + maxUC + 1.5)} stroke="currentColor" opacity=".1" strokeWidth=".2" />
      {row(UPPER)}
      {row(LOWER)}
      {['upper', 'lower'].filter((k) => braces === k || braces === 'both').map((k) => (
        <g key={k} className="tc-braces" pointerEvents="none">
          <polyline points={wire[k].map((b) => `${f(b.x)},${f(b.y)}`).join(' ')} fill="none" stroke="#8B95A5" strokeWidth=".45" />
          {wire[k].map((b, i) => (
            <g key={i}>
              <rect x={f(b.x - b.w / 2)} y={f(b.y - b.w * .42)} width={f(b.w)} height={f(b.w * .84)} rx=".35" fill={`url(#${ids.metal})`} stroke="#6B7280" strokeWidth=".15" />
              <line x1={f(b.x - b.w / 2)} x2={f(b.x + b.w / 2)} y1={f(b.y)} y2={f(b.y)} stroke="#4B5563" strokeWidth=".25" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}

export function ToothLegend() {
  return (
    <div className="tc-legend small text-muted">
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FBF7EC" stroke="#A3957A" /></svg> Healthy</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FBE3E5" stroke="#A3957A" /><circle cx="7" cy="7" r="3" fill="#7A1F27" /></svg> Decay</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FBF7EC" stroke="#A3957A" /><ellipse cx="7" cy="7" rx="4" ry="3" fill="#1F6FEB" /></svg> Filled</span>
      <span><svg width="14" height="14"><path d="M2 2 L12 12 M12 2 L2 12" stroke="#6C757D" strokeWidth="2" /></svg> Extracted</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FBF7EC" stroke="#A3957A" /><ellipse cx="7" cy="6" rx="3" ry="2.4" fill="#1F6FEB" /><line x1="7" y1="8" x2="7" y2="13" stroke="#E0457B" strokeWidth="1.6" /></svg> Root canal</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FFFDF8" stroke="#A3957A" /><line x1="2" y1="2.5" x2="12" y2="2.5" stroke="#C9A227" strokeWidth="2" /></svg> Crown</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FBF7EC" stroke="#A3957A" /><rect x="4" y="1.5" width="6" height="3" fill="#9CA3AF" /></svg> Implant</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FFFDF8" stroke="#A3957A" /><rect x="3.5" y="3.5" width="7" height="7" rx="2" fill="none" stroke="#7DB4FF" strokeWidth="1.4" /></svg> Veneer</span>
      <span><svg width="14" height="14"><rect x="3" y="1" width="8" height="12" rx="3" fill="#FFFDF8" stroke="#A3957A" /><rect x="0" y="6" width="3" height="2" fill="#9CA3AF" /><rect x="11" y="6" width="3" height="2" fill="#9CA3AF" /></svg> Bridge</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FBF7EC" stroke="#A3957A" /><line x1="0" y1="7" x2="14" y2="7" stroke="#8B95A5" strokeWidth="1.2" /><rect x="4.5" y="5" width="5" height="4" rx="1" fill="#9CA3AF" /></svg> Braces</span>
      <span><svg width="14" height="14"><rect x="1" y="1" width="12" height="12" rx="3" fill="#FFFFFF" stroke="#A3957A" /><path d="M7 3l1.2 2.8L11 7 8.2 8.2 7 11 5.8 8.2 3 7l2.8-1.2Z" fill="#fff" stroke="#7FB3FF" strokeWidth="1" /></svg> Whitened</span>
      <span><svg width="14" height="14"><rect x="1.5" y="1.5" width="11" height="11" rx="3" fill="none" stroke="var(--accent)" strokeWidth="2.5" /></svg> Selected</span>
    </div>
  )
}
