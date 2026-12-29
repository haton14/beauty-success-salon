// KV 内の料金保存キー（既存 NOTICE namespace を共用）。
export const PRICES_KEY = 'prices:current'
export const PRICES_HISTORY_KEY = 'prices:history'
export const PRICES_HISTORY_LIMIT = 50

// 入力ミス（0円や桁違い）を防ぐための許容金額レンジ（税込・円）。
export const PRICE_MIN = 100
export const PRICE_MAX = 999_999

export type PriceCategoryId = 'cut' | 'color' | 'straight' | 'perm' | 'head_spa' | 'kimono' | 'eyelash'

export type PriceItemDefinition = {
  readonly id: PriceId
  readonly category: PriceCategoryId
  readonly name: string
  readonly shortLabel?: string
  readonly defaultPrice: number
  readonly from?: boolean
  readonly note?: string
  readonly adminHint?: string
}

export type PriceCategoryDefinition = {
  readonly id: PriceCategoryId
  readonly title: string
  readonly note?: string
}

export const PRICE_CATEGORIES: readonly PriceCategoryDefinition[] = [
  { id: 'cut', title: 'カット' },
  { id: 'color', title: 'カラー', note: '※上記料金はシャンプー・ブロー込み' },
  { id: 'straight', title: 'ストレート', note: '※上記料金はカット・シャンプー・ブロー込み' },
  { id: 'perm', title: 'パーマ', note: '※上記料金はカット・シャンプー・ブロー込み' },
  { id: 'head_spa', title: 'ヘッドスパ', note: '※ドライヘッドスパは女性限定・完全個室' },
  { id: 'kimono', title: 'ヘアセット・着付け' },
  { id: 'eyelash', title: 'まつ毛パーマ' },
] as const

export const PRICE_CATALOG = [
  // カット
  { id: 'cut.normal', category: 'cut', name: 'カット', defaultPrice: 5500, note: '（シャンプー・ブロー込）' },
  { id: 'cut.child', category: 'cut', name: '幼児カット', defaultPrice: 2500 },
  { id: 'cut.student', category: 'cut', name: '小中高校生', defaultPrice: 3960, note: '（シャンプー・ブロー込）' },
  { id: 'cut.bangs', category: 'cut', name: '前髪カット', defaultPrice: 1100 },
  { id: 'cut.eyebrow', category: 'cut', name: '眉カット', defaultPrice: 550 },

  // カラー
  { id: 'color.with_cut', category: 'color', name: 'カラー＋カット', defaultPrice: 9900, from: true },
  { id: 'color.only', category: 'color', name: 'カラーのみ（全体）', defaultPrice: 7700, from: true },
  { id: 'color.manicure_with_cut', category: 'color', name: 'マニキア＋カット', defaultPrice: 9900, from: true },
  { id: 'color.manicure_only', category: 'color', name: 'マニキアのみ', defaultPrice: 7700, from: true },
  { id: 'color.henna_with_cut', category: 'color', name: 'ヘナ＋カット', defaultPrice: 9900, from: true },
  { id: 'color.henna_only', category: 'color', name: 'ヘナのみ', defaultPrice: 7700, from: true },

  // ストレート（sins 酸性ストレート）
  {
    id: 'sins.short',
    category: 'straight',
    name: 'sins 酸性ストレート（ショート）',
    shortLabel: 'ショート',
    defaultPrice: 19800,
    from: true,
  },
  {
    id: 'sins.medium',
    category: 'straight',
    name: 'sins 酸性ストレート（ミディアム）',
    shortLabel: 'ミディアム',
    defaultPrice: 22000,
    from: true,
  },
  {
    id: 'sins.long',
    category: 'straight',
    name: 'sins 酸性ストレート（ロング）',
    shortLabel: 'ロング',
    defaultPrice: 24200,
    from: true,
  },

  // パーマ
  { id: 'perm.normal', category: 'perm', name: 'パーマ', defaultPrice: 9900, from: true },
  { id: 'perm.air', category: 'perm', name: 'エアパーマ', defaultPrice: 13200 },
  { id: 'perm.twist', category: 'perm', name: 'ツイストパーマ', defaultPrice: 11000 },
  { id: 'perm.spiral', category: 'perm', name: 'スパイラルパーマ', defaultPrice: 11000 },
  { id: 'perm.twist_spiral', category: 'perm', name: 'ツイストスパイラルパーマ', defaultPrice: 11000 },

  // ヘッドスパ
  { id: 'spa.dry_30', category: 'head_spa', name: 'ドライヘッドスパ (30分)', defaultPrice: 3000 },
  { id: 'spa.dry_60', category: 'head_spa', name: 'ドライヘッドスパ (60分)', defaultPrice: 6000 },
  { id: 'spa.water_15', category: 'head_spa', name: '水のヘッドスパ (15分)', defaultPrice: 2750, from: true },

  // ヘアセット・着付け
  { id: 'kimono.hair_set', category: 'kimono', name: 'ヘアセット', defaultPrice: 5500 },
  { id: 'kimono.makeup', category: 'kimono', name: 'メイク', defaultPrice: 2200 },
  { id: 'kimono.furisode', category: 'kimono', name: '着付け（振袖）', defaultPrice: 11000 },
  { id: 'kimono.tomesode', category: 'kimono', name: '着付け（留袖、訪問着、袴）', defaultPrice: 8800 },
  { id: 'kimono.seijinshiki', category: 'kimono', name: '成人式(振袖着付け、ヘアセット、メイク)', defaultPrice: 22000 },
  {
    id: 'kimono.shichigosan_hair',
    category: 'kimono',
    name: '七五三（ヘアセット）',
    defaultPrice: 5500,
    adminHint: '※七五三の3項目の合計がトップページに表示されます',
  },
  { id: 'kimono.shichigosan_dressing', category: 'kimono', name: '七五三（着付け）', defaultPrice: 5500 },
  { id: 'kimono.shichigosan_makeup', category: 'kimono', name: '七五三（メイク）', defaultPrice: 2200 },
  { id: 'kimono.yukata', category: 'kimono', name: '浴衣（着付け、ヘアセット）', defaultPrice: 7700 },

  // まつ毛パーマ
  { id: 'eyelash.perm', category: 'eyelash', name: 'まつ毛パーマ', defaultPrice: 2200 },
] as const

