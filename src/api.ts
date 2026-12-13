let BASE = ''
let LIVE = ''  // живой API (cloudflare-туннель) — для POST и персональных данных

// 11.09.2026: в Telegram WebView запрос, отправленный перед уходом в фон, может
// висеть вечно (сокет уснул вместе с приложением) — тогда экран оставался
// пустым до перезахода. Любой наш fetch теперь обрывается по таймауту и даёт
// честную ошибку, которую вызывающий код умеет пережить (кэш не стирается).
function tfetch(url: string, init?: RequestInit, ms = 9000): Promise<Response> {
  const ac = new AbortController()
  const t = setTimeout(() => ac.abort(), ms)
  return fetch(url, { ...(init || {}), signal: ac.signal }).finally(() => clearTimeout(t))
}

async function resolveBase(): Promise<void> {
  // Always fetch api-config.json first — server updates it automatically on each tunnel restart
  try {
    const r = await tfetch(`${import.meta.env.BASE_URL}api-config.json`, { cache: 'no-store' }, 6000)
    if (r.ok) {
      const cfg = await r.json()
      if (cfg.apiUrl) { BASE = cfg.apiUrl }
    }
  } catch { /* ignore */ }
  if (!BASE) BASE = import.meta.env.VITE_API_URL ?? ''

  // apiUrl может указывать на СТАТИЧЕСКИЕ снапшоты (gh-pages) — они не
  // принимают POST и не знают юзера. Для избранного нужен живой сервер:
  // его адрес бот публикует в tunnel-info.json при каждом рестарте туннеля.
  try {
    const r = await tfetch(`${import.meta.env.BASE_URL}tunnel-info.json`, { cache: 'no-store' }, 6000)
    if (r.ok) {
      const cfg = await r.json()
      if (cfg.tunnelUrl) { LIVE = cfg.tunnelUrl }
    }
  } catch { /* ignore */ }
  if (!LIVE) LIVE = BASE
}

const _ready = resolveBase()

function initData(): string {
  // Иногда Telegram отдаёт ПУСТОЙ initData (открытие из кэша/повторный вход) →
  // сервер не опознаёт юзера → избранное «не сохранилось». Кэшируем последний
  // валидный initData в localStorage и переиспользуем, если текущий пуст.
  const live = window.Telegram?.WebApp?.initData ?? ''
  if (live && live.length > 10) {
    try { localStorage.setItem('chimera_init_data', live) } catch { /* ignore */ }
    return live
  }
  try {
    const saved = localStorage.getItem('chimera_init_data')
    if (saved && saved.length > 10) return saved
  } catch { /* ignore */ }
  return live
}

async function get<T>(path: string): Promise<T> {
  await _ready
  // cache:no-store + метка времени: браузер/CDN не имеют права отдать
  // старую (в т.ч. пустую) копию списка сигналов
  const sep = path.includes('?') ? '&' : '?'
  const res = await tfetch(`${BASE}${path}${sep}t=${Date.now()}`, {
    cache: 'no-store',
    headers: {
      'x-init-data': initData(),
      'ngrok-skip-browser-warning': '1',
      'cf-skip-browser-warning': '1',
    },
  })
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`)
  return res.json()
}

async function getLive<T>(path: string): Promise<T> {
  await _ready
  const doFetch = () => tfetch(`${LIVE}${path}`, {
    cache: 'no-store',
    headers: {
      'x-init-data': initData(),
      'ngrok-skip-browser-warning': '1',
      'cf-skip-browser-warning': '1',
    },
  })
  let res = await doFetch().catch(() => null)
  // Туннель мог смениться (рестарт API) → LIVE устарел. Перечитываем адрес и
  // повторяем один раз — иначе открытая сессия висит на мёртвом туннеле.
  if (!res || !res.ok) {
    await resolveBase()
    res = await doFetch()
  }
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`)
  return res.json()
}

async function post<T>(path: string, body: unknown): Promise<T> {
  await _ready
  const payload = JSON.stringify(body)
  const doFetch = () => tfetch(`${LIVE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-init-data': initData(),
      'ngrok-skip-browser-warning': '1',
      'cf-skip-browser-warning': '1',
    },
    body: payload,
  })
  let res = await doFetch().catch(() => null)
  // Смена туннеля / протухший LIVE → перечитываем адрес из tunnel-info.json и
  // повторяем POST. Без этого избранное «сохраняется» лишь локально.
  if (!res || !res.ok) {
    await resolveBase()
    res = await doFetch()
  }
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`)
  return res.json()
}


// Резервный статический снимок на gh-pages. Переживает падение хостинга
// (домен лёг) — снимки в репо остаются последними успешными ответами.
const STATIC_ORIGIN = 'https://gitkit11.github.io/chimera-app'
async function getStatic<T>(path: string): Promise<T> {
  const sep = path.includes('?') ? '&' : '?'
  const res = await tfetch(`${STATIC_ORIGIN}${path}${sep}t=${Date.now()}`, {
    cache: 'no-store',
    headers: { 'ngrok-skip-browser-warning': '1', 'cf-skip-browser-warning': '1' },
  })
  if (!res.ok) throw new Error(`static ${path} → ${res.status}`)
  return res.json()
}

