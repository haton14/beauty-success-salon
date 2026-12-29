import type { Notice } from '../types'
import { getStoredNotice } from './notice'
import { DEFAULT_PRICES, getStoredPrices, mergeWithDefaultPrices, type PriceMap } from './prices'

/** エッジキャッシュ対象の公開HTMLパス一覧（404等の任意パスによるキャッシュ汚染を防ぐ）。 */
export const PUBLIC_HTML_PATHS = [
  '/',
  '/pages/sins',
  '/pages/head-spa',
  '/pages/kimono',
  '/pages/eyelash',
  '/pages/staff',
] as const

const PUBLIC_HTML_PATH_SET = new Set<string>(PUBLIC_HTML_PATHS)

/** HTML エッジキャッシュの既定TTL（秒）。お知らせに予約時刻があれば自動短縮する。 */
export const DEFAULT_HTML_CACHE_TTL_SECONDS = 3600

/** Write-Through データキャッシュのTTL（秒）。保存時に同PoP内を即上書きしKVの60秒遅延を回避する。 */
export const DATA_CACHE_TTL_SECONDS = 300

const NOTICE_CACHE_PATH = '/__internal_cache/notice'
const PRICES_CACHE_PATH = '/__internal_cache/prices'

/** 公開HTMLキャッシュ対象パスか判定する。 */
export const isCacheablePublicPath = (path: string): boolean => PUBLIC_HTML_PATH_SET.has(path)

/**
 * Cloudflare Workers の `caches.default` を安全に取得する。
 * Vite dev や Vitest など Cache API が存在しない環境では null を返す。
 */
export const getDefaultCache = (override?: Cache | null): Cache | null => {
  if (override !== undefined) return override
  const globalCaches = globalThis.caches as (CacheStorage & { default?: Cache }) | undefined
  return globalCaches?.default ?? null
}

/** 公開ページの正規化キャッシュキーを作る（クエリ文字列によるキャッシュ分裂を防止）。 */
export const buildPageCacheKey = (origin: string, path: string): Request =>
  new Request(new URL(path, origin).toString(), { method: 'GET' })

const buildDataCacheKey = (origin: string, internalPath: string): Request =>
  new Request(new URL(internalPath, origin).toString(), { method: 'GET' })

/**
 * お知らせの表示開始・終了時刻を考慮して、HTML エッジキャッシュの最適な TTL（秒）を算出する。
 * 未来の切替時刻がある場合はその時刻までの残り秒数に短縮し、予約表示・終了のズレを防ぐ。
 */
export const computeHtmlCacheTtl = (notice: Notice | null, now: Date): number => {
  let ttl = DEFAULT_HTML_CACHE_TTL_SECONDS
  if (!notice?.enabled || !notice.message.trim()) return ttl

  const nowMs = now.getTime()
  for (const timestamp of [notice.startAt, notice.endAt]) {
    if (!timestamp) continue
    const targetMs = new Date(timestamp).getTime()
    if (!Number.isNaN(targetMs) && targetMs > nowMs) {
      const remainingSeconds = Math.max(1, Math.ceil((targetMs - nowMs) / 1000))
      ttl = Math.min(ttl, remainingSeconds)
    }
  }
  return ttl
}

/** 公開HTMLに付与する Cache-Control ヘッダ値を生成する。 */
export const buildPublicHtmlCacheControl = (ttlSeconds: number): string =>
  `public, max-age=0, s-maxage=${ttlSeconds}, stale-while-revalidate=60`

/** Cache API から公開HTMLを取得する（HIT時はそのまま返却可能）。 */
export const matchPublicHtmlCache = async (
  origin: string,
  path: string,
  cache: Cache | null = getDefaultCache()
): Promise<Response | null> => {
  if (!cache || !isCacheablePublicPath(path)) return null
  try {
    const matched = await cache.match(buildPageCacheKey(origin, path))
    return matched ?? null
  } catch (error) {
    console.error('failed to match html cache', error)
    return null
  }
}

