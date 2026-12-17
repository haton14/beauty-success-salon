import { createHono } from 'honox/factory'
import { describe, expect, it } from 'vitest'
import { DEFAULT_PRICES, getPriceHistory, getStoredPrices, PRICE_CATALOG, priceFieldName } from '../../../lib/prices'
import { render } from '../../../test-utils'
import { POST as confirmPost } from './confirm'
import { PricesAdminView, POST as pricesPost } from './index'
import { POST as rollbackPost } from './rollback'

const createMockKv = (): KVNamespace => {
  const store = new Map<string, string>()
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

const buildPricesFormData = (overrides: Record<string, string> = {}): FormData => {
  const form = new FormData()
  for (const item of PRICE_CATALOG) {
    form.set(priceFieldName(item.id), overrides[item.id] ?? String(DEFAULT_PRICES[item.id]))
  }
  return form
}

const createAdminApp = () => {
  const app = createHono()
  app.use('*', async (c, next) => {
    c.setRenderer((content) => c.html(String(content)))
    await next()
  })
  app.post('/admin/prices', ...pricesPost)
  app.post('/admin/prices/confirm', ...confirmPost)
  app.post('/admin/prices/rollback', ...rollbackPost)
  return app
}

describe('料金管理画面ビュー', () => {
  it('スマホ向け入力（inputmode=numeric）・7カテゴリ・七五三合計案内が表示される', () => {
    const html = render(
      PricesAdminView({
        prices: DEFAULT_PRICES,
        kvAvailable: true,
        userEmail: 'parent@example.com',
        history: [],
      })
    )

    expect(html).toContain('料金管理')
    expect(html).toContain('href="/admin"')
    expect(html).toContain('href="/admin/prices"')
    expect(html).toContain('inputmode="numeric"')
    expect(html).toContain('カット')
    expect(html).toContain('カラー')
    expect(html).toContain('ヘアセット・着付け')
    expect(html).toContain('¥13,200')
    expect(html).toContain('変更内容を確認する')
  })

  it('エラー時はエラーサマリーと該当項目のエラーメッセージを表示する', () => {
    const html = render(
      PricesAdminView({
        prices: DEFAULT_PRICES,
        errors: { 'cut.student': '金額を入力してください。' },
        kvAvailable: true,
        userEmail: null,
        history: [],
      })
    )

    expect(html).toContain('入力内容を確認してください（1件）')
    expect(html).toContain('小中高校生')
    expect(html).toContain('金額を入力してください。')
  })

  it('保存完了時はホームページ確認リンク付きメッセージが表示される', () => {
    const html = render(
      PricesAdminView({
        prices: DEFAULT_PRICES,
        status: 'saved',
        kvAvailable: true,
        userEmail: null,
        history: [],
      })
    )

    expect(html).toContain('料金を変更しました！')
    expect(html).toContain('ホームページを確認する')
  })
})

describe('料金変更フロー（確認 → 保存 → ロールバック）', () => {
  it('同一オリジン以外の POST は 403 で拒否される', async () => {
    const kv = createMockKv()
    const app = createAdminApp()
    const res = await app.request(
      'https://success-salon.haton14.com/admin/prices/confirm',
      {
        method: 'POST',
        headers: { Origin: 'https://evil.example' },
        body: buildPricesFormData({ 'cut.student': '4400' }),
      },
      { NOTICE: kv }
    )

    expect(res.status).toBe(403)
  })

  it('確認画面は変更された項目のみ表示し、七五三合計変動も案内する', async () => {
    const kv = createMockKv()
    const app = createAdminApp()
    const res = await app.request(
      'https://success-salon.haton14.com/admin/prices/confirm',
      {
        method: 'POST',
        headers: { 'Sec-Fetch-Site': 'same-origin', 'Cf-Access-Authenticated-User-Email': 'parent@example.com' },
        body: buildPricesFormData({ 'cut.student': '４，４００', 'kimono.shichigosan_hair': '6000' }),
      },
      { NOTICE: kv }
    )

    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('以下の2件を変更します')
    expect(html).toContain('小中高校生')
    expect(html).toContain('¥3,960')
    expect(html).toContain('¥4,400')
    expect(html).toContain('+¥440')
    expect(html).toContain('¥13,200')
    expect(html).toContain('¥13,700')
    expect(html).toContain('はい、この内容で変更する')
    expect(html).toContain('戻って直す')
  })

  it('確認画面から「戻って直す」を押すと入力値を保ったまま編集画面に戻る', async () => {
    const kv = createMockKv()
    const app = createAdminApp()
    const form = buildPricesFormData({ 'cut.student': '4400' })
    form.set('intent', 'back')

    const res = await app.request(
      'https://success-salon.haton14.com/admin/prices/confirm',
      {
        method: 'POST',
        headers: { 'Sec-Fetch-Site': 'same-origin' },
        body: form,
      },
      { NOTICE: kv }
    )

    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('value="4400"')
  })

  it('変更が0件のときは nochange=1 へリダイレクトする', async () => {
    const kv = createMockKv()
    const app = createAdminApp()
    const res = await app.request(
      'https://success-salon.haton14.com/admin/prices/confirm',
      {
        method: 'POST',
        headers: { 'Sec-Fetch-Site': 'same-origin' },
        body: buildPricesFormData(),
      },
      { NOTICE: kv }
    )

    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/admin/prices?nochange=1')
  })

  it('保存後にKVと履歴が更新され、ロールバックで1つ前に戻せる', async () => {
    const kv = createMockKv()
    const app = createAdminApp()

    // 1. 保存
    const saveRes = await app.request(
      'https://success-salon.haton14.com/admin/prices',
      {
        method: 'POST',
        headers: { 'Sec-Fetch-Site': 'same-origin', 'Cf-Access-Authenticated-User-Email': 'parent@example.com' },
        body: buildPricesFormData({ 'cut.student': '4400' }),
      },
      { NOTICE: kv }
    )
    expect(saveRes.status).toBe(303)
    expect(saveRes.headers.get('location')).toBe('/admin/prices?saved=1')

    const afterSave = await getStoredPrices(kv)
    expect(afterSave['cut.student']).toBe(4400)
    const historyAfterSave = await getPriceHistory(kv)
    expect(historyAfterSave).toHaveLength(1)
    expect(historyAfterSave[0]?.email).toBe('parent@example.com')

    // 2. ロールバック確認画面
    const confirmForm = new FormData()
    confirmForm.set('intent', 'confirm')
    const rbConfirmRes = await app.request(
      'https://success-salon.haton14.com/admin/prices/rollback',
      {
        method: 'POST',
        headers: { 'Sec-Fetch-Site': 'same-origin' },
        body: confirmForm,
      },
      { NOTICE: kv }
    )
    expect(rbConfirmRes.status).toBe(200)
    const rbHtml = await rbConfirmRes.text()
    expect(rbHtml).toContain('¥4,400')
    expect(rbHtml).toContain('¥3,960')

    // 3. ロールバック実行
    const execForm = new FormData()
    execForm.set('intent', 'execute')
    const rbExecRes = await app.request(
      'https://success-salon.haton14.com/admin/prices/rollback',
      {
        method: 'POST',
        headers: { 'Sec-Fetch-Site': 'same-origin', 'Cf-Access-Authenticated-User-Email': 'parent@example.com' },
        body: execForm,
      },
      { NOTICE: kv }
    )
    expect(rbExecRes.status).toBe(303)
    expect(rbExecRes.headers.get('location')).toBe('/admin/prices?rolledback=1')

    const afterRollback = await getStoredPrices(kv)
    expect(afterRollback['cut.student']).toBe(3960)
  })
})
