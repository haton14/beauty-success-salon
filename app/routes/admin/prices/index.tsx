import type { FC } from 'hono/jsx'
import { createRoute } from 'honox/factory'
import { AdminNav } from '../../../components/admin/AdminNav'
import { purgePublicHtmlCaches, writeThroughPricesCache } from '../../../lib/cache'
import { isSameOrigin } from '../../../lib/csrf'
import {
  appendPriceHistory,
  formatCatalogPrice,
  formatJstDateTime,
  formatYen,
  getPriceHistory,
  getPriceItemsByCategory,
  getShichigosanTotal,
  getStoredPrices,
  PRICE_CATEGORIES,
  PRICE_ITEM_BY_ID,
  type PriceCategoryId,
  type PriceHistoryEntry,
  type PriceId,
  type PriceMap,
  parsePricesForm,
  priceFieldName,
  saveStoredPrices,
} from '../../../lib/prices'
import type { Bindings } from '../../../types'

export type PricesAdminViewProps = {
  prices: PriceMap
  rawValues?: Record<PriceId, string>
  errors?: Partial<Record<PriceId, string>>
  openCategories?: ReadonlySet<PriceCategoryId>
  status?: 'saved' | 'rolledback' | 'nochange' | null
  kvAvailable: boolean
  userEmail: string | null
  history: readonly PriceHistoryEntry[]
}

const RECENT_HISTORY_LIMIT = 5

