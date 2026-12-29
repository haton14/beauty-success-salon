import type { FC } from 'hono/jsx'
import { createRoute } from 'honox/factory'
import { AdminNav } from '../../../components/admin/AdminNav'
import { isSameOrigin } from '../../../lib/csrf'
import {
  formatYen,
  getPriceHistory,
  getShichigosanTotal,
  getStoredPrices,
  PRICE_CATALOG,
  PRICE_ITEM_BY_ID,
  type PriceCategoryId,
  type PriceChangeItem,
  type PriceId,
  type PriceMap,
  parsePricesForm,
  priceFieldName,
} from '../../../lib/prices'
import type { Bindings } from '../../../types'
import { PricesAdminView } from './index'

type PriceConfirmViewProps = {
  currentPrices: PriceMap
  nextPrices: PriceMap
  changes: readonly PriceChangeItem[]
  userEmail: string | null
}

const formatDiff = (before: number, after: number): string => {
  const diff = after - before
  const sign = diff > 0 ? '+' : '-'
  return `${sign}¥${Math.abs(diff).toLocaleString('en-US')}`
}

export const PriceConfirmView: FC<PriceConfirmViewProps> = ({ currentPrices, nextPrices, changes, userEmail }) => {
  const shichigosanBefore = getShichigosanTotal(currentPrices)
  const shichigosanAfter = getShichigosanTotal(nextPrices)
  const shichigosanChanged = shichigosanBefore !== shichigosanAfter

  return (
    <main class="min-h-screen bg-gray-50 py-8 sm:py-10">
      <div class="container mx-auto px-4 max-w-2xl">
        <AdminNav activeTab="prices" title="変更内容の確認" userEmail={userEmail} />

        <div class="rounded-2xl bg-white border-2 border-blue-200 shadow-sm p-5 sm:p-6 space-y-6">
          <div class="space-y-1">
            <p class="text-lg sm:text-xl font-bold text-gray-900">
              以下の{changes.length}件を変更します。よろしいですか？
            </p>
            <p class="text-sm sm:text-base text-gray-600">
              間違いがなければ下の<strong>「はい、この内容で変更する」</strong>を押してください。
            </p>
          </div>

          <ul class="space-y-3">
            {changes.map((change) => {
              const item = PRICE_ITEM_BY_ID[change.id]
              const isIncrease = change.after > change.before
              return (
                <li key={change.id} class="rounded-xl border-2 border-amber-200 bg-amber-50/50 p-4 space-y-2">
                  <p class="text-base sm:text-lg font-bold text-gray-900">{item.name}</p>
                  <div class="flex flex-wrap items-baseline gap-2 text-lg sm:text-xl">
                    <span class="text-gray-500 line-through">{formatYen(change.before, { from: item.from })}</span>
                    <span class="text-gray-500">→</span>
                    <strong class="text-2xl font-bold text-brand-strong">
                      {formatYen(change.after, { from: item.from })}
                    </strong>
                    <span
                      class={`rounded-full px-2.5 py-0.5 text-sm font-bold ${
                        isIncrease ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {formatDiff(change.before, change.after)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>

          {shichigosanChanged && (
            <div class="rounded-xl bg-purple-50 border border-purple-200 px-4 py-3 text-sm sm:text-base text-purple-900">
              トップページの七五三（3点セット合計）も <span class="line-through">{formatYen(shichigosanBefore)}</span> →{' '}
              <strong class="font-bold">{formatYen(shichigosanAfter)}</strong> に自動で変わります。
            </div>
          )}

          <div class="space-y-3 pt-2">
            <form method="post" action="/admin/prices">
              {PRICE_CATALOG.map((item) => (
                <input key={item.id} type="hidden" name={priceFieldName(item.id)} value={String(nextPrices[item.id])} />
              ))}
              <button
                type="submit"
                class="w-full min-h-14 rounded-2xl bg-brand px-6 py-4 text-lg sm:text-xl font-bold text-white shadow hover:bg-brand-strong transition-colors"
              >
                はい、この内容で変更する
              </button>
            </form>

            <form method="post" action="/admin/prices/confirm">
              <input type="hidden" name="intent" value="back" />
              {PRICE_CATALOG.map((item) => (
                <input key={item.id} type="hidden" name={priceFieldName(item.id)} value={String(nextPrices[item.id])} />
              ))}
              <button
                type="submit"
                class="w-full min-h-12 rounded-2xl border-2 border-gray-300 bg-white px-6 py-3 text-base sm:text-lg font-bold text-gray-800 hover:bg-gray-100 transition-colors"
              >
                戻って直す
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  )
}

// GET 直接アクセス時は編集画面へ戻す。
export default createRoute((c) => c.redirect('/admin/prices', 303))

// 変更差分の確認画面（POST）。intent=back のときは入力値を保ったまま編集画面へ戻す。
export const POST = createRoute(async (c) => {
  if (!isSameOrigin(c)) {
    return c.text('不正なリクエストです。', 403)
  }

  const kv = (c.env as Bindings | undefined)?.NOTICE
  const [currentPrices, history] = await Promise.all([getStoredPrices(kv), getPriceHistory(kv)])
  const userEmail = c.req.header('Cf-Access-Authenticated-User-Email') ?? null
  const form = await c.req.formData()
  const intent = String(form.get('intent') ?? '')
  const parsed = parsePricesForm(form, currentPrices)

  if (!parsed.ok) {
    c.status(400)
    return c.render(
      <PricesAdminView
        prices={currentPrices}
        rawValues={parsed.rawValues}
        errors={parsed.errors}
        kvAvailable={Boolean(kv)}
        userEmail={userEmail}
        history={history}
      />,
      { title: '料金管理', noindex: true }
    )
  }

  if (intent === 'back') {
    const rawValues = Object.fromEntries(
      PRICE_CATALOG.map((item) => [item.id, String(parsed.nextPrices[item.id])])
    ) as Record<PriceId, string>
    const openCategories = new Set<PriceCategoryId>(
      parsed.changes.map((change) => PRICE_ITEM_BY_ID[change.id].category)
    )
    return c.render(
      <PricesAdminView
        prices={currentPrices}
        rawValues={rawValues}
        openCategories={openCategories}
        kvAvailable={Boolean(kv)}
        userEmail={userEmail}
        history={history}
      />,
      { title: '料金管理', noindex: true }
    )
  }

  if (parsed.changes.length === 0) {
    return c.redirect('/admin/prices?nochange=1', 303)
  }

  return c.render(
    <PriceConfirmView
      currentPrices={currentPrices}
      nextPrices={parsed.nextPrices}
      changes={parsed.changes}
      userEmail={userEmail}
    />,
    { title: '変更内容の確認', noindex: true }
  )
})