async function getWithLiveFallback<T>(path: string, isEmpty: (v: T) => boolean): Promise<T> {
  // 1) основной домен (api.chimera-ai.tech) — живые данные
  try {
    const v = await get<T>(path)
    if (!isEmpty(v)) return v
  } catch { /* домен недоступен/пусто — пробуем резерв */ }
  // 2) резервный статический снимок (если домен лёг или режется провайдером)
  try {
    const v = await getStatic<T>(path)
    if (!isEmpty(v)) return v
  } catch { /* снимка нет — последний шанс ниже */ }
  // 3) персональный/живой origin (последняя попытка)
  return getLive<T>(path)
}

export interface UserInfo {
  user_id: number
  username: string
  first_name: string
  isPro: boolean
  daysLeft: number
  plan?: string          // full | bk_free | trial | admin | free
  until?: string | null  // дата окончания подписки «YYYY-MM-DD»
}

export interface Signal {
  id: number
  sport: string
  teamA: string
  teamB: string
  league: string
  matchDate: string
  signal: string
  outcome: string
  result: string | null
  isCorrect: number | null
  // PRO only
  odds?: number
  ev?: number
  kelly?: number
  confidence?: number
}

export const api = {
  // Персональные данные — только через живой API (getLive): статический
  // origin отдаёт всем одинаковый снапшот и не знает юзера
  user:    () => getLive<UserInfo>('/api/user'),
  signals: () => get<{ signals: Signal[]; isPro: boolean }>('/api/signals'),
  // Карточки: сначала быстрые статические снапшоты; пусто/ошибка →
  // автоматический перезапрос с живого сервера (снапшоты обновляются раз
  // в 10 мин и CDN-грань может отдать пустую/старую копию)
  botSignals: () => getWithLiveFallback<ApiSignal[]>('/api/signals', v => !v || v.length === 0),
  botExpress: () => getWithLiveFallback<ApiExpress[]>('/api/express', v => !v || v.length === 0),
  botTotals:  () => getWithLiveFallback<ApiSignal[]>('/api/totals', v => !v || v.length === 0),
  botWeek:    () => getWithLiveFallback<ApiSignal | null>('/api/week', v => !v || !(v as any).team1),
  botStats:   () => get<ApiStats>('/api/stats'),
  // Избранное: сервер узнаёт юзера по x-init-data (подпись Telegram WebApp).
  // toggle → бот пришлёт уведомление об исходе матча; botFavorites отдаёт и
  // рассчитанные матчи за последние 12ч (result: win/lose + score)
  // market: рынок, который юзер видел на карточке ('1x2' | 'total'). Без него
  // сервер выводил рынок заново и карточка недели (П1) становилась тоталом.
  toggleFavorite: (sport: string, home: string, away: string, market?: '1x2' | 'total') =>
    post<{ ok: boolean; favorited?: boolean }>('/api/favorite', { sport, home, away, market }),
  // Экспресс в избранное: идентичность — стабильный legsHash (совпадает с
  // express_log), по нему бот пришлёт исход экспресса (все ноги зашли/мимо).
  toggleFavoriteExpress: (legsHash: string, label: string, totalOdds: number,
                          legs: ApiExpress['legs']) =>
    post<{ ok: boolean; favorited?: boolean }>('/api/favorite',
      { type: 'express', legsHash, label, totalOdds, legs }),
  botFavorites: () => getLive<ApiFavorite[]>('/api/favorites'),
  // Воронка: бесплатный сигнал 4-го экрана (банкер дня) + фиксация выбора
  // (бот пришлёт пуш с исходом бесплатной ставки)
  funnelSignal: () => getLive<FunnelSignal>('/api/funnel-signal'),
  funnelPick: (sport: string, home: string, away: string, candidateId?: number | null) =>
    post<{ ok: boolean }>('/api/funnel-pick', { sport, home, away, candidate_id: candidateId ?? null }),
  // Заявка StawkiBet: юзер прислал ID счёта БК → уходит админу с кнопками принять/отклонить
  stawkiRequest: (bkId: string, deposit: boolean) =>
    post<{ ok: boolean; error?: string }>('/api/stawki-request', { bk_id: bkId, deposit }),
  // Аналитика: «юзер дошёл до экрана X» — глубина воронки в админке (/users).
  // Fire-and-forget, ошибки глотаем — на UX не влияет.
  track: (screen: string) =>
    post<{ ok: boolean }>('/api/track', { screen }).catch(() => ({ ok: false })),
  // ИИ-поддержка: вопрос юзера → ответ ИИ (знает проект, доступ, как работает)
  askSupport: (question: string) =>
    post<{ answer: string }>('/api/support', { question }),
  // Экран 3 воронки: РЕАЛЬНЫЕ вчерашние рассчитанные ставки (не макет).
  // Статика (быстро) → если пусто, живой сервер.
  funnelHistory: () =>
    getWithLiveFallback<{ cards: FunnelHistoryCard[] }>('/api/funnel-history',
      v => !v || !v.cards || v.cards.length === 0),
}

