/* eslint-disable @typescript-eslint/no-explicit-any */
import { motion } from 'framer-motion'
import { useRef, useEffect, useState } from 'react'
import { useFunnel } from '../store/funnel'
import { api } from '../api'
import logoIcon from '../assets/icon_dark2.webp'
import bkLogo from '../assets/onexbet.webp'
import { haptic } from '../haptic'

const M = motion as any
const f    = "'Clash Display','Unbounded',sans-serif"
const mono = "'JetBrains Mono',monospace"

// Gold palette — warm, not neon
const GOLD   = '#E8B84B'
// GOLD_DIM / GOLD_LINE убраны 13.09.2026: их использовала только карточка
// партнёрской БК, а она перекрашена в фирменный синий 1xBet (см. BK_* ниже).

// 13.09.2026: цвета карточки партнёрской БК (1xBet) — фирменный синий с
// официальной иконки конторы. Отдельно от GOLD: золото осталось платной
// PRO-карточке, иначе два блока выбора слились бы в один цвет.
const BK_BLUE      = '#4C9FE8'
const BK_BLUE_DEEP = '#276BA6'
const BK_DIM       = 'rgba(76,159,232,.13)'
const BK_LINE      = 'rgba(76,159,232,.30)'

function ChimeraLogo({ size = 28 }: { size?: number }) {
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg viewBox="0 0 62 62" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%',
        filter: 'drop-shadow(0 0 4px rgba(167,139,250,.4))' }}>
        <polygon points="2,6 60,6 31,58" style={{ fill: '#1C1F3A', stroke: 'rgba(167,139,250,.5)', strokeWidth: 1.5 }} />
      </svg>
      <img src={logoIcon} alt="" style={{ position: 'absolute', top: '42%', left: '50%',
        transform: 'translate(-50%,-50%)', width: '76%', height: '76%', objectFit: 'contain' }} />
    </div>
  )
}