export type PriceId = (typeof PRICE_CATALOG)[number]['id']

export type PriceMap = Record<PriceId, number>

export type PriceChangeItem = {
  id: PriceId
  before: number
  after: number
}

export type PriceHistoryEntry = {
  at: string
  email: string | null
  changes: PriceChangeItem[]
  previousPrices: PriceMap
}

export type PriceFormParseResult =
  | { ok: true; nextPrices: PriceMap; changes: PriceChangeItem[] }
  | { ok: false; errors: Partial<Record<PriceId, string>>; rawValues: Record<PriceId, string> }

// 項目IDから定義を引くルックアップマップ。
export const PRICE_ITEM_BY_ID: Record<PriceId, PriceItemDefinition> = Object.fromEntries(
  PRICE_CATALOG.map((item) => [item.id, item])
) as Record<PriceId, PriceItemDefinition>

// コード内のデフォルト価格マップ（KV未設定・障害時のフォールバック兼用）。
export const DEFAULT_PRICES: PriceMap = Object.fromEntries(
  PRICE_CATALOG.map((item) => [item.id, item.defaultPrice])
) as PriceMap

/** カテゴリに属する料金項目一覧を返す。 */
export const getPriceItemsByCategory = (category: PriceCategoryId): readonly PriceItemDefinition[] =>
  PRICE_CATALOG.filter((item) => item.category === category)

/** 数値が有効な価格か判定する。 */
export const isValidPriceAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= PRICE_MIN && value <= PRICE_MAX