export interface FunnelHistoryCard {
  sport: string; tag: string
  home: string; away: string
  rec: string; odds: number; ev: string
  win: boolean
  rarity: 'rare' | 'epic' | 'legend' | 'chimera'
  date: string          // «14 июл · 21:00»
  score: string | null  // «2:1»
}

export interface FunnelSignal {
  id?: number | null
  sport: string; team1: string; team2: string
  prediction: string; pick_team: string; odds: number
  confidence: number; matchTime: string; league: string; isBanker?: boolean
  homeLogo?: string | null; awayLogo?: string | null
  // Бесплатная ставка уже взята этим юзером (одна навсегда) + её исход
  used?: boolean; result?: 'win' | 'lose' | null
}

export interface ApiFavorite {
  sport: string; sportIcon?: string
  team1: string; team2: string
  prediction: string; odds: number | null
  matchTime: string; league: string
  result?: 'win' | 'lose'; score?: string
  homeLogo?: string | null; awayLogo?: string | null
  // Экспресс-избранное
  type?: string; legsHash?: string; label?: string
  totalOdds?: number; legs?: ApiExpress['legs']
}

export interface ApiSignal {
  id: string; sport: string; type: string
  team1: string; team2: string; league: string; matchTime: string
  prediction: string; confidence: number; odds: number; ev: number
  rarity: string; chimera_score: number; isPro?: boolean
  homeLogo?: string | null; awayLogo?: string | null
  agents?: { statistician?: string; scout?: string; arbiter?: string; llama?: string }
  signals_passed?: number; signals_total?: number
  avg_total?: number; avg_total_label?: string
  over_pct?: number; trend?: string; reasoning?: string
  total_line?: number; total_direction?: 'over' | 'under'; prob_over?: number
  isBanker?: boolean       // банкер дня: максимум одна карточка
  minOdds?: number | null  // минимальный кэф своей БК, ниже — не ставить
  lineMove?: number | null // движение линии, >0 = умные деньги за нас
  // Личные встречи пары (кэш H2H на бэке)
  h2h?: { record: string; total: number; avgTotal?: number | null
    matches: { date: string; home: string; away: string; score: string }[] } | null
  // «Разбор» обратной стороны (card_analysis.py)
  analysis?: ApiAnalysis | null
}

export interface ApiAnalysis {
  market: '1x2' | 'total'
  verdict: { pick: string; odds: number | null; p_model: number; p_market: number | null
    edge_pp: number | null; ev: number | null; min_odds: number | null; stake_pct?: number | null
    role?: 'value' | 'rule' | 'rule_low' | 'brick'; note?: string }
  formulas: string[]; insights: string[]; risks: string[]
  strength: {
    elo: { home: number; away: number; gap: number } | null
    xg: { home: number; away: number } | null
    form: { home: FormSummary | null; away: FormSummary | null }
    surface?: string | null; tier?: string | null
    league_base?: Record<string, number> | null
  }
  recent: { home: RecentMatch[]; away: RecentMatch[] }
  h2h: { n: number; home_wins: number; draws: number; away_wins: number; avg_total: number | null } | null
  ai: {
    reasoning: string | null; risk?: string | null; confidence?: number | null; unanimous: boolean
    blind: { p_home: number | null; p_draw: number | null; p_away: number | null; p_over: number | null
      key_factor?: string | null; info_gap?: string | null; questions: { q: string; a: string; src: string }[] } | null
    judge: { verdict: string | null; notes?: string[] | null } | null
    scout: { finding?: string | null; verdict?: string | null; reason?: string | null } | null
  }
  probs: { model: { home: number; draw: number | null; away: number }
    market: { home: number; draw: number | null; away: number } } | null
}
export interface FormSummary { wins: number; draws: number; n: number; avg_total: number | null
  streak: string | null; unbeaten: number; string: string }
export interface RecentMatch { date: string; opp: string; home: boolean; score: string | null; res: 'W' | 'D' | 'L'; total: number | null }

export interface ApiExpress {
  id: string; sport: string; type: string
  legs: { sport: string; team1: string; team2: string; prediction: string; odds: number; color: string; matchTime?: string }[]
  totalOdds: number; confidence: number; rarity: string; isPro?: boolean; why?: string
  legsHash?: string; label?: string
  // 16.09.2026: сервер давно отдаёт ev и hitRate, но в типе их не было —
  // фронт рисовал на карточке заглушку «+??%» вместо настоящего числа.
  ev?: number | null; hitRate?: number
  minOdds?: number | null; sameMatch?: boolean   // 13.12: конструктор одного матча — «ставь от»
}

export interface ApiStats {
  winrate: number; roi: number; total_signals: number; total_wins: number; last_updated: string
  analyzed?: number
}