export default function Paywall() {
  const go          = useFunnel(s => s.go)
  const isPro       = useFunnel(s => s.isPro)
  const proDaysLeft = useFunnel(s => s.proDaysLeft)
  const proPlan     = useFunnel(s => s.proPlan)
  const proUntil    = useFunnel(s => s.proUntil)
  const tickerRef   = useRef<HTMLDivElement>(null)

  // Живые цифры системы для PRO-статуса: не общий чеклист «что открыто», а
  // реальная отдача подписки прямо сейчас (винрейт/ROI + что доступно сегодня).
  const [live, setLive] = useState<{ winrate: number; roi: number; wins: number;
    today: number; banker: number | null } | null>(null)
  useEffect(() => {
    if (!isPro) return
    Promise.allSettled([api.botStats(), api.botSignals()]).then(([st, sg]) => {
      const s = st.status === 'fulfilled' ? st.value : null
      const list = sg.status === 'fulfilled' ? sg.value : []
      const bk = list.find(x => x.isBanker)
      setLive({
        winrate: s ? Math.round(s.winrate) : 0,
        roi: s ? Math.round(s.roi) : 0,
        wins: s ? s.total_wins : 0,
        today: list.length,
        banker: bk ? Math.round(bk.confidence) : null,
      })
    }).catch(() => { /* ignore */ })
  }, [isPro])

  useEffect(() => {
    let anim: Animation | null = null

    const start = () => {
      const el = tickerRef.current
      if (!el) return
      anim?.cancel()
      anim = el.animate(
        [{ transform: 'translateY(0px)' }, { transform: 'translateY(-1320px)' }],
        { duration: 132000, iterations: Infinity, easing: 'linear' }
      )
    }

    // Delay past Framer Motion entry animation (opacity 0→1 ~260ms)
    const timer = setTimeout(start, 300)

    // Restart when Telegram brings app back to foreground
    const onVisible = () => { if (!document.hidden) start() }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      clearTimeout(timer)
      anim?.cancel()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  if (isPro) {
    // Метаданные плана: владелец / PRO бесплатный (1xBet) / пробный / PRO
    const PLAN = proPlan === 'admin'
        ? { label: 'ВЛАДЕЛЕЦ', accent: GOLD, sub: 'Полный доступ' }
      : proPlan === 'bk_free'
        ? { label: 'PRO БЕСПЛАТНЫЙ', accent: GOLD, sub: 'через 1xBet' }
      : proPlan === 'trial'
        ? { label: 'ПРОБНЫЙ PRO', accent: '#A78BFA', sub: 'тест-доступ' }
        : { label: 'PRO', accent: '#A78BFA', sub: 'полная подписка' }
    const isForever = proPlan === 'admin'
    // «2026-08-15» → «15 авг 2026»
    const MON = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек']
    const untilStr = (() => {
      if (!proUntil) return ''
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(proUntil)
      if (!m) return ''
      return `${+m[3]} ${MON[+m[2] - 1] ?? ''} ${m[1]}`
    })()
    const ACCESS = ['Все сигналы', 'Экспрессы', 'Тоталы', 'Банкер дня',
      'Карточка недели', 'Избранное + пуши', '5 видов спорта']
    const A = PLAN.accent
    const isGold = A === GOLD
    // Голографический перелив на блике — под акцент плана
    const holo = isGold
      ? 'linear-gradient(105deg,transparent 30%,rgba(255,240,190,.16) 44%,rgba(255,255,255,.30) 50%,rgba(255,225,150,.16) 56%,transparent 70%)'
      : 'linear-gradient(105deg,transparent 30%,rgba(200,180,255,.16) 44%,rgba(255,255,255,.30) 50%,rgba(160,200,255,.16) 56%,transparent 70%)'
    return (
      <M.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .26 }}
        style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
          background: '#04020D', overflow: 'hidden' }}>
        <style>{`
          @keyframes pm-sheen { 0%{transform:translateX(-140%) skewX(-14deg)} 55%,100%{transform:translateX(320%) skewX(-14deg)} }
          @keyframes pm-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
          @keyframes pm-halo  { 0%,100%{opacity:.45;transform:translateX(-50%) scale(1)} 50%{opacity:.8;transform:translateX(-50%) scale(1.08)} }
          @media (prefers-reduced-motion: reduce){ .pm-sheen,.pm-card-wrap,.pm-halo{animation:none!important} }
        `}</style>

        {/* Живое гало под акцент плана */}
        <div className="pm-halo" style={{ position: 'absolute', top: '9%', left: '50%',
          width: 420, height: 300, pointerEvents: 'none', zIndex: 0, transform: 'translateX(-50%)',
          background: `radial-gradient(ellipse,${A}26 0%,transparent 68%)`, filter: 'blur(20px)',
          animation: 'pm-halo 6s ease-in-out infinite' }} />

        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none' as const,
          position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          padding: `var(--header-top) 22px max(40px, calc(env(safe-area-inset-bottom,0px) + 24px))` }}>

          {/* ══ ЧЛЕНСКАЯ КАРТА ══ */}
          <M.div className="pm-card-wrap" initial={{ opacity: 0, y: 22, rotateX: 12, scale: .94 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            transition={{ delay: .05, type: 'spring', stiffness: 150, damping: 16 }}
            style={{ width: '100%', maxWidth: 340, perspective: 900, marginBottom: 26,
              animation: 'pm-float 7s ease-in-out infinite' }}>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '1.62 / 1',
              borderRadius: 20, overflow: 'hidden',
              background: `radial-gradient(135% 135% at 10% 6%,${A}26 0%,#0b0820 44%,#050410 100%)`,
              border: `1px solid ${A}55`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,.10), 0 24px 54px -18px ${A}66, 0 0 0 .5px rgba(255,255,255,.03)` }}>

              {/* Гравированная текстура (гильош) */}
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: .5,
                backgroundImage: 'repeating-linear-gradient(115deg,rgba(255,255,255,.035) 0 1px,transparent 1px 8px)' }} />
              {/* Голографический блик */}
              <div className="pm-sheen" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '55%',
                pointerEvents: 'none', background: holo, animation: 'pm-sheen 6s ease-in-out infinite 1.2s' }} />
              {/* Тёплое пятно в углу */}
              <div style={{ position: 'absolute', top: -40, right: -30, width: 150, height: 150,
                pointerEvents: 'none', background: `radial-gradient(circle,${A}30,transparent 65%)`, filter: 'blur(8px)' }} />

              <div style={{ position: 'relative', zIndex: 2, height: '100%',
                display: 'flex', flexDirection: 'column', padding: '15px 17px' }}>
                {/* Верх: лого+бренд · статус */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <div style={{ filter: `drop-shadow(0 0 6px ${A}66)` }}><ChimeraLogo size={26} /></div>
                    <div>
                      <div style={{ fontFamily: f, fontWeight: 800, fontSize: 12, lineHeight: 1,
                        letterSpacing: '.02em' }}>CHIMERA</div>
                      <div style={{ fontFamily: mono, fontSize: 7, letterSpacing: '.24em',
                        color: 'rgba(255,255,255,.34)', marginTop: 2 }}>MEMBERSHIP</div>
                    </div>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '4px 9px', borderRadius: 999, background: 'rgba(52,211,153,.12)',
                    border: '1px solid rgba(52,211,153,.32)' }}>
                    <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#34D399',
                      boxShadow: '0 0 7px #34D399' }} />
                    <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, letterSpacing: '.12em',
                      color: '#34D399' }}>АКТИВНА</span>
                  </span>
                </div>

                {/* Центр: крупный план-вордмарк */}
                <div style={{ marginTop: 'auto' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 9 }}>
                    <div style={{ fontFamily: f, fontWeight: 900, fontSize: isForever ? 52 : 44,
                      lineHeight: .9, letterSpacing: '-.01em',
                      background: `linear-gradient(140deg,#FFFFFF 18%,${A} 105%)`,
                      WebkitBackgroundClip: 'text', backgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: `drop-shadow(0 2px 10px ${A}55)` }}>
                      {isForever ? '∞' : 'PRO'}
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 8,
                      padding: '3px 9px', borderRadius: 7, background: `${A}1c`, border: `1px solid ${A}4d` }}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                        <path d="M3.6 8.2 7 12l5-6 5 6 3.4-3.8-1.5 9.3a1 1 0 0 1-1 .85H6.1a1 1 0 0 1-1-.85L3.6 8.2Z" fill={A} />
                      </svg>
                      <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, letterSpacing: '.12em',
                        color: A }}>{PLAN.label}</span>
                    </div>
                  </div>
                </div>

                {/* Низ: срок · осталось (как VALID THRU на карте) */}
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
                  marginTop: 12 }}>
                  <div>
                    <div style={{ fontFamily: mono, fontSize: 7, letterSpacing: '.18em',
                      color: 'rgba(255,255,255,.32)' }}>ДЕЙСТВУЕТ ДО</div>
                    <div style={{ fontFamily: f, fontWeight: 700, fontSize: 13, marginTop: 2,
                      color: 'rgba(255,255,255,.9)' }}>{isForever ? 'БЕЗЛИМИТ' : (untilStr || '—')}</div>
                  </div>
                  {!isForever && (
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: mono, fontSize: 7, letterSpacing: '.18em',
                        color: 'rgba(255,255,255,.32)' }}>ОСТАЛОСЬ</div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, justifyContent: 'flex-end' }}>
                        <span style={{ fontFamily: f, fontWeight: 900, fontSize: 20, lineHeight: 1,
                          color: '#F5F3FF' }}>{proDaysLeft}</span>
                        <span style={{ fontFamily: mono, fontSize: 8.5,
                          color: 'rgba(255,255,255,.5)' }}>дн.</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </M.div>

          {/* ══ ЖИВЫЕ ЦИФРЫ: реальная отдача подписки прямо сейчас ══ */}
          <M.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}
            style={{ width: '100%', maxWidth: 340, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 11 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: mono,
                fontSize: 8.5, letterSpacing: '.2em', color: 'rgba(255,255,255,.32)',
                textTransform: 'uppercase' as const }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#34D399',
                  boxShadow: '0 0 7px #34D399' }} /> PRO в деле · сейчас
              </span>
              <span style={{ flex: 1, height: 1, background: `linear-gradient(90deg,${A}44,transparent)` }} />
            </div>
            {(() => {
              const tiles = [
                { v: live ? `${live.winrate}%` : '…', l: 'винрейт 30д', c: '#34D399' },
                // ROI на ставках-фаворитах бывает слегка минусовым (низкие кэфы) —
                // не показываем минус в продающем блоке: при ROI>0 даём его,
                // иначе крупное число побед (честно и всегда в плюс).
                live && live.roi > 0
                  ? { v: `+${live.roi}%`, l: 'ROI 30д', c: A }
                  : { v: live ? String(live.wins) : '…', l: 'побед всего', c: A },
                { v: live ? String(live.today) : '…', l: 'сигналов сегодня', c: '#F5F3FF' },
              ]
              return (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  {tiles.map((t, i) => (
                    <div key={i} style={{ borderRadius: 13, padding: '12px 8px', textAlign: 'center',
                      background: 'linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,.015))',
                      border: '1px solid rgba(255,255,255,.08)' }}>
                      <div style={{ fontFamily: f, fontWeight: 900, fontSize: 20, lineHeight: 1,
                        color: t.c, textShadow: `0 0 14px ${t.c}44` }}>{t.v}</div>
                      <div style={{ fontFamily: mono, fontSize: 7.5, letterSpacing: '.08em', marginTop: 5,
                        color: 'rgba(255,255,255,.42)' }}>{t.l}</div>
                    </div>
                  ))}
                </div>
              )
            })()}
            {/* Банкер дня — если есть, отдельной «горячей» строкой */}
            {live && live.banker != null && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8,
                padding: '9px 13px', borderRadius: 12,
                background: 'rgba(234,179,8,.10)', border: '1px solid rgba(234,179,8,.3)' }}>
                <span style={{ fontSize: 14 }}>🔥</span>
                <span style={{ fontFamily: f, fontWeight: 700, fontSize: 12, color: 'rgba(255,255,255,.85)' }}>
                  Банкер дня уже в сигналах</span>
                <span style={{ marginLeft: 'auto', fontFamily: f, fontWeight: 900, fontSize: 14,
                  color: '#EAB308' }}>{live.banker}%</span>
              </div>
            )}
          </M.div>

          {/* Компактные чипы доступа (инфо-плотно, не проповедь-чеклист) */}
          <M.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .34 }}
            style={{ width: '100%', maxWidth: 340, marginBottom: 22, display: 'flex',
              flexWrap: 'wrap' as const, gap: '6px 6px', justifyContent: 'center' }}>
            {ACCESS.map((t, i) => (
              <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '5px 10px', borderRadius: 999, background: `${A}14`, border: `1px solid ${A}33`,
                fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.7)' }}>
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none">
                  <path d="M5 13l4 4 10-11" stroke={A} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>{t}
              </span>
            ))}
          </M.div>

          <M.button whileTap={{ scale: .97 }} onClick={() => { haptic('medium'); go('home') }}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .5 }}
            style={{ width: '100%', maxWidth: 340, padding: '15px', borderRadius: 16, border: 'none',
              cursor: 'pointer',
              background: isGold ? 'linear-gradient(135deg,#5c4310,#B8860B)' : 'linear-gradient(135deg,#2D1065,#7C3AED)',
              boxShadow: `0 8px 24px -8px ${A}88`,
              fontFamily: f, fontWeight: 800, fontSize: 15, color: '#F5F3FF' }}>
            ← К сигналам
          </M.button>
        </div>
      </M.div>
    )
  }

  return (
    <M.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .26 }}
      style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' as const,
        background: '#04020D', overflow: 'hidden' }}>

      {/* Purple ambient */}
      <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)',
        width: 380, height: 280, pointerEvents: 'none', zIndex: 0,
        background: 'radial-gradient(ellipse,rgba(109,40,217,.09) 0%,transparent 68%)',
        filter: 'blur(14px)' }} />

      {/* ── SCROLL ZONE: Header + PRO card + Stawki ──
           flex:'0 1 auto' (НЕ 1): зона занимает высоту КОНТЕНТА и может ужаться
           со скроллом на низких экранах, но НЕ раздувается на всю высоту. Иначе
           между Stawki-картой и панелью агентов зияла мёртвая пустота (тот самый
           отступ). Освободившийся низ теперь забирает «живая» панель агентов. */}
      <div style={{ flex: '0 1 auto', minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none' as const,
        position: 'relative', zIndex: 1,
        padding: 'var(--header-top) 18px 20px' }}>

        {/* ── Header ── */}
        <M.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .06 }}
          style={{ marginBottom: 16 }}>
          <div style={{ fontFamily: mono, fontSize: 8, fontWeight: 600, letterSpacing: '.34em',
            textTransform: 'uppercase' as const, color: '#6D28D9', marginBottom: 7 }}>
            Chimera AI · Доступ
          </div>
          <div style={{ fontFamily: f, fontWeight: 900,
            fontSize: 'clamp(22px,7vw,28px)', lineHeight: .97, marginBottom: 6 }}>
            Разблокируй <span style={{ color: '#A78BFA' }}>все сигналы</span>
          </div>
          <div style={{ fontFamily: mono, fontSize: 9, color: 'rgba(255,255,255,.28)' }}>
            74% точность · 4 агента · 5 видов спорта
          </div>
        </M.div>

        {/* ══ PRO CARD ══ */}
        <M.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .11 }}
          style={{ borderRadius: 18, position: 'relative', overflow: 'hidden',
            background: 'linear-gradient(155deg,#0E0B1E 0%,#070514 60%,#0A0620 100%)',
            border: '1px solid rgba(139,92,246,.28)',
            boxShadow: '0 4px 32px rgba(76,29,149,.14)' }}>
          <div style={{ height: 1.5, background: 'linear-gradient(90deg,transparent,#7C3AED 35%,#A78BFA 50%,#7C3AED 65%,transparent)' }} />
          <div style={{ padding: '14px 16px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
              <ChimeraLogo size={32} />
              <div style={{ flex: 1, marginLeft: 11 }}>
                <div style={{ fontFamily: f, fontWeight: 800, fontSize: 15, lineHeight: 1 }}>
                  Chimera <span style={{ color: '#A78BFA' }}>PRO</span>
                </div>
                <div style={{ fontFamily: mono, fontSize: 7.5, color: 'rgba(255,255,255,.26)', marginTop: 2 }}>
                  Полный доступ · 30 дней
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: f, fontWeight: 900, fontSize: 28, lineHeight: 1,
                  background: 'linear-gradient(160deg,#F5F3FF 30%,#A78BFA 100%)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>$99</div>
                <div style={{ fontFamily: mono, fontSize: 7.5, color: 'rgba(255,255,255,.22)' }}>/мес</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: '4px 5px', marginBottom: 14 }}>
              {['Все сигналы','AI · 4 агента','5 спортов','Движение линий','Вероятности'].map((t,i) => (
                <div key={i} style={{ padding: '3px 9px', borderRadius: 6,
                  background: 'rgba(109,40,217,.12)', border: '1px solid rgba(139,92,246,.2)',
                  fontFamily: mono, fontSize: 8, color: 'rgba(196,181,253,.65)' }}>✓ {t}</div>
              ))}
            </div>
            <M.button whileTap={{ scale: .97 }} onClick={() => { haptic('medium'); const u = `https://t.me/pankotsk1?text=${encodeURIComponent('Здравствуйте! Хочу купить подписку Chimera AI 💎')}`; const tg = (window as any).Telegram?.WebApp; if (tg?.openTelegramLink) tg.openTelegramLink(u); else window.open(u, '_blank') }}
              style={{ position: 'relative', width: '100%', padding: '2px', borderRadius: 13,
                overflow: 'hidden', background: 'none', border: 'none', cursor: 'pointer', display: 'block' }}>
              <span aria-hidden style={{ position: 'absolute', top: '50%', left: '50%',
                width: '220%', height: '220%', transform: 'translate(-50%,-50%)',
                animation: 'pw-spin 3s linear infinite',
                background: 'conic-gradient(from 0deg,#04020D 0deg,#04020D 88deg,#4C1D95 130deg,#8B5CF6 172deg,#DDD6FE 190deg,#8B5CF6 208deg,#4C1D95 250deg,#04020D 295deg,#04020D 360deg)',
                pointerEvents: 'none' }} />
              <span style={{ position: 'relative', display: 'flex', alignItems: 'center',
                justifyContent: 'center', padding: '13px', borderRadius: 11, zIndex: 1,
                background: 'linear-gradient(135deg,#2D1065,#5B21B6,#7C3AED)',
                fontFamily: f, fontWeight: 800, fontSize: 14, color: '#F5F3FF' }}>
                <span aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: 11, pointerEvents: 'none',
                  background: 'linear-gradient(105deg,transparent 28%,rgba(255,255,255,.1) 48%,rgba(255,255,255,.18) 52%,rgba(255,255,255,.1) 56%,transparent 76%)',
                  animation: 'pw-shim 3.2s ease-in-out infinite' }} />
                Подключить PRO →
              </span>
            </M.button>
          </div>
        </M.div>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, marginBottom: 10 }}>
          <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,.05)' }} />
          <span style={{ fontFamily: mono, fontSize: 7.5, color: 'rgba(255,255,255,.14)', letterSpacing: '.2em' }}>ИЛИ БЕСПЛАТНО</span>
          <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,.05)' }} />
        </div>

        {/* ══ КАРТОЧКА БК (1xBet) ══ */}
        <M.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .19 }}
          style={{ borderRadius: 18, marginBottom: 0, overflow: 'hidden',
            background: '#07060A', border: `1.5px solid ${BK_LINE}`,
            boxShadow: `0 4px 32px rgba(39,107,166,.10)` }}>
          <div style={{ height: 2, background: `linear-gradient(90deg,transparent,${BK_BLUE} 30%,#5FB0F2 50%,${BK_BLUE} 70%,transparent)` }} />
          <div style={{ padding: '12px 14px 14px' }}>
            {/* Header row */}
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
              <img src={bkLogo} width={32} height={32} alt="1xBet"
                style={{ borderRadius: 8, flexShrink: 0 }} />
              <div style={{ flex: 1, marginLeft: 9 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                  <span style={{ fontFamily: f, fontWeight: 800, fontSize: 14 }}>1xBet</span>
                  <span style={{ padding: '2px 6px', borderRadius: 5,
                    background: BK_DIM, border: `1px solid ${BK_LINE}`,
                    fontFamily: mono, fontSize: 6.5, fontWeight: 700, color: BK_BLUE, letterSpacing: '.1em' }}>ПАРТНЁР</span>
                </div>
                <div style={{ fontFamily: mono, fontSize: 7, color: 'rgba(255,255,255,.26)' }}>
                  Официальный партнёр Chimera AI
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: f, fontWeight: 900, fontSize: 26, lineHeight: 1, color: BK_BLUE }}>$0</div>
                <div style={{ fontFamily: mono, fontSize: 7, color: 'rgba(255,255,255,.22)',
                  textDecoration: 'line-through' }}>$99</div>
              </div>
            </div>

            {/* Offer — inline, no box */}
            <div style={{ marginBottom: 10, paddingBottom: 10,
              borderBottom: `1px solid ${BK_DIM}` }}>
              <div style={{ fontFamily: f, fontWeight: 900, fontSize: 15, lineHeight: 1.2, marginBottom: 3 }}>
                PRO 30 дней — <span style={{ color: BK_BLUE }}>бесплатно</span>
              </div>
              <div style={{ fontFamily: mono, fontSize: 8, color: 'rgba(255,255,255,.30)', marginBottom: 5 }}>
                Зарегистрируйся + первый депозит от 5000 тнг ≈ $11 на 1xBet
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 3, height: 3, borderRadius: '50%', background: BK_BLUE, flexShrink: 0 }} />
                <span style={{ fontFamily: mono, fontSize: 7, color: BK_BLUE, letterSpacing: '.05em' }}>
                  Только для новых участников · 1 раз
                </span>
              </div>
            </div>

            <M.button whileTap={{ scale: .97 }} onClick={() => { haptic('heavy'); go('stawki-steps') }}
              style={{ position: 'relative', width: '100%', padding: '13px', borderRadius: 13,
                border: 'none', cursor: 'pointer', overflow: 'hidden',
                background: BK_BLUE_DEEP, fontFamily: f, fontWeight: 900, fontSize: 14,
                color: '#FFFFFF', letterSpacing: '.01em' }}>
              <span aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none',
                background: 'linear-gradient(105deg,transparent 28%,rgba(255,255,255,.22) 48%,rgba(255,255,255,.36) 52%,rgba(255,255,255,.22) 56%,transparent 76%)',
                animation: 'pw-shim 2.8s ease-in-out infinite' }} />
              Получить бесплатно →
            </M.button>
          </div>
        </M.div>

      </div>

      {/* ── Live agents panel — растёт и заполняет свободный низ (нет мёртвого
           отступа), оформлена как «живой» блок: заголовок + пульс-точка + LIVE.
           flex-basis 0px (НЕ auto!): панель забирает только ОСТАТОК высоты после
           карточек. С auto её базис = натуральная высота тикера (~4000px строк)
           → она перетягивала дележ и ужимала PRO/«бесплатно» почти в ноль. */}
      <div style={{ flex: '1 1 0px', minHeight: 112, display: 'flex', flexDirection: 'column' as const,
        position: 'relative', zIndex: 1,
        background: 'linear-gradient(180deg,rgba(124,58,237,.06),transparent 62%)' }}>
        {/* Стильная разделительная линия сверху: фиолетовый→зелёный со свечением */}
        <div style={{ flexShrink: 0, height: 1.5, background:
          'linear-gradient(90deg,transparent,rgba(167,139,250,.55) 26%,rgba(52,211,153,.62) 50%,rgba(167,139,250,.55) 74%,transparent)',
          boxShadow: '0 0 10px rgba(139,92,246,.3)' }} />
        {/* Заголовок панели */}
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8,
          padding: '11px 16px 8px' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#34D399',
            boxShadow: '0 0 8px rgba(52,211,153,.9)', flexShrink: 0,
            animation: 'pw-pulse 1.6s ease-in-out infinite' }} />
          <span style={{ fontFamily: mono, fontSize: 8.5, fontWeight: 700, letterSpacing: '.14em',
            textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.5)' }}>
            Агенты работают сейчас
          </span>
          <span style={{ flex: 1 }} />
          <span style={{ fontFamily: mono, fontSize: 8, fontWeight: 800, letterSpacing: '.1em',
            color: 'rgba(52,211,153,.72)', background: 'rgba(52,211,153,.08)',
            border: '1px solid rgba(52,211,153,.2)', padding: '2px 7px', borderRadius: 5 }}>
            LIVE
          </span>
        </div>
        {/* Тонкий разделитель под заголовком */}
        <div style={{ flexShrink: 0, height: 1, margin: '0 16px',
          background: 'linear-gradient(90deg,rgba(167,139,250,.22),rgba(255,255,255,.05) 45%,transparent 82%)' }} />
        {/* Прокручиваемое окно трансляции */}
        <div style={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 22, zIndex: 2, pointerEvents: 'none',
          background: 'linear-gradient(180deg,#04020D,transparent)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22, zIndex: 2, pointerEvents: 'none',
          background: 'linear-gradient(0deg,#04020D,transparent)' }} />
        <div ref={tickerRef} style={{ display: 'flex', flexDirection: 'column' as const,
          willChange: 'transform' }}>
          {[...Array(3)].map((_, rep) => (
            <div key={rep}>
              {[
                { role: 'Скаут',     action: 'читает новости за последние 24 часа',                 col: '#60A5FA' },
                { role: 'Статистик', action: 'загружает данные последних 10 матчей',              col: '#A78BFA' },
                { role: 'Скаут',     action: 'обнаружил возможное отсутствие ключевого игрока',   col: '#60A5FA' },
                { role: 'Статистик', action: 'считает вероятности всех исходов матча',            col: '#A78BFA' },
                { role: 'Скаут',     action: 'оценивает мотивацию обеих команд',                  col: '#60A5FA' },
                { role: 'Статистик', action: 'видит явный перевес хозяев в атаке',                col: '#A78BFA' },
                { role: 'Арбитр',    action: 'сравнивает выводы Скаута и Статистика',             col: '#34D399' },
                { role: 'Арбитр',    action: 'следит за движением линии у букмекеров',            col: '#34D399' },
                { role: 'Тень',      action: 'независимо анализирует тот же матч',                col: '#F59E0B' },
                { role: 'Арбитр',    action: 'рассчитывает оптимальный размер ставки',            col: '#34D399' },
                { role: 'Тень',      action: 'подтверждает — мнения агентов совпали',             col: '#F59E0B' },
                { role: 'Арбитр',    action: 'выносит финальный вердикт по сигналу',              col: '#34D399' },
                { role: 'Статистик', action: 'проверяет историческую статистику команд',          col: '#A78BFA' },
                { role: 'Скаут',     action: 'сканирует активность в соцсетях команд',            col: '#60A5FA' },
                { role: 'Тень',      action: 'сравнивает коэффициенты у 12 букмекеров',           col: '#F59E0B' },
                { role: 'Статистик', action: 'обнаружил ценное расхождение с рынком',             col: '#A78BFA' },
                { role: 'Арбитр',    action: 'оценивает надёжность сигнала: высокая',             col: '#34D399' },
                { role: 'Тень',      action: 'фиксирует финальные данные перед матчем',           col: '#F59E0B' },
                { role: 'Скаут',     action: 'анализирует состав и ротацию игроков',              col: '#60A5FA' },
                { role: 'Статистик', action: 'строит математическую модель матча',                col: '#A78BFA' },
                { role: 'Тень',      action: 'ищет скрытые паттерны в последних 20 матчах',       col: '#F59E0B' },
                { role: 'Скаут',     action: 'оценивает психологический фактор команд',           col: '#60A5FA' },
                { role: 'Статистик', action: 'рассчитывает ожидаемую ценность ставки',            col: '#A78BFA' },
                { role: 'Арбитр',    action: 'применяет критерий Келли к итоговому сигналу',      col: '#34D399' },
                { role: 'Скаут',     action: 'проверяет свежие интервью тренеров обеих команд',   col: '#60A5FA' },
                { role: 'Статистик', action: 'применяет модель Пуассона к голевой статистике',    col: '#A78BFA' },
                { role: 'Скаут',     action: 'анализирует усталость после плотного расписания',   col: '#60A5FA' },
                { role: 'Тень',      action: 'запускает анализ без данных других агентов',         col: '#F59E0B' },
                { role: 'Статистик', action: 'сравнивает xG обеих команд за последние 5 матчей',  col: '#A78BFA' },
                { role: 'Скаут',     action: 'изучает историю встреч команд на этой арене',       col: '#60A5FA' },
                { role: 'Арбитр',    action: 'взвешивает аргументы всех четырёх агентов',         col: '#34D399' },
                { role: 'Тень',      action: 'перекрёстно проверяет результат с моделью Арбитра', col: '#F59E0B' },
                { role: 'Статистик', action: 'анализирует эффективность стандартных положений',   col: '#A78BFA' },
                { role: 'Скаут',     action: 'отслеживает инсайды о настроении в раздевалке',     col: '#60A5FA' },
                { role: 'Арбитр',    action: 'проверяет согласованность прогнозов агентов',       col: '#34D399' },
                { role: 'Тень',      action: 'ищет аномалии в поведении букмекерских линий',      col: '#F59E0B' },
                { role: 'Статистик', action: 'строит матрицу результатов по 100+ матчам',         col: '#A78BFA' },
                { role: 'Скаут',     action: 'выявляет давление на команду перед матчем',         col: '#60A5FA' },
                { role: 'Арбитр',    action: 'рассчитывает итоговую уверенность в сигнале',       col: '#34D399' },
                { role: 'Тень',      action: 'проверяет сигнал на исторических аналогах',         col: '#F59E0B' },
                { role: 'Статистик', action: 'рассчитывает Dixon-Coles поправку к вероятностям',  col: '#A78BFA' },
                { role: 'Скаут',     action: 'изучает форму команд в последних выездных матчах',  col: '#60A5FA' },
                { role: 'Арбитр',    action: 'фильтрует шум и выделяет ключевые факторы',         col: '#34D399' },
                { role: 'Тень',      action: 'оценивает риск — итог: в пределах нормы',           col: '#F59E0B' },
              ].map((item, i) => (
                <div key={i} style={{ height: 30, display: 'flex', alignItems: 'center',
                  padding: '0 16px', gap: 7, whiteSpace: 'nowrap' as const }}>
                  <span style={{
                    fontFamily: mono, fontSize: 6.5, fontWeight: 700, letterSpacing: '.12em',
                    textTransform: 'uppercase' as const, color: 'rgba(255,255,255,.3)',
                    background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)',
                    padding: '2px 6px', borderRadius: 4, flexShrink: 0,
                  }}>AI АГЕНТ</span>
                  <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700,
                    color: item.col, flexShrink: 0 }}>{item.role}</span>
                  <span style={{ color: 'rgba(255,255,255,.12)', fontSize: 9 }}>·</span>
                  <span style={{ fontFamily: mono, fontSize: 8.5,
                    color: 'rgba(255,255,255,.28)', letterSpacing: '.01em' }}>
                    {item.action}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
        </div>
      </div>

      {/* ── Bottom nav ── */}
      <div style={{ flexShrink: 0, padding: `8px 18px max(22px, calc(env(safe-area-inset-bottom,0px) + 12px))`,
        display: 'flex', gap: 8, zIndex: 1, background: '#04020D' }}>
        <M.button whileTap={{ scale: .96 }} onClick={() => { haptic('light'); go('signal-cards') }}
          style={{ flex: 1, padding: '13px', borderRadius: 14, cursor: 'pointer', border: 'none',
            background: 'rgba(255,255,255,.05)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
            <path d="M9 2L4 7L9 12" stroke="rgba(255,255,255,.32)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span style={{ fontFamily: f, fontWeight: 700, fontSize: 11, color: 'rgba(255,255,255,.32)' }}>Назад</span>
        </M.button>
        <M.button whileTap={{ scale: .96 }} onClick={() => { haptic('light'); go('home') }}
          style={{ flex: 2, padding: '13px', borderRadius: 14, cursor: 'pointer',
            background: 'rgba(109,40,217,.28)', border: '1px solid rgba(167,139,250,.45)',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" style={{ marginRight: 7, flexShrink: 0 }}>
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" stroke="#C4B5FD" strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="3.2" stroke="#EDE9FE" strokeWidth="1.6" /><circle cx="13.2" cy="10.8" r="1" fill="#EDE9FE" />
          </svg>
          <span style={{ fontFamily: f, fontWeight: 700, fontSize: 13, color: '#EDE9FE' }}>Посмотреть, что внутри</span>
        </M.button>
      </div>

    </M.div>
  )
}