/** 任意のJSON値をデフォルト価格へ安全にマージする。不正な値・未知のキーは無視する。 */
export const mergeWithDefaultPrices = (value: unknown): PriceMap => {
  const merged: PriceMap = { ...DEFAULT_PRICES }
  if (typeof value !== 'object' || value === null) return merged
  const record = value as Record<string, unknown>
  for (const item of PRICE_CATALOG) {
    const candidate = record[item.id]
    if (isValidPriceAmount(candidate)) {
      merged[item.id] = candidate
    }
  }
  return merged
}

/** 金額を日本円表記へ整形する。 */
export const formatYen = (
  amount: number,
  options?: { from?: boolean; suffix?: string; style?: 'yen-sign' | 'en' }
): string => {
  const formatted = amount.toLocaleString('en-US')
  const base = options?.style === 'en' ? `${formatted}円` : `¥${formatted}`
  const withFrom = options?.from ? `${base}〜` : base
  return options?.suffix ? `${withFrom}${options.suffix}` : withFrom
}

/** マスター定義の「〜」有無を踏まえて項目の表示価格を整形する。 */
export const formatCatalogPrice = (
  prices: PriceMap,
  id: PriceId,
  options?: { from?: boolean; suffix?: string; style?: 'yen-sign' | 'en' }
): string => {
  const item = PRICE_ITEM_BY_ID[id]
  return formatYen(prices[id], {
    from: options?.from ?? item.from,
    suffix: options?.suffix,
    style: options?.style,
  })
}

/** 七五三の3点セット（ヘアセット・着付け・メイク）の合計額を返す。 */
export const getShichigosanTotal = (prices: PriceMap): number =>
  prices['kimono.shichigosan_hair'] + prices['kimono.shichigosan_dressing'] + prices['kimono.shichigosan_makeup']

/** sins 酸性ストレートの3サイズ分の表示データを返す。 */
export const getSinsPriceItems = (prices: PriceMap): ReadonlyArray<{ label: string; price: string }> => [
  { label: 'ショート', price: formatCatalogPrice(prices, 'sins.short') },
  { label: 'ミディアム', price: formatCatalogPrice(prices, 'sins.medium') },
  { label: 'ロング', price: formatCatalogPrice(prices, 'sins.long') },
]

/** Context から価格マップを安全に取り出す（テスト等で未設定ならデフォルトを返す）。 */
export const getPricesFromContext = (c: { get?: (key: 'prices') => PriceMap | undefined } | undefined): PriceMap => {
  if (!c || typeof c.get !== 'function') return DEFAULT_PRICES
  return c.get('prices') ?? DEFAULT_PRICES
}

/** フォームのフィールド名（price:<id>）を返す。 */
export const priceFieldName = (id: PriceId): string => `price:${id}`

/**
 * 全角数字・カンマ・円記号・空白・末尾チルダを取り除いて半角数字文字列へ正規化する。
 * 高齢者の方が「３，９６０」や「¥3,960」と入力しても受け入れられるようにする。
 */
export const normalizePriceInput = (raw: string): string =>
  raw
    .trim()
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\s,，¥￥円〜~]/g, '')

/** 単一金額入力の検証。 */
export const parsePriceInput = (raw: string): { ok: true; value: number } | { ok: false; error: string } => {
  const normalized = normalizePriceInput(raw)
  if (!normalized) {
    return { ok: false, error: '金額を入力してください。' }
  }
  if (!/^\d+$/.test(normalized)) {
    return { ok: false, error: '数字のみで入力してください（例: 3960）。' }
  }
  const value = Number(normalized)
  if (!isValidPriceAmount(value)) {
    return {
      ok: false,
      error: `${PRICE_MIN.toLocaleString('en-US')}円〜${PRICE_MAX.toLocaleString('en-US')}円の範囲で入力してください。`,
    }
  }
  return { ok: true, value }
}

/** 2つの価格マップの差分をカタログ順で返す。 */
export const computePriceChanges = (before: PriceMap, after: PriceMap): PriceChangeItem[] => {
  const changes: PriceChangeItem[] = []
  for (const item of PRICE_CATALOG) {
    if (before[item.id] !== after[item.id]) {
      changes.push({ id: item.id, before: before[item.id], after: after[item.id] })
    }
  }
  return changes
}

