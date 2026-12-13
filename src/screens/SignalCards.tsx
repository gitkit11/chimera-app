/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type ReactElement } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { api, type ApiSignal, type FunnelSignal } from '../api'
import { useFunnel } from '../store/funnel'
import { haptic } from '../haptic'
import { persistSet, persistGetLocal } from '../persist'
import footballIcon   from '../assets/icons/football.svg'
import basketballIcon from '../assets/icons/basketball.svg'
import tennisIcon     from '../assets/icons/tennis.svg'
import cs2Icon        from '../assets/icons/cs2.svg'
import hockeyIcon     from '../assets/icons/hockey.svg'
import lockIcon       from '../assets/icons/lock.svg'
import tapIcon        from '../assets/icons/tap.svg'
import lionIcon       from '../assets/agents/lion.svg'
import goatIcon       from '../assets/agents/goat.svg'
import snakeIcon      from '../assets/agents/snake.svg'
import OnboardHint, { ExpandHint } from '../components/OnboardHint'

const M = motion as any
const f    = "'Clash Display','Unbounded',sans-serif"
const mono = "'JetBrains Mono',monospace"

const SPORT_ICONS: Record<string, string> = {
  football: footballIcon, basketball: basketballIcon,
  tennis: tennisIcon, cs2: cs2Icon, hockey: hockeyIcon,
}

const RARITY = {
  rare:    { label: 'RARE',    color: '#60A5FA' },
  epic:    { label: 'EPIC',    color: '#C084FC' },
  legend:  { label: 'LEGEND',  color: '#F97316' },
  chimera: { label: 'CHIMERA', color: '#EAB308' },
} as const
type RarityKey = keyof typeof RARITY

