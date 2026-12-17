import type { FC } from 'hono/jsx'
import { createRoute } from 'honox/factory'
import { AdminNav } from '../../../components/admin/AdminNav'
import { purgePublicHtmlCaches, writeThroughPricesCache } from '../../../lib/cache'
import { isSameOrigin } from '../../../lib/csrf'
import {
  appendPriceHistory,
  computePriceChanges,
  formatJstDateTime,
  formatYen,
  getPriceHistory,
  getStoredPrices,
  PRICE_ITEM_BY_ID,
  type PriceChangeItem,
  saveStoredPrices,
} from '../../../lib/prices'
import type { Bindings } from '../../../types'

type RollbackConfirmViewProps = {
  targetAt: string
  changes: readonly PriceChangeItem[]
  userEmail: string | null
}

export const RollbackConfirmView: FC<RollbackConfirmViewProps> = ({ targetAt, changes, userEmail }) => (
  <main class="min-h-screen bg-gray-50 py-8 sm:py-10">
    <div class="container mx-auto px-4 max-w-2xl">
      <AdminNav activeTab="prices" title="1つ前に戻す確認" userEmail={userEmail} />

      <div class="rounded-2xl bg-white border-2 border-amber-300 shadow-sm p-5 sm:p-6 space-y-6">
        <div class="space-y-1">
          <p class="text-lg sm:text-xl font-bold text-gray-900">
            {formatJstDateTime(targetAt)} の変更を取り消して、以下の料金に戻しますか？
          </p>
          <p class="text-sm sm:text-base text-gray-600">確認のうえ下のボタンを押してください。</p>
        </div>

        <ul class="space-y-3">
          {changes.map((change) => {
            const item = PRICE_ITEM_BY_ID[change.id]
            return (
              <li key={change.id} class="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-1.5">
                <p class="text-base sm:text-lg font-bold text-gray-900">{item.name}</p>
                <p class="text-lg sm:text-xl">
                  <span class="text-gray-500 line-through">{formatYen(change.before, { from: item.from })}</span> →{' '}
                  <strong class="text-2xl font-bold text-brand-strong">
                    {formatYen(change.after, { from: item.from })}
                  </strong>
                </p>
              </li>
            )
          })}
        </ul>

        <div class="space-y-3 pt-2">
          <form method="post" action="/admin/prices/rollback">
            <input type="hidden" name="intent" value="execute" />
            <button
              type="submit"
              class="w-full min-h-14 rounded-2xl bg-amber-600 px-6 py-4 text-lg sm:text-xl font-bold text-white shadow hover:bg-amber-700 transition-colors"
            >
              はい、この料金に戻す
            </button>
          </form>

          <a
            href="/admin/prices"
            class="flex w-full min-h-12 items-center justify-center rounded-2xl border-2 border-gray-300 bg-white px-6 py-3 text-base sm:text-lg font-bold text-gray-800 hover:bg-gray-100 transition-colors"
          >
            やめる
          </a>
        </div>
      </div>
    </div>
  </main>
)

export default createRoute((c) => c.redirect('/admin/prices', 303))

export const POST = createRoute(async (c) => {
  if (!isSameOrigin(c)) {
    return c.text('不正なリクエストです。', 403)
  }
  const kv = (c.env as Bindings | undefined)?.NOTICE
  if (!kv) {
    return c.text('KV が接続されていません。wrangler dev かデプロイ環境で操作してください。', 503)
  }

  const [currentPrices, history] = await Promise.all([getStoredPrices(kv), getPriceHistory(kv)])
  const latest = history[0]
  if (!latest) {
    return c.redirect('/admin/prices?nochange=1', 303)
  }

  const rollbackChanges = computePriceChanges(currentPrices, latest.previousPrices)
  if (rollbackChanges.length === 0) {
    return c.redirect('/admin/prices?nochange=1', 303)
  }

  const form = await c.req.formData()
  const intent = String(form.get('intent') ?? 'confirm')
  const userEmail = c.req.header('Cf-Access-Authenticated-User-Email') ?? null

  if (intent !== 'execute') {
    return c.render(<RollbackConfirmView targetAt={latest.at} changes={rollbackChanges} userEmail={userEmail} />, {
      title: '1つ前に戻す確認',
      noindex: true,
    })
  }

  await saveStoredPrices(kv, latest.previousPrices)
  await appendPriceHistory(kv, {
    email: userEmail,
    changes: rollbackChanges,
    previousPrices: currentPrices,
  })

  const origin = new URL(c.req.url).origin
  await Promise.all([writeThroughPricesCache(origin, latest.previousPrices), purgePublicHtmlCaches(origin)])

  return c.redirect('/admin/prices?rolledback=1', 303)
})