/** 料金編集フォーム全体を検証し、更新後マップと変更差分を返す。 */
export const parsePricesForm = (form: FormData, currentPrices: PriceMap): PriceFormParseResult => {
  const nextPrices: PriceMap = { ...currentPrices }
  const errors: Partial<Record<PriceId, string>> = {}
  const rawValues = {} as Record<PriceId, string>
  let hasError = false

  for (const item of PRICE_CATALOG) {
    const entry = form.get(priceFieldName(item.id))
    const raw = typeof entry === 'string' ? entry : String(currentPrices[item.id])
    rawValues[item.id] = raw

    const parsed = parsePriceInput(raw)
    if (!parsed.ok) {
      errors[item.id] = parsed.error
      hasError = true
    } else {
      nextPrices[item.id] = parsed.value
    }
  }

  if (hasError) {
    return { ok: false, errors, rawValues }
  }

  return {
    ok: true,
    nextPrices,
    changes: computePriceChanges(currentPrices, nextPrices),
  }
}

const isPriceId = (value: unknown): value is PriceId =>
  typeof value === 'string' && Object.hasOwn(PRICE_ITEM_BY_ID, value)

const isPriceChangeItem = (value: unknown): value is PriceChangeItem => {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return isPriceId(item.id) && isValidPriceAmount(item.before) && isValidPriceAmount(item.after)
}

const isPriceHistoryEntry = (value: unknown): value is PriceHistoryEntry => {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.at === 'string' &&
    (typeof entry.email === 'string' || entry.email === null) &&
    Array.isArray(entry.changes) &&
    entry.changes.every(isPriceChangeItem) &&
    typeof entry.previousPrices === 'object' &&
    entry.previousPrices !== null
  )
}

/** KV から保存済み料金マップを読む（未設定・KV未接続・型不正時はデフォルトを返す）。 */
export const getStoredPrices = async (kv: KVNamespace | undefined): Promise<PriceMap> => {
  if (!kv) return DEFAULT_PRICES
  const value: unknown = await kv.get(PRICES_KEY, 'json')
  return mergeWithDefaultPrices(value)
}

/** KV に料金マップを保存する。 */
export const saveStoredPrices = async (kv: KVNamespace, prices: PriceMap): Promise<void> => {
  await kv.put(PRICES_KEY, JSON.stringify(prices))
}

/** KV から料金変更履歴を読む（新しい順）。不正な要素は除外する。 */
export const getPriceHistory = async (kv: KVNamespace | undefined): Promise<PriceHistoryEntry[]> => {
  if (!kv) return []
  const value: unknown = await kv.get(PRICES_HISTORY_KEY, 'json')
  if (!Array.isArray(value)) return []
  return value.filter(isPriceHistoryEntry).map((entry) => ({
    ...entry,
    previousPrices: mergeWithDefaultPrices(entry.previousPrices),
  }))
}

/** 料金変更履歴を追記する（最新50件を保持）。 */
export const appendPriceHistory = async (
  kv: KVNamespace,
  input: { email: string | null; changes: PriceChangeItem[]; previousPrices: PriceMap },
  now: Date = new Date()
): Promise<void> => {
  const history = await getPriceHistory(kv)
  const entry: PriceHistoryEntry = {
    at: now.toISOString(),
    email: input.email,
    changes: input.changes,
    previousPrices: input.previousPrices,
  }
  await kv.put(PRICES_HISTORY_KEY, JSON.stringify([entry, ...history].slice(0, PRICES_HISTORY_LIMIT)))
}

/** ISO日時を日本時間の見やすい表記（例: 2026/12/17 21:30）へ整形する。 */
export const formatJstDateTime = (iso: string): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000)
  const y = jst.getUTCFullYear()
  const m = String(jst.getUTCMonth() + 1).padStart(2, '0')
  const d = String(jst.getUTCDate()).padStart(2, '0')
  const hh = String(jst.getUTCHours()).padStart(2, '0')
  const mm = String(jst.getUTCMinutes()).padStart(2, '0')
  return `${y}/${m}/${d} ${hh}:${mm}`
}