/** 公開HTMLを Cache API に保存する。保存用レスポンスに明示的な max-age を設定する。 */
export const putPublicHtmlCache = async (
  origin: string,
  path: string,
  response: Response,
  ttlSeconds: number,
  cache: Cache | null = getDefaultCache()
): Promise<void> => {
  if (!cache || !isCacheablePublicPath(path)) return
  try {
    const headers = new Headers(response.headers)
    headers.set('Cache-Control', `public, max-age=${ttlSeconds}`)
    headers.set('X-Edge-Cache-TTL', String(ttlSeconds))
    const cacheable = new Response(response.clone().body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
    await cache.put(buildPageCacheKey(origin, path), cacheable)
  } catch (error) {
    console.error('failed to put html cache', error)
  }
}

/** キャッシュHITしたレスポンスにブラウザ向け Cache-Control を復元して返す。 */
export const toClientHtmlResponse = (cached: Response): Response => {
  const headers = new Headers(cached.headers)
  const ttlHeader = headers.get('X-Edge-Cache-TTL')
  const ttl = ttlHeader && /^\d+$/.test(ttlHeader) ? Number(ttlHeader) : DEFAULT_HTML_CACHE_TTL_SECONDS
  headers.delete('X-Edge-Cache-TTL')
  headers.set('Cache-Control', buildPublicHtmlCacheControl(ttl))
  return new Response(cached.body, {
    status: cached.status,
    statusText: cached.statusText,
    headers,
  })
}

/** 管理画面からの保存後に全公開ページの HTML キャッシュを即座にパージする。 */
export const purgePublicHtmlCaches = async (origin: string, cache: Cache | null = getDefaultCache()): Promise<void> => {
  if (!cache) return
  try {
    await Promise.all(PUBLIC_HTML_PATHS.map((path) => cache.delete(buildPageCacheKey(origin, path))))
  } catch (error) {
    console.error('failed to purge html caches', error)
  }
}

/** Write-Through: お知らせを PoP キャッシュへ即座に書き込む。 */
export const writeThroughNoticeCache = async (
  origin: string,
  notice: Notice | null,
  cache: Cache | null = getDefaultCache()
): Promise<void> => {
  if (!cache) return
  try {
    const res = new Response(JSON.stringify(notice), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${DATA_CACHE_TTL_SECONDS}`,
      },
    })
    await cache.put(buildDataCacheKey(origin, NOTICE_CACHE_PATH), res)
  } catch (error) {
    console.error('failed to write notice cache', error)
  }
}

/** Write-Through: 料金マップを PoP キャッシュへ即座に書き込む。 */
export const writeThroughPricesCache = async (
  origin: string,
  prices: PriceMap,
  cache: Cache | null = getDefaultCache()
): Promise<void> => {
  if (!cache) return
  try {
    const res = new Response(JSON.stringify(prices), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${DATA_CACHE_TTL_SECONDS}`,
      },
    })
    await cache.put(buildDataCacheKey(origin, PRICES_CACHE_PATH), res)
  } catch (error) {
    console.error('failed to write prices cache', error)
  }
}

/** PoP キャッシュ優先でお知らせを取得し、MISS 時は KV から読んでキャッシュへ載せる。 */
export const loadNoticeWithCache = async (
  kv: KVNamespace | undefined,
  origin: string,
  options?: { cache?: Cache | null; waitUntil?: (p: Promise<unknown>) => void }
): Promise<Notice | null> => {
  const cache = getDefaultCache(options?.cache)
  if (cache) {
    try {
      const hit = await cache.match(buildDataCacheKey(origin, NOTICE_CACHE_PATH))
      if (hit) {
        return (await hit.json()) as Notice | null
      }
    } catch (error) {
      console.error('failed to read notice cache', error)
    }
  }

  const notice = await getStoredNotice(kv)
  if (cache && kv) {
    const writePromise = writeThroughNoticeCache(origin, notice, cache)
    if (options?.waitUntil) {
      options.waitUntil(writePromise)
    } else {
      await writePromise
    }
  }
  return notice
}

/** PoP キャッシュ優先で料金マップを取得し、MISS 時は KV から読んでキャッシュへ載せる。 */
export const loadPricesWithCache = async (
  kv: KVNamespace | undefined,
  origin: string,
  options?: { cache?: Cache | null; waitUntil?: (p: Promise<unknown>) => void }
): Promise<PriceMap> => {
  const cache = getDefaultCache(options?.cache)
  if (cache) {
    try {
      const hit = await cache.match(buildDataCacheKey(origin, PRICES_CACHE_PATH))
      if (hit) {
        return mergeWithDefaultPrices(await hit.json())
      }
    } catch (error) {
      console.error('failed to read prices cache', error)
    }
  }

  if (!kv) return DEFAULT_PRICES
  const prices = await getStoredPrices(kv)
  if (cache) {
    const writePromise = writeThroughPricesCache(origin, prices, cache)
    if (options?.waitUntil) {
      options.waitUntil(writePromise)
    } else {
      await writePromise
    }
  }
  return prices
}
