import { create } from 'zustand'
import { persistGetLocal, persistSet, persistLoadCloud } from '../persist'

export type Screen =
  | 'splash'
  | 'cover'
  | 'stake-select'
  | 'card-reveal'
  | 'signal-cards'
  | 'paywall'
  | 'verify'
  | 'stawki-steps'
  | 'home'
  | 'home-signals'
  | 'home-express'
  | 'home-totals'
  | 'home-week'
  | 'home-favorites'
  | 'profile'
  | 'support'
  | 'support-chat'

interface FunnelState {
  screen: Screen
  stake: number
  favorites: string[]
  isPro: boolean
  proDaysLeft: number
  proPlan: string           // full | bk_free | trial | admin | free
  proUntil: string | null   // «YYYY-MM-DD» окончание подписки
  cardOpen: boolean
  funnelSignalIdx: number | null
  viewedCardIds: string[]
  expandedCardIds: string[]
  go: (s: Screen) => void
  setStake: (v: number) => void
  addFavorite: (id: string) => void
  removeFavorite: (id: string) => void
  isFavorite: (id: string) => boolean
  setPro: (v: boolean) => void
  setProDaysLeft: (v: number) => void
  setProInfo: (plan: string, until: string | null) => void
  setCardOpen: (v: boolean) => void
  setFunnelSignalIdx: (i: number | null) => void
  markViewed: (id: string) => void
  expandCard: (id: string) => void
}

const DEV_PRO_KEY = 'chimera_dev_pro'

// 13.12.2026: короткий онбординг — обложка → сразу бесплатная ставка.
// Экраны «выбор суммы» (stake-select) и «прошлые матчи» (card-reveal) НЕ удалены,
// просто пропускаются. Вернуть старый путь: поставить false.
export const SHORT_ONBOARDING = true

// Персист «открытых» карточек в списке между запусками: юзер открыл карту →
// закрыл приложение → снова открыл → карта всё ещё помечена «открыто»
// (кнопка «Смотреть», а не «Открыть»), заново открывать не нужно.
const LS_VIEWED   = 'chimera_viewed_cards'
const LS_EXPANDED = 'chimera_expanded_cards'
function readIds(key: string): string[] {
  try { const v = persistGetLocal(key); return v ? JSON.parse(v) : [] } catch { return [] }
}
function writeIds(key: string, ids: string[]) {
  persistSet(key, JSON.stringify(ids.slice(-80)))
}

export const useFunnel = create<FunnelState>((set, get) => ({
  screen: 'splash',
  stake: 100,
  favorites: readIds('chimera_favs'),
  isPro: localStorage.getItem(DEV_PRO_KEY) === '1',
  proDaysLeft: 7,
  proPlan: 'full',
  proUntil: null,
  cardOpen: false,
  funnelSignalIdx: null,
  viewedCardIds: readIds(LS_VIEWED),
  expandedCardIds: readIds(LS_EXPANDED),
  go: (screen) => set(s => {
    // Pro никогда не попадает в онбординг-воронку — любой переход туда
    // (включая кнопку «назад» с главного экрана) уводит на home.
    // paywall не блокируем: Pro может открыть его для продления.
    const FUNNEL: Screen[] = ['cover', 'stake-select', 'card-reveal',
                              'signal-cards', 'verify', 'stawki-steps']
    if (s.isPro && FUNNEL.includes(screen)) return { screen: 'home' as Screen }
    return { screen }
  }),
  setStake: (stake) => set({ stake }),
  addFavorite: (id) => set(s => { const r = s.favorites.includes(id) ? s.favorites : [...s.favorites, id]; writeIds('chimera_favs', r); return { favorites: r } }),
  removeFavorite: (id) => set(s => { const r = s.favorites.filter(f => f !== id); writeIds('chimera_favs', r); return { favorites: r } }),
  isFavorite: (id) => get().favorites.includes(id),
  setPro: (isPro) => { localStorage.setItem(DEV_PRO_KEY, isPro ? '1' : '0'); set({ isPro }) },
  setProDaysLeft: (proDaysLeft) => set({ proDaysLeft }),
  setProInfo: (proPlan, proUntil) => set({ proPlan, proUntil }),
  setCardOpen: (cardOpen) => set({ cardOpen }),
  setFunnelSignalIdx: (funnelSignalIdx) => set({ funnelSignalIdx }),
  markViewed: (id) => set(s => {
    if (s.viewedCardIds.includes(id)) return s
    const next = [...s.viewedCardIds, id]; writeIds(LS_VIEWED, next)
    return { viewedCardIds: next }
  }),
  expandCard: (id) => set(s => {
    if (s.expandedCardIds.includes(id)) return s
    const next = [...s.expandedCardIds, id]; writeIds(LS_EXPANDED, next)
    return { expandedCardIds: next }
  }),
}))

// На старте догружаем «открытые» карточки из Telegram CloudStorage (localStorage
// Telegram при закрытии мог вычистить) и вливаем в стор — карточки остаются
// помеченными «открыто» после перезапуска.
export function hydrateOpenedFromCloud() {
  persistLoadCloud([LS_VIEWED, LS_EXPANDED], (data) => {
    try {
      const v: string[] = data[LS_VIEWED]   ? JSON.parse(data[LS_VIEWED])   : []
      const e: string[] = data[LS_EXPANDED] ? JSON.parse(data[LS_EXPANDED]) : []
      if (!v.length && !e.length) return
      useFunnel.setState(s => {
        const viewed   = Array.from(new Set([...s.viewedCardIds, ...v]))
        const expanded = Array.from(new Set([...s.expandedCardIds, ...e]))
        // Зеркалим обратно в localStorage, чтобы дальше читалось синхронно
        try { localStorage.setItem(LS_VIEWED, JSON.stringify(viewed.slice(-80))) } catch { /* ignore */ }
        try { localStorage.setItem(LS_EXPANDED, JSON.stringify(expanded.slice(-80))) } catch { /* ignore */ }
        return { viewedCardIds: viewed, expandedCardIds: expanded }
      })
    } catch { /* ignore */ }
  })
}