export const PricesAdminView: FC<PricesAdminViewProps> = ({
  prices,
  rawValues,
  errors,
  openCategories,
  status = null,
  kvAvailable,
  userEmail,
  history,
}) => {
  const errorEntries = errors ? (Object.entries(errors) as Array<[PriceId, string]>) : []
  const errorCategorySet = new Set<PriceCategoryId>(errorEntries.map(([id]) => PRICE_ITEM_BY_ID[id].category))
  const recentHistory = history.slice(0, RECENT_HISTORY_LIMIT)
  const latestHistory = recentHistory[0]

  return (
    <main class="min-h-screen bg-gray-50 py-8 pb-28 sm:py-10">
      <div class="container mx-auto px-4 max-w-2xl">
        <AdminNav activeTab="prices" title="料金管理" userEmail={userEmail} />

        {status === 'saved' && (
          <div
            role="status"
            class="mb-6 rounded-2xl bg-green-50 border-2 border-green-300 text-green-900 px-5 py-4 space-y-3"
          >
            <p class="text-lg font-bold">料金を変更しました！</p>
            <p class="text-sm sm:text-base">ホームページにすぐ反映されています。</p>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-11 items-center justify-center rounded-xl bg-green-700 px-4 py-2 text-base font-bold text-white hover:bg-green-800 transition-colors"
            >
              ホームページを確認する ↗
            </a>
          </div>
        )}

        {status === 'rolledback' && (
          <div
            role="status"
            class="mb-6 rounded-2xl bg-blue-50 border-2 border-blue-300 text-blue-900 px-5 py-4 space-y-2"
          >
            <p class="text-lg font-bold">1つ前の料金に戻しました。</p>
            <p class="text-sm sm:text-base">ホームページにすぐ反映されています。</p>
          </div>
        )}

        {status === 'nochange' && (
          <p
            role="status"
            class="mb-6 rounded-2xl bg-gray-100 border border-gray-300 text-gray-800 px-5 py-4 text-base font-medium"
          >
            変更された料金はありませんでした。金額を書き換えてから確認ボタンを押してください。
          </p>
        )}

        {errorEntries.length > 0 && (
          <div role="alert" class="mb-6 rounded-2xl bg-red-50 border-2 border-red-300 text-red-900 px-5 py-4 space-y-2">
            <p class="text-lg font-bold">入力内容を確認してください（{errorEntries.length}件）</p>
            <ul class="list-disc pl-5 text-sm sm:text-base space-y-1">
              {errorEntries.map(([id, message]) => (
                <li key={id}>
                  <span class="font-bold">{PRICE_ITEM_BY_ID[id].name}</span>: {message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {!kvAvailable && (
          <p role="alert" class="mb-6 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 text-sm">
            KV が接続されていません。ローカルの <code>pnpm dev</code> では保存できません。
            <code>pnpm preview</code>（wrangler dev）またはデプロイ環境で操作してください。
          </p>
        )}

        <div class="mb-6 rounded-2xl bg-white border border-gray-200 px-5 py-4 text-gray-700 space-y-1">
          <p class="text-base font-bold text-gray-900">使いかた</p>
          <p class="text-sm sm:text-base">
            1. 変えたいメニューをタップして開きます
            <br />
            2. 金額を<strong>数字だけ</strong>で書き換えます（¥や「〜」は自動で付きます）
            <br />
            3. 一番下の<strong>「変更内容を確認する」</strong>を押します
          </p>
        </div>

        <form method="post" action="/admin/prices/confirm" class="space-y-4">
          {PRICE_CATEGORIES.map((category) => {
            const items = getPriceItemsByCategory(category.id)
            const hasCategoryError = errorCategorySet.has(category.id)
            const isOpen = hasCategoryError || Boolean(openCategories?.has(category.id))

            return (
              <details
                key={category.id}
                open={isOpen}
                class={`group rounded-2xl bg-white shadow-sm border-2 ${
                  hasCategoryError ? 'border-red-400' : 'border-gray-200'
                }`}
              >
                <summary class="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 select-none">
                  <div>
                    <h2 class="text-lg sm:text-xl font-bold text-gray-900">{category.title}</h2>
                    <p class="text-xs sm:text-sm text-gray-500">
                      {items.length}項目{hasCategoryError ? ' ・ 入力エラーあり' : ''}
                    </p>
                  </div>
                  <span class="shrink-0 rounded-full bg-gray-100 px-3 py-1.5 text-sm font-bold text-brand-strong">
                    開く / 閉じる
                  </span>
                </summary>

                <div class="border-t border-gray-100 px-5 py-4 space-y-5">
                  {category.note && <p class="text-sm text-gray-500">{category.note}</p>}

                  {items.map((item) => {
                    const inputId = `field-${item.id.replace('.', '-')}`
                    const currentValue = prices[item.id]
                    const value = rawValues ? rawValues[item.id] : String(currentValue)
                    const error = errors?.[item.id]

                    return (
                      <div
                        key={item.id}
                        class={`rounded-xl border p-4 space-y-2 ${
                          error ? 'border-red-400 bg-red-50/40' : 'border-gray-200 bg-gray-50/60'
                        }`}
                      >
                        <div class="flex flex-wrap items-baseline justify-between gap-2">
                          <label for={inputId} class="text-base sm:text-lg font-bold text-gray-900">
                            {item.name}
                          </label>
                          <span class="text-sm font-medium text-gray-600">
                            現在: {formatCatalogPrice(prices, item.id)}
                          </span>
                        </div>

                        {item.note && <p class="text-xs sm:text-sm text-gray-500">{item.note}</p>}
                        {item.adminHint && <p class="text-xs sm:text-sm font-medium text-blue-800">{item.adminHint}</p>}

                        <div class="flex items-center gap-2">
                          <input
                            id={inputId}
                            name={priceFieldName(item.id)}
                            type="text"
                            inputmode="numeric"
                            autocomplete="off"
                            value={value}
                            aria-invalid={error ? 'true' : undefined}
                            class={`w-full min-h-12 rounded-xl border-2 bg-white px-4 py-2.5 text-right text-xl font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                              error ? 'border-red-500' : 'border-gray-300'
                            }`}
                          />
                          <span class="shrink-0 text-lg font-bold text-gray-700 min-w-10">
                            {item.from ? '円〜' : '円'}
                          </span>
                        </div>

                        {error && (
                          <p role="alert" class="text-sm font-bold text-red-700">
                            {error}
                          </p>
                        )}
                      </div>
                    )
                  })}

                  {category.id === 'kimono' && (
                    <div class="rounded-xl bg-purple-50 border border-purple-200 px-4 py-3 text-sm sm:text-base text-purple-900">
                      現在の七五三 3点合計（トップページ表示）:{' '}
                      <strong class="font-bold">{formatYen(getShichigosanTotal(prices))}</strong>
                    </div>
                  )}
                </div>
              </details>
            )
          })}

          <div class="sticky bottom-4 pt-3">
            <button
              type="submit"
              class="w-full min-h-14 rounded-2xl bg-brand px-6 py-4 text-lg sm:text-xl font-bold text-white shadow-lg hover:bg-brand-strong transition-colors"
            >
              変更内容を確認する
            </button>
          </div>
        </form>

        {recentHistory.length > 0 && (
          <section class="mt-10 rounded-2xl bg-white border border-gray-200 p-5 space-y-4">
            <h2 class="text-lg font-bold text-gray-900">最近の変更履歴</h2>

            {latestHistory && (
              <form method="post" action="/admin/prices/rollback" class="pb-3 border-b border-gray-200">
                <input type="hidden" name="intent" value="confirm" />
                <button
                  type="submit"
                  class="w-full min-h-12 rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-base font-bold text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  直前の変更を取り消して1つ前に戻す
                </button>
              </form>
            )}

            <ul class="space-y-3">
              {recentHistory.map((entry, idx) => (
                <li key={`${entry.at}-${idx}`} class="rounded-xl bg-gray-50 p-3.5 text-sm space-y-1.5">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-gray-500">
                    <span class="font-medium text-gray-700">{formatJstDateTime(entry.at)}</span>
                    {entry.email && <span class="text-xs break-all">{entry.email}</span>}
                  </div>
                  <ul class="space-y-1 text-gray-800">
                    {entry.changes.map((change) => {
                      const item = PRICE_ITEM_BY_ID[change.id]
                      return (
                        <li key={change.id}>
                          <span class="font-bold">{item.name}</span>:{' '}
                          <span class="line-through text-gray-500">
                            {formatYen(change.before, { from: item.from })}
                          </span>{' '}
                          → <strong class="text-brand-strong">{formatYen(change.after, { from: item.from })}</strong>
                        </li>
                      )
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}

const parseStatus = (c: { req: { query: (k: string) => string | undefined } }): PricesAdminViewProps['status'] => {
  if (c.req.query('saved') === '1') return 'saved'
  if (c.req.query('rolledback') === '1') return 'rolledback'
  if (c.req.query('nochange') === '1') return 'nochange'
  return null
}

// 料金編集画面（GET）。管理画面は最新KVを直接参照する。
export default createRoute(async (c) => {
  const kv = (c.env as Bindings | undefined)?.NOTICE
  const [prices, history] = await Promise.all([getStoredPrices(kv), getPriceHistory(kv)])
  const userEmail = c.req.header('Cf-Access-Authenticated-User-Email') ?? null

  return c.render(
    <PricesAdminView
      prices={prices}
      status={parseStatus(c)}
      kvAvailable={Boolean(kv)}
      userEmail={userEmail}
      history={history}
    />,
    { title: '料金管理', noindex: true }
  )
})

// 料金の確定保存（POST）。KV保存＋履歴追記＋Write-Throughキャッシュ更新＋全公開HTMLパージを実行。
export const POST = createRoute(async (c) => {
  if (!isSameOrigin(c)) {
    return c.text('不正なリクエストです。', 403)
  }
  const kv = (c.env as Bindings | undefined)?.NOTICE
  if (!kv) {
    return c.text('KV が接続されていません。wrangler dev かデプロイ環境で操作してください。', 503)
  }

  const currentPrices = await getStoredPrices(kv)
  const form = await c.req.formData()
  const parsed = parsePricesForm(form, currentPrices)
  const userEmail = c.req.header('Cf-Access-Authenticated-User-Email') ?? null

  if (!parsed.ok) {
    const history = await getPriceHistory(kv)
    c.status(400)
    return c.render(
      <PricesAdminView
        prices={currentPrices}
        rawValues={parsed.rawValues}
        errors={parsed.errors}
        kvAvailable={true}
        userEmail={userEmail}
        history={history}
      />,
      { title: '料金管理', noindex: true }
    )
  }

  if (parsed.changes.length === 0) {
    return c.redirect('/admin/prices?nochange=1', 303)
  }

  await saveStoredPrices(kv, parsed.nextPrices)
  await appendPriceHistory(kv, {
    email: userEmail,
    changes: parsed.changes,
    previousPrices: currentPrices,
  })

  const origin = new URL(c.req.url).origin
  await Promise.all([writeThroughPricesCache(origin, parsed.nextPrices), purgePublicHtmlCaches(origin)])

  return c.redirect('/admin/prices?saved=1', 303)
})