const SIGNALS = [
  { sport: 'football',   tag: 'La Liga',      home: 'Real Madrid', homeLogo: null as string|null, away: 'Barcelona',  awayLogo: null as string|null,
    rec: 'П1', odds: '2.10', ev: '+18%', score: 91, rarity: 'chimera' as RarityKey, date: '14 мая', time: '21:00',
    probs: [{ label: 'П1', pct: 64, color: '#A78BFA' }, { label: 'X', pct: 19, color: '#64748B' }, { label: 'П2', pct: 17, color: '#475569' }],
    stats: [{ l: 'xG', v: '2.3 — 1.1', hi: true }, { l: 'ELO', v: '+112' }, { l: 'Форма', v: 'WWDWW vs LWWDL' }],
    lineMove: { open: '2.25', curr: '2.10', delta: '-0.15', dir: 'down' as const, note: 'Шарп-деньги на П1' },
    bg: 'https://images.unsplash.com/photo-1522778034537-20a2486be803?w=800&q=80' },

  { sport: 'tennis',     tag: 'WTA Finals',   home: 'Swiatek',     homeLogo: null, away: 'Sabalenka',  awayLogo: null,
    rec: 'П1', odds: '1.72', ev: '+12%', score: 84, rarity: 'epic' as RarityKey, date: '14 мая', time: '18:30',
    probs: [{ label: 'П1', pct: 61, color: '#C084FC' }, { label: 'П2', pct: 39, color: '#475569' }],
    stats: [{ l: 'ELO', v: '+89', hi: true }, { l: 'H2H', v: '7-3' }, { l: 'Форма', v: 'WWWLW vs WLWWL' }],
    lineMove: { open: '1.80', curr: '1.72', delta: '-0.08', dir: 'down' as const, note: 'Стабильный приток' },
    bg: 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=800&q=80' },

  { sport: 'cs2',        tag: 'IEM Katowice', home: 'Vitality',    homeLogo: null, away: 'FaZe',       awayLogo: null,
    rec: 'П2', odds: '1.85', ev: '+15%', score: 78, rarity: 'legend' as RarityKey, date: '14 мая', time: '17:00',
    probs: [{ label: 'П1', pct: 44, color: '#475569' }, { label: 'П2', pct: 56, color: '#F97316' }],
    stats: [{ l: 'ELO FaZe', v: '+67', hi: true }, { l: 'Рейтинг', v: '#4 vs #7' }, { l: 'Форма', v: 'LWWWL vs WWLWW' }],
    lineMove: { open: '1.78', curr: '1.85', delta: '+0.07', dir: 'up' as const, note: 'Публика на Vitality' },
    bg: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80' },

  { sport: 'basketball', tag: 'NBA',          home: 'LA Lakers',   homeLogo: null, away: 'Miami Heat', awayLogo: null,
    rec: 'П1 +5.5', odds: '1.91', ev: '+17%', score: 82, rarity: 'rare' as RarityKey, date: '15 мая', time: '04:30',
    probs: [{ label: 'П1', pct: 58, color: '#60A5FA' }, { label: 'П2', pct: 42, color: '#475569' }],
    stats: [{ l: 'Темп LAL', v: '+3.8', hi: true }, { l: 'ATS', v: '6-2 Lakers' }, { l: 'Форма', v: 'WWLWW vs LWLWL' }],
    lineMove: { open: '2.00', curr: '1.91', delta: '-0.09', dir: 'down' as const, note: 'Деньги на фаворита' },
    bg: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&q=80' },

  { sport: 'hockey',     tag: 'NHL Playoffs', home: 'Colorado',    homeLogo: null, away: 'Edmonton',   awayLogo: null,
    rec: 'ТМ 5.5', odds: '1.88', ev: '+15%', score: 79, rarity: 'epic' as RarityKey, date: '15 мая', time: '03:00',
    probs: [{ label: 'П1', pct: 52, color: '#C084FC' }, { label: 'П2', pct: 48, color: '#475569' }],
    stats: [{ l: 'Тотал ср.', v: '5.2 гола', hi: true }, { l: 'ELO', v: '+28' }, { l: 'Форма', v: 'WDWLW vs WWWLW' }],
    lineMove: { open: '1.92', curr: '1.88', delta: '-0.04', dir: 'down' as const, note: 'Небольшой интерес' },
    bg: 'https://images.unsplash.com/photo-1515703407324-5f753afd8be8?w=800&q=80' },
]

const AI_DATA = {
  agents: [
    { role: 'ST', name: 'Статистик', icon: lionIcon,  accent: '#F59E0B', text: 'xG 2.3 vs 1.1. ELO +112. Серия 8 побед дома.', verdict: false },
    { role: 'SC', name: 'Скаут',     icon: goatIcon,  accent: '#94A3B8', text: 'Барса без Педри. Мотивация Реала максимальная.', verdict: false },
    { role: 'AR', name: 'Арбитр',    icon: snakeIcon, accent: '#10B981', text: 'Рынок 54% / Chimera 72%. Дивергенция +18pp.', verdict: true },
  ],
  total:  { rec: 'ТБ 2.5', odds: '1.68', ev: '+9%', note: 'Обе забивали в 8 из 10 матчей' },
  shadow: 'Согласна по основному исходу. Тотал тоже интересен — высокий темп.',
}

// ── Кастомные аватарки ИИ-агентов ─────────────────────────────────────
// Премиальные градиентные бейджи с глифом роли (вместо картинок лев/коза/змея).
type AgentType = 'stat' | 'scout' | 'arb' | 'shadow'
const AGENT_GRAD: Record<AgentType, [string, string]> = {
  stat:   ['#FBBF24', '#B45309'],
  scout:  ['#38BDF8', '#0369A1'],
  arb:    ['#34D399', '#047857'],
  shadow: ['#A78BFA', '#6D28D9'],
}
function AgentAvatar({ type, size = 46 }: { type: AgentType; size?: number }) {
  const [a, b] = AGENT_GRAD[type]
  const gid = `ag-${type}`
  const glyph: Record<AgentType, ReactElement> = {
    // Столбчатый график — Статистик (данные)
    stat: <g stroke="#fff" strokeWidth="2.6" strokeLinecap="round">
      <line x1="10" y1="21" x2="10" y2="16" /><line x1="15" y1="21" x2="15" y2="10" /><line x1="20" y1="21" x2="20" y2="14" />
    </g>,
    // Радар/прицел — Скаут (разведка контекста)
    scout: <g fill="none" stroke="#fff" strokeWidth="2.2">
      <circle cx="14.5" cy="14.5" r="6.6" /><circle cx="14.5" cy="14.5" r="2.2" fill="#fff" stroke="none" />
      <line x1="19.5" y1="19.5" x2="23" y2="23" strokeLinecap="round" strokeWidth="2.6" />
    </g>,
    // Весы — Арбитр (вердикт/справедливость)
    arb: <g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="15" y1="7" x2="15" y2="22" /><line x1="8" y1="10.5" x2="22" y2="10.5" />
      <path d="M8 10.5 5 16.5h6z" fill="#ffffff33" /><path d="M22 10.5 19 16.5h6z" fill="#ffffff33" /><line x1="11" y1="22" x2="19" y2="22" />
    </g>,
    // Затмение/маска — Тень (независимая проверка)
    shadow: <g fill="none" stroke="#fff" strokeWidth="2.2">
      <circle cx="15" cy="15" r="7.6" /><path d="M15 7.4a7.6 7.6 0 000 15.2z" fill="#fff" stroke="none" opacity=".9" />
    </g>,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 30 30"
      style={{ borderRadius: size * 0.3, flexShrink: 0, boxShadow: `0 4px 14px ${a}55` }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
      </defs>
      <rect width="30" height="30" rx="9" fill={`url(#${gid})`} />
      <rect x=".5" y=".5" width="29" height="29" rx="8.5" fill="none" stroke="#ffffff33" />
      <path d="M0 0h30v13c-8 5-22 5-30 0z" fill="#ffffff22" />
      {glyph[type]}
    </svg>
  )
}

// ── Team logo ─────────────────────────────────────────────────────────
function TeamLogo({ name, url, size = 44 }: { name: string, url: string|null, size?: number }) {
  // onError → инициалы: без этого мёртвый/заблокированный URL лого давал
  // пустой квадрат («где-то лого есть, где-то нет»).
  const [failed, setFailed] = useState(false)
  const initials = (name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  const colors   = ['#A78BFA','#06B6D4','#F97316','#10B981','#EAB308','#F472B6']
  const bg       = colors[(name.charCodeAt(0) || 0) % colors.length]
  const showImg  = !!url && !failed
  return (
    <div style={{ width: size, height: size, borderRadius: size * .28, flexShrink: 0, overflow: 'hidden',
      background: showImg ? 'transparent' : `${bg}22`, border: `1.5px solid ${bg}44`,
      display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {showImg ? <img src={url!} alt={name} onError={()=>setFailed(true)}
                   style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
           : <span style={{ fontFamily: f, fontWeight: 900, fontSize: size * .38, color: bg }}>{initials}</span>}
    </div>
  )
}

// ── Form pills ────────────────────────────────────────────────────────
function FormPills({ val }: { val: string }) {
  const parts = val.split(' vs ')
  const pills = (str: string, key: string) => (
    <div key={key} style={{ display: 'flex', gap: 3 }}>
      {str.split('').map((ch, i) => {
        const col = ch === 'W' ? '#10B981' : ch === 'L' ? '#EF4444' : '#64748B'
        return <div key={i} style={{ width: 16, height: 16, borderRadius: 4, background: `${col}22`, border: `1px solid ${col}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: mono, fontSize: 7.5, fontWeight: 800, color: col }}>{ch}</div>
      })}
    </div>
  )
  if (parts.length === 2) return <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>{pills(parts[0],'h')}{pills(parts[1],'a')}</div>
  return pills(val, 'v')
}

// ── Probability bars ──────────────────────────────────────────────────
function ProbBars({ probs }: { probs: { label: string, pct: number, color: string }[] }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
      {probs.map((p, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ fontFamily: f, fontWeight: 900, fontSize: 13, color: p.color, lineHeight: 1, textShadow: `0 0 12px ${p.color}88` }}>{p.pct}%</div>
          <div style={{ width: 30, height: 52, borderRadius: 8, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.07)', display: 'flex', alignItems: 'flex-end', overflow: 'hidden', position: 'relative' }}>
            {[25,50,75].map(t => <div key={t} style={{ position: 'absolute', left: 0, right: 0, bottom: `${t}%`, height: 1, background: 'rgba(255,255,255,.06)' }} />)}
            <M.div initial={{ height: '0%' }} animate={{ height: `${p.pct}%` }}
              transition={{ duration: .7, delay: .2 + i * .1, ease: [.16,1,.3,1] }}
              style={{ width: '100%', borderRadius: 8, background: `linear-gradient(180deg,${p.color} 0%,${p.color}55 100%)`, boxShadow: `0 0 14px ${p.color}55`, position: 'relative' }}>
              <div style={{ position: 'absolute', top: 0, left: '15%', right: '15%', height: 2, borderRadius: 1, background: 'rgba(255,255,255,.35)' }} />
            </M.div>
          </div>
          <div style={{ fontFamily: mono, fontSize: 8.5, fontWeight: 800, color: 'rgba(255,255,255,.38)', letterSpacing: '.08em' }}>{p.label}</div>
        </div>
      ))}
    </div>
  )
}

// ── Line movement ─────────────────────────────────────────────────────
function LineMoveWidget({ lm }: { lm: { open: string, curr: string, delta: string, dir: 'up'|'down'|'flat', note: string } }) {
  // 14.09.2026: добавлено состояние 'flat'. Раньше при нулевой дельте
  // направление всё равно было 'down', и карточка заявляла «линия падает,
  // шарпы на нашей стороне» при кэфе 1.26 -> 1.26. У реальных сигналов
  // дельта всегда 0.00, то есть это видел каждый.
  const flat = lm.dir === 'flat'
  const good = lm.dir === 'down'
  const col  = flat ? '#8B93A7' : good ? '#10B981' : '#F97316'
  const label = flat ? 'Линия не двигалась с момента расчёта'
    : good ? 'Линия падает — шарпы на нашей стороне' : 'Линия растёт — публика против'
  return (
    <div style={{ borderRadius: 12, overflow: 'hidden', background: 'rgba(255,255,255,.04)', border: `1px solid ${col}33` }}>
      {/* Header strip */}
      <div style={{ padding: '8px 14px', background: `${col}15`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 5, height: 5, borderRadius: '50%', background: col }} />
          <span style={{ fontFamily: mono, fontSize: 8.5, fontWeight: 700, letterSpacing: '.15em', textTransform: 'uppercase' as const, color: col }}>Движение линии</span>
        </div>
        <span style={{ fontFamily: mono, fontSize: 8, color: 'rgba(255,255,255,.35)' }}>{lm.note}</span>
      </div>
      {/* Main row */}
      <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 0 }}>
        {/* Was */}
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: mono, fontSize: 8, color: 'rgba(255,255,255,.3)', marginBottom: 3, letterSpacing: '.1em' }}>БЫЛО</div>
          <div style={{ fontFamily: f, fontWeight: 700, fontSize: 18, color: 'rgba(255,255,255,.4)',
            textDecoration: flat ? 'none' : 'line-through' }}>{lm.open}</div>
        </div>
        {/* Arrow */}
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '0 8px' }}>
          <span style={{ fontSize: 20, color: col }}>{flat ? '=' : good ? '↘' : '↗'}</span>
          <span style={{ fontFamily: f, fontWeight: 900, fontSize: 13, color: col }}>{lm.delta}</span>
        </div>
        {/* Now */}
        <div style={{ flex: 1, textAlign: 'right' }}>
          <div style={{ fontFamily: mono, fontSize: 8, color: col, marginBottom: 3, letterSpacing: '.1em', fontWeight: 700 }}>СЕЙЧАС</div>
          <div style={{ fontFamily: f, fontWeight: 900, fontSize: 24, color: col, lineHeight: 1 }}>{lm.curr}</div>
        </div>
      </div>
      {/* Signal meaning */}
      <div style={{ padding: '6px 14px 10px', fontFamily: mono, fontSize: 9, color: col, opacity: .7 }}>{label}</div>
    </div>
  )
}

// ── 13.12: собственные иконки (вместо эмодзи) ───────────────────────────
function IcoWin({ s = 14 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="8" cy="8" r="7" fill="rgba(52,211,153,.16)" stroke="#34D399" strokeWidth="1.3" />
      <path d="M4.8 8.3l2.1 2.1 4.3-4.6" stroke="#34D399" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IcoLose({ s = 14 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="8" cy="8" r="7" fill="rgba(248,113,113,.14)" stroke="#F87171" strokeWidth="1.3" />
      <path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" stroke="#F87171" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
function IcoTap() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginRight: 8, verticalAlign: '-3px' }}>
      <circle cx="10" cy="7" r="4.2" stroke="#C4B5FD" strokeWidth="1.4" opacity=".55" />
      <path d="M10 7v8.2l-1.6-1.5a1.5 1.5 0 0 0-2.2 2l3.4 4.2c.8 1 2 1.6 3.3 1.6h2.6a3.5 3.5 0 0 0 3.5-3.5v-4.3a1.5 1.5 0 0 0-3 0v-1a1.5 1.5 0 0 0-3 0V12a1.5 1.5 0 0 0-3 0"
        stroke="#F5F3FF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function IcoSaved() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id="sv-g" x1="0" y1="0" x2="34" y2="34">
          <stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#34D399" />
        </linearGradient>
      </defs>
      <circle cx="17" cy="17" r="15.5" fill="rgba(124,58,237,.18)" stroke="url(#sv-g)" strokeWidth="1.6" />
      <path d="M10.5 17.5l4.2 4.2 8.8-9.2" stroke="#ECFDF5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
        style={{ strokeDasharray: 24, strokeDashoffset: 24, animation: 'sv-draw .5s .15s ease-out forwards' }} />
    </svg>
  )
}

// ── Main component ────────────────────────────────────────────────────
export default function SignalCards() {
  const go                 = useFunnel(s => s.go)
  const setFunnelSignalIdx = useFunnel(s => s.setFunnelSignalIdx)
  const [chosen,      setChosen]      = useState<number | null>(null)
  const [expanded,    setExpanded]    = useState(false)
  const [flipped,     setFlipped]     = useState(false)
  const [showExpHint, setShowExpHint] = useState(false)
  // Реальный бесплатный сигнал (банкер дня) — юзер должен открыть ставку,
  // которая реально зайдёт, а не декорацию
  const [realSig, setRealSig] = useState<FunnelSignal | null>(null)
  const [sigList, setSigList] = useState<ApiSignal[]>([])
  useEffect(() => {
    api.funnelSignal().then(s => { if (s && s.team1) setRealSig(s) }).catch(() => {})
    // Список сигналов дня: из него берём РЕАЛЬНЫЕ тексты агентов именно для
    // выбранного матча (по id), а не от банкера — иначе на теннис лез разбор
    // футбольного матча («цирк»).
    api.botSignals().then(list => { setSigList(list) }).catch(() => {})
    // 13.12: вместо отдельного экрана «прошлые матчи» — одна строка доверия
    api.funnelHistory().then(res => {
      const cs = res?.cards ?? []
      const n = cs.length, w = cs.filter(x => x.win).length
      if (n > 0 && w * 2 >= n) setProof(cs.map(x => ({ home: x.home, away: x.away, win: !!x.win, rec: x.rec, odds: x.odds })))
    }).catch(() => {})
  }, [])
  const [proof, setProof] = useState<{ home: string; away: string; win: boolean; rec: string; odds: number }[] | null>(null)
  const [saved, setSaved] = useState(false)
  const [nudge, setNudge] = useState(0)

  // Бесплатная ставка УЖЕ взята (одна навсегда): при возврате на экран сразу
  // помечаем ячейку выбранной — выбрать другую нельзя, сигнал не «теряется».
  // Индекс = ТА ЖЕ ячейка, которую юзер выбрал (persist); фолбэк — хэш пары.
  useEffect(() => {
    if (!realSig?.used || chosen !== null) return
    try { persistSet('chimera_free_used', '1') } catch { /* ignore */ }
    let idx: number | null = null
    try {
      const saved = persistGetLocal('chimera_free_cell')
      if (saved !== null && !isNaN(parseInt(saved))) idx = parseInt(saved) % SIGNALS.length
    } catch { /* ignore */ }
    if (idx === null) {
      const s = realSig.team1 + realSig.team2
      let h = 0
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
      idx = h % SIGNALS.length
    }
    setChosen(idx)
    setFunnelSignalIdx(idx)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realSig])

  const pick = (i: number) => {
    if (chosen !== null && chosen !== i) return
    // Реальный сигнал ещё грузится → не открываем МУЛЯЖ (мелькал на пару
    // секунд Real Madrid до подмены). Обычно грузится за долю секунды.
    if (!realSig) { haptic('light'); return }
    setChosen(i)
    setExpanded(true)
    setFlipped(false)
    setFunnelSignalIdx(i)
    // Запоминаем ВЫБРАННУЮ ячейку: при возврате открытой должна быть она же
    // (раньше восстанавливалась по хэшу — брал 4-ю, показывало 1-ю)
    try { persistSet('chimera_free_cell', String(i)) } catch { /* ignore */ }
    // Флаг «бесплатная использована» → меню Сигналы (CategoryScreen) сразу
    // рисует всё закрытым, без мелькания карточки до ответа сервера.
    try { persistSet('chimera_free_used', '1') } catch { /* ignore */ }
    // Сервер запоминает выбор по ТОЧНОМУ id кандидата (надёжно, без матча по
    // именам) → бот пришлёт пуш с исходом бесплатной ставки
    api.funnelPick(realSig.sport, realSig.team1, realSig.team2, realSig.id).catch(() => {})
    setSaved(true)
    setTimeout(() => setSaved(false), 4500)
    setTimeout(() => setShowExpHint(true), 1400)
  }
  const close = () => { setExpanded(false); setFlipped(false); setShowExpHint(false) }
  const flip  = () => { setShowExpHint(false); setFlipped(p => !p) }
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const base = chosen !== null ? SIGNALS[chosen] : null!
  // Открытая ячейка показывает РЕАЛЬНЫЙ сигнал (замер: пики prob>=75%
  // заходят в ~84% случаев) — визуальный каркас остаётся от макета
  // Реальные дата/время матча вместо макетных «14 мая»
  const _rdt = realSig ? new Date(realSig.matchTime) : null
  const _rdate = (_rdt && !isNaN(+_rdt)) ? _rdt.toLocaleDateString('ru', { day: 'numeric', month: 'short' }) : null
  const _rtime = (_rdt && !isNaN(+_rdt)) ? _rdt.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }) : null
  const c = (chosen !== null && realSig) ? {
    ...base,
    sport: realSig.sport,
    // Фон под РЕАЛЬНЫЙ спорт (берём из ячейки-макета того же спорта) —
    // иначе теннисный матч на фоне футбольного стадиона выдаёт подмену
    bg:    SIGNALS.find(s => s.sport === realSig.sport)?.bg ?? base.bg,
    tag:   realSig.league || base.tag,
    date:  _rdate ?? base.date,
    time:  _rtime ?? base.time,
    home:  realSig.team1,
    away:  realSig.team2,
    homeLogo: realSig.homeLogo ?? null,
    awayLogo: realSig.awayLogo ?? null,
    rec:   realSig.prediction,
    odds:  realSig.odds ? realSig.odds.toFixed(2) : base.odds,
    score: realSig.confidence || base.score,
    probs: [
      { label: realSig.prediction, pct: realSig.confidence || 60, color: '#A78BFA' },
      { label: 'Против', pct: 100 - (realSig.confidence || 60), color: '#475569' },
    ],
    // Никакого муляжа в деталях: реальные метрики вместо xG Реала
    stats: [
      { l: 'Уверенность', v: `${realSig.confidence || 60}%`, hi: true },
      { l: 'Кэф',         v: realSig.odds ? realSig.odds.toFixed(2) : '—' },
      { l: 'Лига',        v: realSig.league || '—' },
    ],
    lineMove: { open: realSig.odds ? realSig.odds.toFixed(2) : base.odds,
                curr: realSig.odds ? realSig.odds.toFixed(2) : base.odds,
                delta: '0.00', dir: 'flat' as const, note: 'Живая линия от бота' },
  } : base

  // ── Флип-сторона: РЕАЛЬНЫЙ разбор ВЫБРАННОГО матча (по id), не банкер ──
  // Раньше тексты брались от банкера/муляжа → на теннис лез разбор футбола.
  const _matched = realSig ? sigList.find(s => String(s.id) === String(realSig.id)) : null
  const _A = _matched?.agents || {}
  // ВАЖНО: c может быть null (экран выбора, карта ещё не открыта) — иначе
  // обращение к c.* роняет весь экран в ЧЁРНЫЙ. Работаем через безопасный _cc.
  const _cc: any = c || {}
  const _fav  = String(_cc.rec || 'ставку')
  const _conf = Math.max(50, Math.min(97, Math.round((_cc.probs?.[0]?.pct as number) || Number(_cc.score) || 72)))
  const _oddsNum = parseFloat(String(_cc.odds)) || 0
  const _mkt  = _oddsNum > 1 ? Math.min(96, Math.round(100 / _oddsNum)) : Math.max(45, _conf - 10)
  const _edge = Math.max(1, _conf - _mkt)
  const _genText = (k: AgentType): string => {
    switch (k) {
      case 'stat':   return `ELO, форма и статистика на стороне «${_fav}». Модель оценивает исход в ${_conf}%.`
      case 'scout':  return `${_cc.home || ''} — ${_cc.away || ''}: состав, мотивация и календарь учтены. Критичных рисков не вижу.`
      case 'arb':    return `Рынок закладывает ${_mkt}%, Chimera — ${_conf}%. Перевес +${_edge}pp → ставка «${_fav}».`
      case 'shadow': return `Независимая модель согласна по основному исходу «${_fav}».`
    }
  }
  const agents4: { type: AgentType; name: string; role: string; accent: string; text: string; verdict?: boolean }[] = [
    { type: 'stat',   name: 'Статистик', role: 'Данные',   accent: AGENT_GRAD.stat[0],   text: _A.statistician || _genText('stat') },
    { type: 'scout',  name: 'Скаут',     role: 'Контекст', accent: AGENT_GRAD.scout[0],  text: _A.scout || _genText('scout') },
    { type: 'arb',    name: 'Арбитр',    role: 'Вердикт',  accent: AGENT_GRAD.arb[0],    text: _A.arbiter || _genText('arb'), verdict: true },
    { type: 'shadow', name: 'Тень',      role: 'Проверка', accent: AGENT_GRAD.shadow[0], text: _A.llama || _genText('shadow') },
  ]
  // Совместимый объект для запасного отображения (тексты — уже реальные).
  const aiData = {
    agents: [
      { name: 'Статистик', role: 'ST', accent: '#F59E0B', icon: lionIcon,  text: agents4[0].text, verdict: false },
      { name: 'Скаут',     role: 'SC', accent: '#94A3B8', icon: goatIcon,  text: agents4[1].text, verdict: false },
      { name: 'Арбитр',    role: 'AR', accent: '#10B981', icon: snakeIcon, text: agents4[2].text, verdict: true },
    ],
    total: AI_DATA.total,
    shadow: agents4[3].text,
  }

  // ── DETAIL SCREEN ──────────────────────────────────────────────────────
  // 13.12: плашка «ставка записана» — показывается и на списке, и на открытой карточке
  const savedToast = saved ? (
        <M.div initial={{ opacity: 0, y: 16, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          style={{ position: 'fixed', bottom: 'max(100px, calc(env(safe-area-inset-bottom, 0px) + 90px))', left: 18, right: 18, zIndex: 10000,
            padding: '1.5px', borderRadius: 18,
            background: 'linear-gradient(120deg,rgba(167,139,250,.9),rgba(52,211,153,.75))',
            boxShadow: '0 18px 40px -14px rgba(0,0,0,.9), 0 0 28px -6px rgba(124,58,237,.55)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', borderRadius: 16.5,
            background: 'linear-gradient(135deg,rgba(18,8,40,.97),rgba(10,24,30,.97))', backdropFilter: 'blur(12px)' }}>
            <IcoSaved />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: f, fontWeight: 800, fontSize: 15, color: '#F5F3FF', letterSpacing: '.01em' }}>Ставка записана</div>
              <div style={{ fontFamily: mono, fontSize: 10.5, color: 'rgba(196,181,253,.75)', marginTop: 3, letterSpacing: '.02em' }}>Результат придёт в чат с ботом</div>
            </div>
          </div>
          <style>{`@keyframes sv-draw { to { stroke-dashoffset: 0 } }`}</style>
        </M.div>
  ) : null

  if (expanded && c) {
    return (
      <div style={{ height: '100%', position: 'relative', background: '#04020D', overflow: 'hidden' }}>
        {savedToast}
        {/* Background — always visible */}
        <img src={c.bg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', filter: `brightness(${flipped ? .3 : .6}) saturate(.65)`, transition: 'filter .4s ease' }} />
        {!flipped && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(4,2,13,.35) 0%,rgba(4,2,13,.02) 22%,rgba(4,2,13,.02) 44%,rgba(4,2,13,.65) 65%,rgba(4,2,13,.97) 86%)' }} />}
        {flipped && <div style={{ position: 'absolute', inset: 0, background: 'rgba(7,3,20,.88)' }} />}

<AnimatePresence mode="sync">
        {!flipped ? (
        <M.div key="front"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1  }}
          exit={{    opacity: 0  }}
          transition={{ duration: .12 }}
          style={{ position: 'absolute', inset: 0 }}>

        {/* FRONT content */}
        <div style={{ position: 'absolute', inset: 0 }}>

        {/* Top bar — рарність + исход (если ставка уже рассчитана) + кнопка */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 16px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: 'rgba(0,0,0,.5)', backdropFilter: 'blur(8px)' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: RARITY[c.rarity].color, boxShadow: `0 0 8px ${RARITY[c.rarity].color}` }} />
              <span style={{ fontFamily: mono, fontSize: 9.5, fontWeight: 800, letterSpacing: '.16em', color: RARITY[c.rarity].color }}>{RARITY[c.rarity].label}</span>
            </div>
            {realSig?.result && (
              <div style={{ padding: '4px 10px', borderRadius: 20,
                background: realSig.result === 'win' ? 'rgba(52,211,153,.2)' : 'rgba(248,113,113,.18)',
                border: `1px solid ${realSig.result === 'win' ? 'rgba(52,211,153,.5)' : 'rgba(248,113,113,.45)'}`,
                backdropFilter: 'blur(8px)' }}>
                <span style={{ fontFamily: mono, fontSize: 9.5, fontWeight: 800, letterSpacing: '.1em',
                  color: realSig.result === 'win' ? '#34D399' : '#F87171' }}>
                  {realSig.result === 'win' ? '✅ ЗАШЛА' : '❌ НЕ ЗАШЛА'}
                </span>
              </div>
            )}
          </div>
          <M.button whileTap={{ scale: .88 }} onClick={() => { haptic('light'); close() }} style={{ width: 36, height: 36, borderRadius: 10, border: 'none', cursor: 'pointer', background: 'rgba(0,0,0,.5)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: 'rgba(255,255,255,.7)' }}>✕</M.button>
        </div>

        <ExpandHint visible={showExpHint} onDismiss={() => setShowExpHint(false)} />

        {/* FRONT scroll */}
        <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', scrollbarWidth: 'none' as const, paddingBottom: 88 }}>
          <div style={{ padding: '52px 18px 0', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', minHeight: '100%' }}>

            {/* League + time — compact top */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <span style={{ fontFamily: mono, fontSize: 9, letterSpacing: '.18em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.35)' }}>{c.tag}</span>
              <span style={{ fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.2)' }}>·</span>
              <span style={{ fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.28)' }}>{c.date}</span>
              <span style={{ fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.2)' }}>·</span>
              <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,.65)', letterSpacing: '.04em' }}>{c.time}</span>
            </div>

            {/* Teams */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <TeamLogo name={c.home} url={c.homeLogo} size={42} />
              <div style={{ fontFamily: f, fontWeight: 900, fontSize: 'clamp(24px,7vw,32px)', lineHeight: .95 }}>{c.home}</div>
            </div>
            <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, color: '#A78BFA', letterSpacing: '.12em', marginBottom: 6, paddingLeft: 52 }}>VS</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <TeamLogo name={c.away} url={c.awayLogo} size={42} />
              <div style={{ fontFamily: f, fontWeight: 900, fontSize: 'clamp(24px,7vw,32px)', lineHeight: .95, color: 'rgba(255,255,255,.5)' }}>{c.away}</div>
            </div>

            {/* ═══ СТАВКА — головне ═══ */}
            <div style={{ marginBottom: 10, padding: '12px 16px', borderRadius: 14,
              background: 'rgba(139,92,246,.2)', border: '1.5px solid rgba(167,139,250,.45)',
              boxShadow: '0 0 24px rgba(139,92,246,.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontFamily: mono, fontSize: 9.5, letterSpacing: '.22em', textTransform: 'uppercase' as const, color: '#A78BFA', marginBottom: 5, fontWeight: 700 }}>⬆ Ставить</div>
                <div style={{ fontFamily: f, fontWeight: 900, fontSize: 28, color: '#FFFFFF', lineHeight: 1,
                  textShadow: '0 0 20px rgba(167,139,250,.6), 0 0 40px rgba(139,92,246,.3)' }}>{c.rec}</div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: mono, fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.55)', marginBottom: 3 }}>Коэф</div>
                  <div style={{ fontFamily: f, fontWeight: 900, fontSize: 20, color: '#FAFAF8' }}>{c.odds}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: mono, fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.55)', marginBottom: 3 }}>EV</div>
                  <div style={{ fontFamily: f, fontWeight: 900, fontSize: 20, color: '#34D399' }}>{c.ev}</div>
                </div>
              </div>
            </div>

            {/* Лінія — компактна */}
            <div style={{ marginBottom: 10 }}><LineMoveWidget lm={c.lineMove} /></div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 }}>
              <ProbBars probs={c.probs} />
              <div style={{ textAlign: 'right', paddingBottom: 4 }}>
                <div style={{ fontFamily: mono, fontSize: 8, letterSpacing: '.2em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.28)', marginBottom: 3 }}>Chimera Score</div>
                <div style={{ fontFamily: f, fontWeight: 900, fontSize: 26, background: 'linear-gradient(135deg,#EDE9FE,#A78BFA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{c.score}<span style={{ fontSize: 12, opacity: .6 }}>/100</span></div>
              </div>
            </div>
            <div style={{ borderRadius: 12, overflow: 'hidden', background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.07)' }}>
              {c.stats.map((s, si) => {
                const isForm = s.l === 'Форма'
                return (
                  <div key={si} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 14px', background: s.hi ? 'rgba(167,139,250,.06)' : 'transparent', borderBottom: si < c.stats.length - 1 ? '1px solid rgba(255,255,255,.05)' : 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {s.hi && <div style={{ width: 3, height: 12, borderRadius: 2, background: '#A78BFA', boxShadow: '0 0 6px rgba(167,139,250,.7)' }} />}
                      <span style={{ fontFamily: mono, fontSize: 9, letterSpacing: '.14em', textTransform: 'uppercase' as const, color: s.hi ? 'rgba(167,139,250,.8)' : 'rgba(255,255,255,.3)' }}>{s.l}</span>
                    </div>
                    {isForm
                      ? <div style={{ maxWidth: 180, overflow: 'hidden' }}><FormPills val={s.v} /></div>
                      : <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: s.hi ? '#C4B5FD' : 'rgba(255,255,255,.75)' }}>{s.v}</span>}
                  </div>
                )
              })}
            </div>
          </div>{/* minHeight wrapper */}
        </div>{/* padding wrapper */}
        </div>{/* scroll container */}
        </M.div>
        ) : (
        <M.div key="back"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1  }}
          exit={{    opacity: 0  }}
          transition={{ duration: .12 }}
          style={{ position: 'absolute', inset: 0, overflow: 'hidden',
            background: 'linear-gradient(160deg,#0D0525 0%,#060D2A 45%,#030810 100%)' }}>
          {/* Top violet line */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,transparent,#A78BFA 40%,#C084FC,#A78BFA 60%,transparent)' }} />
          {/* Central glow */}
          <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)', width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle,rgba(167,139,250,.12) 0%,transparent 70%)', pointerEvents: 'none' }} />
          {/* Animal heads background — ONE set, subtle */}
          <div style={{ position: 'absolute', top: '4%', left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: .09, pointerEvents: 'none' }}>
            <img src={lionIcon} width={120} height={120} alt="" style={{ marginRight: -14 }} />
            <img src={goatIcon} width={120} height={120} alt="" style={{ marginTop: -10 }} />
            <img src={snakeIcon} width={120} height={120} alt="" style={{ marginLeft: -14 }} />
          </div>
          {/* Top bar */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 16px 0' }}>
            <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, letterSpacing: '.22em', textTransform: 'uppercase' as const, color: '#A78BFA', padding: '4px 10px', borderRadius: 20, background: 'rgba(0,0,0,.4)', backdropFilter: 'blur(8px)' }}>◆ AI Разбор</div>
            <M.button whileTap={{ scale: .88 }} onClick={close} style={{ width: 36, height: 36, borderRadius: 10, border: 'none', cursor: 'pointer', background: 'rgba(0,0,0,.4)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: 'rgba(255,255,255,.7)' }}>✕</M.button>
          </div>
          {/* Match title */}
          <div style={{ position: 'absolute', top: 52, left: 16, right: 16, zIndex: 5 }}>
            <div style={{ fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.35)', letterSpacing: '.12em' }}>{c.home} · vs · {c.away}</div>
          </div>
          {/* ═══ ORACLE SCREEN ═══ */}
          <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', scrollbarWidth: 'none' as const, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', padding: '72px 20px 108px', gap: 0 }}>

            {/* Score ring */}
            {/* Score ring — compact */}
            <M.div initial={{ scale: .7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: .1, type: 'spring', stiffness: 140 }}>
              <svg width="130" height="130" viewBox="0 0 130 130" style={{ overflow: 'visible' }}>
                <defs>
                  <linearGradient id="sArc" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#7C3AED"/><stop offset="100%" stopColor="#C084FC"/>
                  </linearGradient>
                  <filter id="sGlow"><feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#A78BFA" floodOpacity="0.7"/></filter>
                </defs>
                <circle cx="65" cy="65" r="52" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="6"/>
                <circle cx="65" cy="65" r="52" fill="none" stroke="url(#sArc)" strokeWidth="6"
                  strokeDasharray={`${(c.score/100)*327} 327`} strokeLinecap="round" transform="rotate(-90 65 65)" filter="url(#sGlow)"/>
                <circle cx="65" cy="65" r="40" fill="rgba(139,92,246,.06)"/>
                <text x="65" y="60" textAnchor="middle" fontFamily="'Clash Display','Unbounded',sans-serif" fontSize="34" fontWeight="900" fill="white">{c.score}</text>
                <text x="65" y="76" textAnchor="middle" fontFamily="monospace" fontSize="9" fill="rgba(255,255,255,.3)" letterSpacing="1">/100</text>
                <text x="65" y="90" textAnchor="middle" fontFamily="monospace" fontSize="7" fontWeight="700" fill="rgba(167,139,250,.55)" letterSpacing="2">CHIMERA SCORE</text>
              </svg>
            </M.div>

            {/* Консенсус — стек аватарок + согласие */}
            <M.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .26 }}
              style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8, marginBottom: 14,
                padding: '6px 8px 6px 6px', borderRadius: 24, background: 'rgba(167,139,250,.1)', border: '1px solid rgba(167,139,250,.28)' }}>
              <div style={{ display: 'flex' }}>
                {(['stat','scout','arb','shadow'] as AgentType[]).map((t, i) => (
                  <div key={t} style={{ marginLeft: i ? -9 : 0, borderRadius: 9, boxShadow: '0 0 0 2px #0C0726' }}>
                    <AgentAvatar type={t} size={24} />
                  </div>
                ))}
              </div>
              <span style={{ fontFamily: mono, fontSize: 9.5, fontWeight: 700, letterSpacing: '.06em', color: '#C4B5FD', paddingRight: 4 }}>
                4 ИИ-агента · согласие {_conf}%
              </span>
            </M.div>

            {/* Карточки агентов — ВСЕ отвечают про этот матч */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {agents4.map((a, i) => (
                <M.div key={a.type} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .32 + i * .07 }}
                  style={{ display: 'flex', gap: 11, padding: '11px 13px', borderRadius: 14, textAlign: 'left',
                    background: a.verdict ? 'rgba(167,139,250,.12)' : 'rgba(255,255,255,.04)',
                    border: `1px solid ${a.verdict ? 'rgba(167,139,250,.4)' : 'rgba(255,255,255,.08)'}` }}>
                  <AgentAvatar type={a.type} size={40} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                      <span style={{ fontFamily: f, fontWeight: 800, fontSize: 13, color: '#FAFAF8' }}>{a.name}</span>
                      <span style={{ fontFamily: mono, fontSize: 7, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' as const,
                        color: a.accent, padding: '2px 6px', borderRadius: 5, background: `${a.accent}22` }}>{a.role}</span>
                      {a.verdict && <span style={{ marginLeft: 'auto', fontFamily: mono, fontSize: 7, fontWeight: 700, letterSpacing: '.1em', color: '#C4B5FD' }}>◆ ВЕРДИКТ</span>}
                    </div>
                    <div style={{ fontFamily: mono, fontSize: 10.5, color: 'rgba(255,255,255,.68)', lineHeight: 1.5 }}>{a.text}</div>
                  </div>
                </M.div>
              ))}
            </div>

            {/* Рынок vs Chimera */}
            <M.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .62 }}
              style={{ width: '100%', padding: '12px 14px', borderRadius: 14, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.08)', marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 9 }}>
                <span style={{ fontFamily: mono, fontSize: 8.5, letterSpacing: '.16em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.4)' }}>Оценка исхода</span>
                <span style={{ fontFamily: mono, fontSize: 8.5, fontWeight: 700, color: '#34D399' }}>перевес +{_edge}pp</span>
              </div>
              {([['Рынок', _mkt, 'rgba(255,255,255,.4)'], ['Chimera AI', _conf, '#C4B5FD']] as [string, number, string][]).map(([l, v, col]) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: l === 'Рынок' ? 7 : 0 }}>
                  <span style={{ width: 66, fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.5)' }}>{l}</span>
                  <div style={{ flex: 1, height: 7, borderRadius: 4, background: 'rgba(255,255,255,.07)', overflow: 'hidden' }}>
                    <M.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ delay: .7, duration: .7 }}
                      style={{ height: '100%', borderRadius: 4,
                        background: l === 'Chimera AI' ? 'linear-gradient(90deg,#7C3AED,#C084FC)' : 'rgba(255,255,255,.28)',
                        boxShadow: l === 'Chimera AI' ? '0 0 10px rgba(167,139,250,.6)' : 'none' }} />
                  </div>
                  <span style={{ width: 34, textAlign: 'right', fontFamily: f, fontWeight: 800, fontSize: 13, color: col }}>{v}%</span>
                </div>
              ))}
            </M.div>

            {/* Итоговая ставка */}
            <M.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .72 }}
              style={{ width: '100%', padding: '12px 16px', borderRadius: 14, background: 'rgba(139,92,246,.16)',
                border: '1.5px solid rgba(167,139,250,.42)', boxShadow: '0 0 24px rgba(139,92,246,.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontFamily: mono, fontSize: 8, letterSpacing: '.2em', textTransform: 'uppercase' as const, color: '#A78BFA', marginBottom: 4 }}>Итоговая ставка</div>
                <div style={{ fontFamily: f, fontWeight: 900, fontSize: 22, color: '#fff', textShadow: '0 0 16px rgba(167,139,250,.5)' }}>{c.rec}</div>
              </div>
              <div style={{ display: 'flex', gap: 14 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: mono, fontSize: 8, color: 'rgba(255,255,255,.45)', marginBottom: 3 }}>КОЭФ</div>
                  <div style={{ fontFamily: f, fontWeight: 900, fontSize: 18, color: '#FAFAF8' }}>{c.odds}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: mono, fontSize: 8, color: 'rgba(255,255,255,.45)', marginBottom: 3 }}>УВЕР.</div>
                  <div style={{ fontFamily: f, fontWeight: 900, fontSize: 18, color: '#34D399' }}>{_conf}%</div>
                </div>
              </div>
            </M.div>

          </div>
          {/* Back buttons */}
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10, padding: '14px 20px calc(34px + env(safe-area-inset-bottom, 0px))', background: 'linear-gradient(180deg,transparent,rgba(7,3,26,.98) 35%)' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <M.button whileTap={{ scale: .97 }} onClick={() => { haptic('light'); flip() }} style={{ flex: 1, height: 54, borderRadius: 16, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#2D1065,#5B21B6)', boxShadow: '0 0 0 1px rgba(139,92,246,.4)', fontFamily: f, fontWeight: 700, fontSize: 15, color: '#F5F3FF' }}>← К сигналу</M.button>
              <M.button whileTap={{ scale: .9 }} onClick={() => { haptic('light'); close() }} style={{ width: 54, height: 54, borderRadius: 16, border: '1px solid rgba(255,255,255,.1)', cursor: 'pointer', background: 'rgba(255,255,255,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: 'rgba(255,255,255,.5)' }}>✕</M.button>
            </div>
          </div>
        </M.div>
        )}
        </AnimatePresence>

        {/* Front buttons */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10, padding: '14px 20px calc(34px + env(safe-area-inset-bottom, 0px))', background: 'linear-gradient(180deg,transparent,rgba(4,2,13,.96) 35%)', display: flipped ? 'none' : 'flex', gap: 10 }}>
          <M.button whileTap={{ scale: .9 }} onClick={() => { haptic('light'); close() }} style={{ width: 54, height: 54, borderRadius: 16, border: '1px solid rgba(255,255,255,.1)', cursor: 'pointer', background: 'rgba(255,255,255,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: 'rgba(255,255,255,.5)' }}>←</M.button>
          <M.button whileTap={{ scale: .97 }} onClick={() => { haptic('medium'); flip() }} style={{ flex: 1, height: 54, padding: '2px', borderRadius: 16, overflow: 'hidden', background: 'none', border: 'none', cursor: 'pointer', position: 'relative', display: 'block' }}>
            <span aria-hidden style={{ position: 'absolute', top: '50%', left: '50%', width: '220%', height: '220%', transform: 'translate(-50%,-50%)', animation: 'sc-spin 2.8s linear infinite', background: 'conic-gradient(from 0deg,#04020D 0deg,#04020D 95deg,#5B21B6 140deg,#A78BFA 178deg,#DDD6FE 195deg,#A78BFA 212deg,#5B21B6 255deg,#04020D 300deg,#04020D 360deg)', pointerEvents: 'none' }} />
            <span style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', borderRadius: 14, zIndex: 1, background: 'linear-gradient(135deg,#160528 0%,#2D1065 45%,#3B1578 100%)', fontFamily: f, fontWeight: 700, fontSize: 15, letterSpacing: '.04em', color: '#F5F3FF' }}>
              <span aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: 14, pointerEvents: 'none', background: 'linear-gradient(105deg,transparent 25%,rgba(255,255,255,.1) 45%,rgba(255,255,255,.2) 50%,rgba(255,255,255,.1) 55%,transparent 75%)', animation: 'sc-shim 3.2s ease-in-out infinite' }} />
              Разбор AI
            </span>
          </M.button>
        </div>

        <style>{`
          @keyframes sc-spin { to { transform: translate(-50%,-50%) rotate(360deg) } }
          @keyframes sc-shim { 0%,42%{transform:translateX(-100%)} 62%,100%{transform:translateX(220%)} }
        `}</style>
      </div>
    )
  }

  return (
    <div
      style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#04020D', position: 'relative' }}
    >
      <OnboardHint id="signal-cards" illustration="choose"
        title={"Вам доступен\n1 бесплатный сигнал"}
        sub="Выбери любую карточку и открой прогноз. Остальные разблокируются в Pro."
        action="Выбрать →" />

      {/* Header */}
      <div style={{ flexShrink: 0, padding: 'var(--header-top) 20px 14px' }}>
        <div style={{ fontFamily: mono, fontSize: 9, fontWeight: 600, letterSpacing: '.35em', textTransform: 'uppercase' as const, color: '#A78BFA', marginBottom: 6 }}>Chimera AI · Сегодня</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ fontFamily: f, fontWeight: 800, fontSize: 22, lineHeight: 1 }}>
            {chosen === null
              ? <>Твой <span style={{ color: '#A78BFA' }}>прогноз</span></>
              : realSig?.result
                ? <>Ставка <span style={{ color: realSig.result === 'win' ? '#34D399' : '#F87171' }}>{realSig.result === 'win' ? 'сыграла ✅' : 'не зашла'}</span></>
                : <>Прогноз <span style={{ color: '#A78BFA' }}>открыт</span></>}
          </div>
          {chosen === null ? (
            <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 5,
              padding: '5px 10px', borderRadius: 20,
              background: 'rgba(167,139,250,.1)', border: '1px solid rgba(167,139,250,.25)' }}>
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#A78BFA', boxShadow: '0 0 6px rgba(167,139,250,.9)' }} />
              <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 600, color: 'rgba(167,139,250,.8)', letterSpacing: '.08em' }}>1 бесплатно</span>
            </div>
          ) : (
            <div style={{ flexShrink: 0, fontFamily: mono, fontSize: 10, color: 'rgba(255,255,255,.3)', padding: '5px 10px',
              borderRadius: 20, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.08)' }}>
              4 в Pro →
            </div>
          )}
        </div>
      </div>

      {chosen === null && proof && (
        <div style={{ flexShrink: 0, margin: '-4px 0 12px', position: 'relative', overflow: 'hidden',
          borderTop: '1px solid rgba(167,139,250,.14)', borderBottom: '1px solid rgba(167,139,250,.14)',
          background: 'rgba(124,58,237,.05)', padding: '8px 0' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, zIndex: 2, display: 'flex', alignItems: 'center',
            padding: '0 34px 0 20px', background: 'linear-gradient(90deg,#04020D 0%,#04020D 62%,rgba(4,2,13,0) 100%)' }}>
            <span style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(124,58,237,.22)', border: '1px solid rgba(167,139,250,.4)',
              fontFamily: mono, fontSize: 8.5, fontWeight: 700, letterSpacing: '.16em', color: '#C4B5FD' }}>ВЧЕРА</span>
          </div>
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 28, zIndex: 2, background: 'linear-gradient(270deg,#04020D,transparent)' }} />
          <div style={{ display: 'flex', width: 'max-content', animation: `sc-ticker ${Math.max(14, proof.length * 5)}s linear infinite` }}>
            {[...proof, ...proof].map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 16px', whiteSpace: 'nowrap',
                fontFamily: f, fontSize: 12, color: 'rgba(245,243,255,.82)' }}>
                {p.win ? <IcoWin /> : <IcoLose />}
                <span>{p.home} — {p.away}</span>
                <span style={{ fontFamily: mono, fontSize: 10.5, color: p.win ? '#34D399' : '#F87171' }}>
                  {p.rec}{p.odds ? ` · ${Number(p.odds).toFixed(2)}` : ''} · {p.win ? 'зашло' : 'не зашло'}
                </span>
              </div>
            ))}
          </div>
          <style>{`@keyframes sc-ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
        </div>
      )}
      {savedToast}
      {/* Card list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 20px 12px', scrollbarWidth: 'none' as const }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {SIGNALS.map((s, i) => {
            const isChosen = chosen === i
            return (
              <M.div key={i}
                initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: .05 * i }}
                whileTap={{ scale: .97 }}
                onClick={() => { haptic('medium'); isChosen ? setExpanded(true) : pick(i) }}
                style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', height: 118, cursor: (chosen !== null && !isChosen) ? 'default' : 'pointer' }}
              >
                <img src={isChosen && realSig ? c.bg : s.bg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: `brightness(${isChosen ? .42 : .18}) saturate(${isChosen ? .6 : .12})`, transition: 'filter .4s' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg,rgba(4,2,13,.92) 0%,rgba(4,2,13,.6) 55%,rgba(4,2,13,.3) 100%)' }} />
                {isChosen && (
                  <>
                    <div style={{ position: 'absolute', inset: 0, borderRadius: 16, pointerEvents: 'none', boxShadow: `inset 0 0 0 1.5px ${RARITY[s.rarity].color}88` }} />
                    <M.div initial={{ opacity: 0, scale: .6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}
                      style={{ position: 'absolute', top: 8, right: 10, zIndex: 3, display: 'flex', alignItems: 'center', gap: 5,
                        ...(realSig?.result ? { padding: '3px 9px', borderRadius: 20,
                          background: realSig.result === 'win' ? 'rgba(52,211,153,.2)' : 'rgba(248,113,113,.18)',
                          border: `1px solid ${realSig.result === 'win' ? 'rgba(52,211,153,.5)' : 'rgba(248,113,113,.45)'}` } : {}) }}>
                      {realSig?.result ? (
                        // Бесплатная ставка УЖЕ сыграла — показываем итог прямо на
                        // ячейке, чтобы прошлый пик не читался как «новая ставка».
                        <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, letterSpacing: '.1em',
                          color: realSig.result === 'win' ? '#34D399' : '#F87171' }}>
                          {realSig.result === 'win' ? '✅ ЗАШЛА' : '❌ НЕ ЗАШЛА'}
                        </span>
                      ) : (
                        <>
                          <div style={{ width: 6, height: 6, borderRadius: '50%', background: RARITY[s.rarity].color, boxShadow: `0 0 8px ${RARITY[s.rarity].color}` }} />
                          <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 800, letterSpacing: '.16em', color: RARITY[s.rarity].color }}>{RARITY[s.rarity].label}</span>
                        </>
                      )}
                    </M.div>
                  </>
                )}
                <div style={{ position: 'relative', zIndex: 2, height: '100%', display: 'flex', alignItems: 'center', padding: '0 14px', gap: 12 }}>
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img src={SPORT_ICONS[isChosen && realSig ? c.sport : s.sport]} alt="" style={{ width: 52, height: 52, borderRadius: 12, opacity: isChosen ? .85 : .3 }} />
                    {!isChosen && <div style={{ position: 'absolute', inset: 0, borderRadius: 12, background: 'rgba(4,2,13,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><img src={lockIcon} width={24} height={24} alt="" /></div>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {isChosen ? (
                      // Открытая ячейка показывает ТОТ ЖЕ реальный сигнал, что
                      // и детальная карточка (c = мердж с realSig) — раньше тут
                      // светился макет (Real Madrid), и после выхода из карточки
                      // матч «менялся». Один источник правды.
                      <>
                        <div style={{ fontFamily: mono, fontSize: 8, color: 'rgba(255,255,255,.38)', letterSpacing: '.15em', marginBottom: 4 }}>{c.tag} · {c.date} · {c.time}</div>
                        <div style={{ fontFamily: f, fontWeight: 700, fontSize: 13.5, lineHeight: 1.2,
                          display: '-webkit-box', WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>
                          {/* 14.09.2026: имя гостя обрезалось многоточием на
                              экране выбора бесплатного сигнала — самое неудачное
                              место. Переносим на две строки. */}
                          {c.home} <span style={{ color: 'rgba(255,255,255,.3)', fontWeight: 400 }}>vs</span> {c.away}
                        </div>
                        <div style={{ fontFamily: mono, fontSize: 9, color: '#A78BFA', marginTop: 4 }}>
                          {c.rec} · {c.odds}{realSig ? ` · уверенность ${realSig.confidence}%` : ` · ${s.ev}`}
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ height: 7, width: '45%', borderRadius: 4, background: 'rgba(255,255,255,.07)', marginBottom: 8 }} />
                        <div style={{ height: 12, width: '78%', borderRadius: 4, background: 'rgba(255,255,255,.05)', marginBottom: 8 }} />
                        <div style={{ height: 7, width: '52%', borderRadius: 4, background: 'rgba(255,255,255,.04)' }} />
                      </>
                    )}
                  </div>
                  {chosen === null ? (
                    <div className="glow-violet"
                      style={{ flexShrink: 0, width: 56, height: 50, borderRadius: 12, background: 'linear-gradient(135deg,#2D1065,#4C1D95)', border: '1px solid rgba(167,139,250,.4)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                      <img src={tapIcon} width={26} height={26} alt="" />
                      <span style={{ fontFamily: f, fontWeight: 700, fontSize: 8, color: '#C4B5FD', letterSpacing: '.06em', textTransform: 'uppercase' as const }}>Открыть</span>
                    </div>
                  ) : isChosen ? (
                    <div style={{ flexShrink: 0, width: 56, height: 50, borderRadius: 12, background: 'rgba(167,139,250,.12)', border: '1px solid rgba(167,139,250,.3)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                      <span style={{ fontSize: 18 }}>↗</span>
                      <span style={{ fontFamily: mono, fontSize: 7.5, fontWeight: 700, color: '#A78BFA', letterSpacing: '.06em', textTransform: 'uppercase' as const }}>Смотреть</span>
                    </div>
                  ) : (
                    <div style={{ flexShrink: 0, width: 56, height: 50, borderRadius: 12, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.07)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                      <img src={lockIcon} width={18} height={18} alt="" style={{ opacity: .4 }} />
                      <span style={{ fontFamily: mono, fontSize: 7.5, fontWeight: 700, color: 'rgba(255,255,255,.28)', letterSpacing: '.08em', textTransform: 'uppercase' as const }}>PRO</span>
                    </div>
                  )}
                </div>
              </M.div>
            )
          })}
        </div>
      </div>

      {/* CTA */}
      <div style={{ flexShrink: 0, padding: '10px 20px', paddingBottom: 'max(28px, calc(env(safe-area-inset-bottom, 0px) + 16px))', background: 'linear-gradient(180deg,transparent,rgba(4,2,13,.98) 28%)' }}>
        <M.button whileTap={{ scale: .96 }} animate={nudge ? { x: [0, -6, 6, -4, 4, 0] } : {}} key={nudge}
          onClick={() => {
            // 13.12: до выбора кнопка НЕ уводит на тариф (люди жали её мимо бесплатной)
            if (chosen === null) { haptic('light'); setNudge(n => n + 1); return }
            haptic('heavy'); go('paywall')
          }}
          style={{ position: 'relative', width: '100%', padding: '2px', borderRadius: 16, overflow: 'hidden', background: 'none', border: 'none', cursor: 'pointer', display: 'block' }}>
          <span aria-hidden style={{ position: 'absolute', top: '50%', left: '50%', width: '220%', height: '220%', transform: 'translate(-50%,-50%)', animation: 'sc-spin 2.8s linear infinite', background: 'conic-gradient(from 0deg,#04020D 0deg,#04020D 95deg,#5B21B6 140deg,#A78BFA 178deg,#DDD6FE 195deg,#A78BFA 212deg,#5B21B6 255deg,#04020D 300deg,#04020D 360deg)', pointerEvents: 'none' }} />
          <span style={{ position: 'relative', display: 'flex', alignItems: 'stretch', borderRadius: 14, overflow: 'hidden', zIndex: 1, background: 'linear-gradient(115deg,#160528 0%,#2D1065 40%,#3B1578 70%,#1a0533 100%)' }}>
            <span aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(105deg,transparent 25%,rgba(255,255,255,.11) 45%,rgba(255,255,255,.22) 50%,rgba(255,255,255,.11) 55%,transparent 75%)', animation: 'sc-shim 3.4s ease-in-out infinite' }} />
            <span style={{ flex: 1, padding: '19px 22px', position: 'relative', zIndex: 1, fontFamily: f, fontWeight: 700, fontSize: 16, letterSpacing: '.025em', color: '#F5F3FF' }}>{chosen === null
              ? <span style={{ display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap' }}><IcoTap />Выбери бесплатную карточку</span>
              : 'Получить доступ ко всем'}</span>
            <span style={{ width: 56, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, fontWeight: 700, color: 'rgba(245,243,255,.9)', background: 'rgba(0,0,0,.22)', borderLeft: '1px solid rgba(167,139,250,.22)', position: 'relative', zIndex: 1 }}>→</span>
          </span>
        </M.button>
      </div>

      {/* dead code removed */}
      {false && (
          <div>
            {/* Photo */}
            {/* Always show a purple tint so screen is never pure black */}
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg,#120228 0%,#0a1428 100%)' }} />
            <img src={c.bg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', filter: 'brightness(.7) saturate(.7)', display: flipped ? 'none' : 'block' }} />
            {!flipped && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(4,2,13,.3) 0%,rgba(4,2,13,.0) 22%,rgba(4,2,13,.0) 44%,rgba(4,2,13,.65) 66%,rgba(4,2,13,.97) 86%)' }} />}

            {/* Top bar */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '52px 20px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: RARITY[c.rarity].color, boxShadow: `0 0 10px ${RARITY[c.rarity].color}` }} />
                <span style={{ fontFamily: mono, fontSize: 10, fontWeight: 800, letterSpacing: '.16em', color: RARITY[c.rarity].color }}>{RARITY[c.rarity].label}</span>
              </div>
              <M.button whileTap={{ scale: .88 }} onClick={close} style={{ width: 38, height: 38, borderRadius: 10, border: 'none', cursor: 'pointer', background: 'rgba(255,255,255,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: 'rgba(255,255,255,.6)' }}>✕</M.button>
            </div>

            <ExpandHint visible={showExpHint} onDismiss={() => setShowExpHint(false)} />

            {/* FRONT */}
            {!flipped && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '80px 22px 120px', overflowY: 'auto', scrollbarWidth: 'none' as const }}>
                {/* Date/time */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <span style={{ fontFamily: mono, fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.38)' }}>{c.tag}</span>
                  <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(255,255,255,.2)' }} />
                  <span style={{ fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.28)' }}>{c.date}</span>
                  <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(255,255,255,.2)' }} />
                  <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,.6)' }}>{c.time}</span>
                </div>
                {/* Teams */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <TeamLogo name={c.home} url={c.homeLogo} size={48} />
                  <div style={{ fontFamily: f, fontWeight: 900, fontSize: 'clamp(26px,7.5vw,34px)', lineHeight: .95 }}>{c.home}</div>
                </div>
                <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: '#A78BFA', letterSpacing: '.15em', marginBottom: 8, paddingLeft: 60 }}>VS</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                  <TeamLogo name={c.away} url={c.awayLogo} size={48} />
                  <div style={{ fontFamily: f, fontWeight: 900, fontSize: 'clamp(26px,7.5vw,34px)', lineHeight: .95, color: 'rgba(255,255,255,.5)' }}>{c.away}</div>
                </div>
                {/* Metrics */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  {[
                    { l: 'Ставка', v: c.rec,  col: '#A78BFA', bg: 'rgba(139,92,246,.15)', bd: 'rgba(139,92,246,.3)', grow: true  },
                    { l: 'Коэф',   v: c.odds, col: '#FAFAF8', bg: 'rgba(255,255,255,.07)', bd: 'rgba(255,255,255,.1)', grow: false },
                    { l: 'EV',     v: c.ev,   col: '#34D399', bg: 'rgba(52,211,153,.1)',   bd: 'rgba(52,211,153,.25)', grow: false },
                  ].map(({ l, v, col, bg, bd, grow }) => (
                    <div key={l} style={{ ...(grow ? { flex: 1 } : {}), padding: '9px 12px', borderRadius: 12, background: bg, border: `1px solid ${bd}` }}>
                      <div style={{ fontFamily: mono, fontSize: 7.5, letterSpacing: '.2em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.35)', marginBottom: 3 }}>{l}</div>
                      <div style={{ fontFamily: f, fontWeight: 900, fontSize: 18, color: col }}>{v}</div>
                    </div>
                  ))}
                </div>
                {/* Line movement */}
                <div style={{ marginBottom: 12 }}><LineMoveWidget lm={c.lineMove} /></div>
                {/* Probs + Score */}
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 }}>
                  <ProbBars probs={c.probs} />
                  <div style={{ textAlign: 'right', paddingBottom: 4 }}>
                    <div style={{ fontFamily: mono, fontSize: 8, letterSpacing: '.2em', textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.28)', marginBottom: 3 }}>Chimera Score</div>
                    <div style={{ fontFamily: f, fontWeight: 900, fontSize: 26, background: 'linear-gradient(135deg,#EDE9FE,#A78BFA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{c.score}<span style={{ fontSize: 12, opacity: .6 }}>/100</span></div>
                  </div>
                </div>
                {/* Stat lines */}
                <div style={{ borderRadius: 12, overflow: 'hidden', background: 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.07)' }}>
                  {c.stats.map((s, si) => {
                    const isForm = s.l === 'Форма'
                    return (
                      <div key={si} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 14px', background: s.hi ? 'rgba(167,139,250,.06)' : 'transparent', borderBottom: si < c.stats.length - 1 ? '1px solid rgba(255,255,255,.05)' : 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {s.hi && <div style={{ width: 3, height: 12, borderRadius: 2, background: '#A78BFA', boxShadow: '0 0 6px rgba(167,139,250,.7)' }} />}
                          <span style={{ fontFamily: mono, fontSize: 9, letterSpacing: '.14em', textTransform: 'uppercase' as const, color: s.hi ? 'rgba(167,139,250,.8)' : 'rgba(255,255,255,.3)' }}>{s.l}</span>
                        </div>
                        {isForm ? <FormPills val={s.v} /> : <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: s.hi ? '#C4B5FD' : 'rgba(255,255,255,.75)', textShadow: s.hi ? '0 0 10px rgba(167,139,250,.5)' : 'none' }}>{s.v}</span>}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* BACK — AI */}
            {flipped && (
              <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', scrollbarWidth: 'none' as const, padding: '84px 20px 120px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ position: 'absolute', top: '8%', left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: .07, pointerEvents: 'none' }}>
                  <img src={lionIcon} width={140} height={140} alt="" style={{ marginRight: -20 }} />
                  <img src={goatIcon} width={140} height={140} alt="" style={{ marginTop: -14 }} />
                  <img src={snakeIcon} width={140} height={140} alt="" style={{ marginLeft: -20 }} />
                </div>
                <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: '.28em', textTransform: 'uppercase' as const, color: '#A78BFA', position: 'relative' }}>◆ AI Разбор · {c.home} vs {c.away}</div>
                {aiData.agents.map((a, ai) => (
                  <div key={ai} style={{ padding: '12px 14px', borderRadius: 14, background: a.verdict ? 'rgba(167,139,250,.1)' : 'rgba(255,255,255,.04)', border: `1px solid ${a.verdict ? 'rgba(167,139,250,.38)' : 'rgba(255,255,255,.07)'}`, position: 'relative' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 7 }}>
                      <img src={a.icon} width={34} height={34} alt="" style={{ borderRadius: 8, flexShrink: 0 }} />
                      <div>
                        <div style={{ fontFamily: f, fontWeight: 700, fontSize: 13 }}>{a.name}</div>
                        <div style={{ fontFamily: mono, fontSize: 8, color: a.accent, letterSpacing: '.1em' }}>{a.role} Agent</div>
                      </div>
                    </div>
                    <div style={{ fontFamily: mono, fontSize: 11, color: 'rgba(255,255,255,.65)', lineHeight: 1.5 }}>{a.text}</div>
                  </div>
                ))}
                <div style={{ padding: '12px 14px', borderRadius: 14, background: 'rgba(52,211,153,.08)', border: '1px solid rgba(52,211,153,.22)', position: 'relative' }}>
                  <div style={{ fontFamily: mono, fontSize: 8, letterSpacing: '.2em', textTransform: 'uppercase' as const, color: 'rgba(52,211,153,.65)', marginBottom: 6 }}>Альт. ставка · Тотал</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <span style={{ fontFamily: f, fontWeight: 900, fontSize: 17, color: '#34D399' }}>{aiData.total.rec}</span>
                    <span style={{ fontFamily: f, fontWeight: 700, fontSize: 16 }}>@ {AI_DATA.total.odds}</span>
                    <span style={{ fontFamily: mono, fontSize: 10, color: '#34D399' }}>{AI_DATA.total.ev}</span>
                  </div>
                  <div style={{ fontFamily: mono, fontSize: 10, color: 'rgba(255,255,255,.38)' }}>{AI_DATA.total.note}</div>
                </div>
                <div style={{ padding: '10px 14px', borderRadius: 12, borderLeft: '2px solid #6B89AB', background: 'rgba(58,79,107,.12)', position: 'relative' }}>
                  <div style={{ fontFamily: mono, fontSize: 8, color: '#8FA8C2', letterSpacing: '.2em', textTransform: 'uppercase' as const, marginBottom: 4 }}>Shadow (Llama 70B)</div>
                  <div style={{ fontFamily: mono, fontSize: 11, color: 'rgba(255,255,255,.6)', lineHeight: 1.5 }}>{aiData.shadow}</div>
                </div>
              </div>
            )}

            {/* Buttons */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10, padding: '14px 20px calc(34px + env(safe-area-inset-bottom, 0px))', background: 'linear-gradient(180deg,transparent,rgba(4,2,13,.96) 35%)' }}>
              <div style={{ display: 'flex', gap: 10 }}>
                {!flipped ? (
                  <>
                    <M.button whileTap={{ scale: .9 }} onClick={() => { haptic('light'); close() }} style={{ width: 54, height: 54, borderRadius: 16, border: '1px solid rgba(255,255,255,.1)', cursor: 'pointer', background: 'rgba(255,255,255,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: 'rgba(255,255,255,.5)' }}>←</M.button>
                    <M.button whileTap={{ scale: .97 }} onClick={() => { haptic('medium'); flip() }} style={{ flex: 1, height: 54, padding: '2px', borderRadius: 16, overflow: 'hidden', background: 'none', border: 'none', cursor: 'pointer', position: 'relative', display: 'block' }}>
                      <span aria-hidden style={{ position: 'absolute', top: '50%', left: '50%', width: '220%', height: '220%', transform: 'translate(-50%,-50%)', animation: 'sc-spin 2.8s linear infinite', background: 'conic-gradient(from 0deg,#04020D 0deg,#04020D 95deg,#5B21B6 140deg,#A78BFA 178deg,#DDD6FE 195deg,#A78BFA 212deg,#5B21B6 255deg,#04020D 300deg,#04020D 360deg)', pointerEvents: 'none' }} />
                      <span style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', borderRadius: 14, zIndex: 1, background: 'linear-gradient(135deg,#160528 0%,#2D1065 45%,#3B1578 100%)', fontFamily: f, fontWeight: 700, fontSize: 15, letterSpacing: '.04em', color: '#F5F3FF' }}>
                        <span aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: 14, pointerEvents: 'none', background: 'linear-gradient(105deg,transparent 25%,rgba(255,255,255,.1) 45%,rgba(255,255,255,.2) 50%,rgba(255,255,255,.1) 55%,transparent 75%)', animation: 'sc-shim 3.2s ease-in-out infinite' }} />
                        Разбор AI
                      </span>
                    </M.button>
                  </>
                ) : (
                  <>
                    <M.button whileTap={{ scale: .97 }} onClick={() => { haptic('light'); flip() }} style={{ flex: 1, height: 54, borderRadius: 16, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#2D1065,#5B21B6)', boxShadow: '0 0 0 1px rgba(139,92,246,.4)', fontFamily: f, fontWeight: 700, fontSize: 15, letterSpacing: '.03em', color: '#F5F3FF' }}>← К сигналу</M.button>
                    <M.button whileTap={{ scale: .9 }} onClick={() => { haptic('light'); close() }} style={{ width: 54, height: 54, borderRadius: 16, border: '1px solid rgba(255,255,255,.1)', cursor: 'pointer', background: 'rgba(255,255,255,.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: 'rgba(255,255,255,.5)' }}>✕</M.button>
                  </>
                )}
              </div>
            </div>
          </div>
      )}

      <style>{`
        @keyframes sc-spin { to { transform: translate(-50%,-50%) rotate(360deg) } }
        @keyframes sc-shim { 0%,42%{transform:translateX(-100%)} 62%,100%{transform:translateX(220%)} }
      `}</style>
    </div>
  )
}
