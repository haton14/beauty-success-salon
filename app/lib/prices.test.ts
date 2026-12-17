import { describe, expect, it } from 'vitest'
import {
  appendPriceHistory,
  computePriceChanges,
  DEFAULT_PRICES,
  formatCatalogPrice,
  formatJstDateTime,
  formatYen,
  getPriceHistory,
  getShichigosanTotal,
  getSinsPriceItems,
  getStoredPrices,
  mergeWithDefaultPrices,
  normalizePriceInput,
  PRICE_CATALOG,
  PRICE_MAX,
  PRICE_MIN,
  PRICES_HISTORY_KEY,
  PRICES_HISTORY_LIMIT,
  PRICES_KEY,
  parsePriceInput,
  parsePricesForm,
  priceFieldName,
  saveStoredPrices,
} from './prices'

const createMockKv = (initial: Record<string, unknown> = {}): KVNamespace => {
  const store = new Map<string, string>(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]))
  return {
    get: async (key: string, type?: string) => {
      const raw = store.get(key)
      if (raw === undefined) return null
      return type === 'json' ? JSON.parse(raw) : raw
    },
    put: async (key: string, value: string) => {
      store.set(key, value)
    },
  } as unknown as KVNamespace
}

describe('価格フォーマットと集計', () => {
  it('formatYen はデフォルトで ¥ とカンマ区切りに整形する', () => {
    expect(formatYen(5500)).toBe('¥5,500')
    expect(formatYen(9900, { from: true })).toBe('¥9,900〜')
    expect(formatYen(2750, { suffix: '（税込）' })).toBe('¥2,750（税込）')
    expect(formatYen(22000, { style: 'en' })).toBe('22,000円')
  })

  it('formatCatalogPrice はマスター定義の「〜」有無を反映する', () => {
    expect(formatCatalogPrice(DEFAULT_PRICES, 'cut.normal')).toBe('¥5,500')
    expect(formatCatalogPrice(DEFAULT_PRICES, 'color.with_cut')).toBe('¥9,900〜')
    expect(formatCatalogPrice(DEFAULT_PRICES, 'spa.water_15')).toBe('¥2,750〜')
    expect(formatCatalogPrice(DEFAULT_PRICES, 'spa.water_15', { from: false, suffix: '（税込）' })).toBe(
      '¥2,750（税込）'
    )
  })

  it('七五三の3点セット合計を自動計算する', () => {
    expect(getShichigosanTotal(DEFAULT_PRICES)).toBe(13200)
    const updated = { ...DEFAULT_PRICES, 'kimono.shichigosan_hair': 6000 }
    expect(getShichigosanTotal(updated)).toBe(13700)
  })

  it('sins 酸性ストレートの3サイズを整形して返す', () => {
    expect(getSinsPriceItems(DEFAULT_PRICES)).toEqual([
      { label: 'ショート', price: '¥19,800〜' },
      { label: 'ミディアム', price: '¥22,000〜' },
      { label: 'ロング', price: '¥24,200〜' },
    ])
  })
})

