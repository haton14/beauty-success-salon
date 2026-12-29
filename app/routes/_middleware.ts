import type { Context } from 'hono'
import { createFactory } from 'hono/factory'
import { secureHeaders } from 'hono/secure-headers'
import { IMAGE_BASE_URL } from '../constants'
import {
  buildPublicHtmlCacheControl,
  computeHtmlCacheTtl,
  isCacheablePublicPath,
  loadNoticeWithCache,
  loadPricesWithCache,
  matchPublicHtmlCache,
  putPublicHtmlCache,
  toClientHtmlResponse,
} from '../lib/cache'
import { isNoticeActive } from '../lib/notice'
import { DEFAULT_PRICES } from '../lib/prices'
import type { AppEnv, Bindings, Notice } from '../types'

const factory = createFactory<AppEnv>()

// dev(Vite)はHMRでインライン<style>を注入するため style-src を緩める必要がある。
// 本番ビルドではCSSは外部ファイル('self')のみ、インラインstyle属性も無いので unsafe-inline 不要。
const isDev = import.meta.env.DEV

/** Cloudflare Workers の executionCtx.waitUntil をテスト環境でも安全に取得する。 */
const getSafeWaitUntil = (c: Context): ((promise: Promise<unknown>) => void) | undefined => {
  try {
    const ctx = c.executionCtx
    if (ctx && typeof ctx.waitUntil === 'function') {
      return (promise) => ctx.waitUntil(promise)
    }
  } catch {
    // Vitest / Node 実行時は ExecutionContext が存在しないため無視する
  }
  return undefined
}

// secureHeaders はデフォルトで X-Content-Type-Options / X-Frame-Options 等を付与するが
// CSP は付かないため明示的に設定する。
export default factory.createHandlers(
  // 公開HTMLのエッジキャッシュ参照 + お知らせ・料金データの並列取得（SSR用）。
  // キャッシュHIT時はKV読み取り・SSRをスキップして最速で返却する。
  async (c, next) => {
    const isPublicGet = c.req.method === 'GET' && !c.req.path.startsWith('/admin') && !c.req.path.startsWith('/api')
    if (!isPublicGet) {
      await next()
      return
    }

    const origin = new URL(c.req.url).origin
    const canCacheHtml = !isDev && isCacheablePublicPath(c.req.path)

    if (canCacheHtml) {
      const cached = await matchPublicHtmlCache(origin, c.req.path)
      if (cached) {
        return toClientHtmlResponse(cached)
      }
    }

    const kv = (c.env as Bindings | undefined)?.NOTICE
    const waitUntil = getSafeWaitUntil(c)
    const now = new Date()

    const [storedNotice, prices] = await Promise.all([
      loadNoticeWithCache(kv, origin, { waitUntil }).catch((error): Notice | null => {
        console.error('failed to load notice', error)
        return null
      }),
      loadPricesWithCache(kv, origin, { waitUntil }).catch((error) => {
        console.error('failed to load prices', error)
        return DEFAULT_PRICES
      }),
    ])

    c.set('activeNotice', isNoticeActive(storedNotice, now) ? storedNotice : null)
    c.set('prices', prices)

    await next()

    if (c.res.status === 200 && c.res.headers.get('content-type')?.includes('text/html') && canCacheHtml) {
      const ttl = computeHtmlCacheTtl(storedNotice, now)
      c.res.headers.set('Cache-Control', buildPublicHtmlCacheControl(ttl))
      const putPromise = putPublicHtmlCache(origin, c.req.path, c.res, ttl)
      if (waitUntil) {
        waitUntil(putPromise)
      } else {
        await putPromise
      }
    }
  },
  secureHeaders({
    // no-referrer だと同一オリジンのフォームPOSTでも Origin: null になり、
    // /admin のCSRF検証（Origin照合）が誤って403にする。同一オリジンのみRefererを送る。
    referrerPolicy: 'same-origin',
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      // 画像は自オリジン（favicon/ogp）+ 外部画像ホスト + data:（インラインSVG等）
      imgSrc: ["'self'", 'data:', IMAGE_BASE_URL],
      // 外部スクリプトは client バンドル（'self'）のみ。JSON-LD は application/ld+json の
      // データブロックで実行対象外のため unsafe-inline は不要。
      scriptSrc: ["'self'"],
      // 本番はTailwindの外部CSS('self')のみ。インラインstyle属性は使わず、Islandの
      // フェードインはCSSOMプロパティ代入（CSP対象外）なので unsafe-inline 不要。
      // dev のみ Vite のインライン<style>注入のため許可する。
      styleSrc: isDev ? ["'self'", "'unsafe-inline'"] : ["'self'"],
      // Googleマップ埋め込み
      frameSrc: ['https://www.google.com'],
      connectSrc: ["'self'"],
      formAction: ["'self'"],
    },
  }),
  async (c, next) => {
    await next()
    // 管理画面（Access保護）はキャッシュさせない。
    if (c.req.path.startsWith('/admin')) {
      c.res.headers.set('Cache-Control', 'no-store')
      return
    }
    // 公開キャッシュ対象外のHTML（404やdev環境など）はブラウザに都度再検証させる。
    if (c.res.headers.get('content-type')?.includes('text/html') && !c.res.headers.has('Cache-Control')) {
      c.res.headers.set('Cache-Control', 'no-cache')
    }
  }
)