describe('入力の正規化とバリデーション', () => {
  it('全角数字・カンマ・円記号・空白を半角数字へ正規化する', () => {
    expect(normalizePriceInput(' ３，９６０ ')).toBe('3960')
    expect(normalizePriceInput('¥5,500〜')).toBe('5500')
    expect(normalizePriceInput('￥11,000円')).toBe('11000')
  })

  it('正常な金額を受け入れる', () => {
    expect(parsePriceInput('3960')).toEqual({ ok: true, value: 3960 })
    expect(parsePriceInput('５，５００')).toEqual({ ok: true, value: 5500 })
    expect(parsePriceInput(String(PRICE_MIN))).toEqual({ ok: true, value: PRICE_MIN })
    expect(parsePriceInput(String(PRICE_MAX))).toEqual({ ok: true, value: PRICE_MAX })
  })

  it('空欄・非数字・範囲外の入力を拒否する', () => {
    expect(parsePriceInput('')).toMatchObject({ ok: false })
    expect(parsePriceInput('   ')).toMatchObject({ ok: false })
    expect(parsePriceInput('-500')).toMatchObject({ ok: false })
    expect(parsePriceInput('3960.5')).toMatchObject({ ok: false })
    expect(parsePriceInput('abc')).toMatchObject({ ok: false })
    expect(parsePriceInput('0')).toMatchObject({ ok: false })
    expect(parsePriceInput('99')).toMatchObject({ ok: false })
    expect(parsePriceInput('1000000')).toMatchObject({ ok: false })
  })

  it('parsePricesForm は変更された項目だけ差分抽出し、エラー時は入力値を保持する', () => {
    const okForm = new FormData()
    for (const item of PRICE_CATALOG) {
      okForm.set(priceFieldName(item.id), String(DEFAULT_PRICES[item.id]))
    }
    okForm.set(priceFieldName('cut.student'), '４，４００')

    const okResult = parsePricesForm(okForm, DEFAULT_PRICES)
    expect(okResult.ok).toBe(true)
    if (okResult.ok) {
      expect(okResult.changes).toEqual([{ id: 'cut.student', before: 3960, after: 4400 }])
      expect(okResult.nextPrices['cut.student']).toBe(4400)
    }

    const ngForm = new FormData()
    ngForm.set(priceFieldName('cut.normal'), '0')
    ngForm.set(priceFieldName('cut.student'), '4500')

    const ngResult = parsePricesForm(ngForm, DEFAULT_PRICES)
    expect(ngResult.ok).toBe(false)
    if (!ngResult.ok) {
      expect(ngResult.errors['cut.normal']).toBeTruthy()
      expect(ngResult.rawValues['cut.normal']).toBe('0')
      expect(ngResult.rawValues['cut.student']).toBe('4500')
    }
  })
})

describe('デフォルト値マージと KV 永続化・履歴', () => {
  it('未知のキーや不正値は無視してデフォルト価格にフォールバックする', () => {
    const merged = mergeWithDefaultPrices({
      'cut.normal': 6000,
      'cut.student': 'invalid',
      'cut.child': 50,
      unknown_key: 9999,
    })

    expect(merged['cut.normal']).toBe(6000)
    expect(merged['cut.student']).toBe(DEFAULT_PRICES['cut.student'])
    expect(merged['cut.child']).toBe(DEFAULT_PRICES['cut.child'])
  })

  it('KV 未接続時はデフォルト価格を返す', async () => {
    expect(await getStoredPrices(undefined)).toEqual(DEFAULT_PRICES)
    expect(await getPriceHistory(undefined)).toEqual([])
  })

  it('KV への保存と読み込みができる', async () => {
    const kv = createMockKv()
    const updated = { ...DEFAULT_PRICES, 'cut.normal': 6000 }
    await saveStoredPrices(kv, updated)

    expect(await getStoredPrices(kv)).toEqual(updated)
    expect(await kv.get(PRICES_KEY, 'json')).toEqual(updated)
  })

  it('履歴は新しい順で最大50件まで保持される', async () => {
    const kv = createMockKv()
    const base = { ...DEFAULT_PRICES }
    for (let i = 0; i < PRICES_HISTORY_LIMIT + 3; i++) {
      const next = { ...base, 'cut.normal': 5500 + i * 10 }
      await appendPriceHistory(
        kv,
        {
          email: 'parent@example.com',
          changes: computePriceChanges(base, next),
          previousPrices: base,
        },
        new Date(Date.UTC(2026, 11, 17, 0, i, 0))
      )
    }

    const history = await getPriceHistory(kv)
    expect(history).toHaveLength(PRICES_HISTORY_LIMIT)
    expect(history[0]?.at).toBe('2026-12-17T00:52:00.000Z')
    expect(await kv.get(PRICES_HISTORY_KEY, 'json')).toHaveLength(PRICES_HISTORY_LIMIT)
  })

  it('ISO文字列をJSTの見やすい日時表記へ整形する', () => {
    expect(formatJstDateTime('2026-12-17T12:30:00.000Z')).toBe('2026/12/17 21:30')
  })
})
