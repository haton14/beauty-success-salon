import { describe, expect, it, vi } from 'vitest'
import type { Notice } from '../types'
import {
  buildPublicHtmlCacheControl,
  computeHtmlCacheTtl,
  DEFAULT_HTML_CACHE_TTL_SECONDS,
  isCacheablePublicPath,
  loadNoticeWithCache,
  loadPricesWithCache,
  matchPublicHtmlCache,
  PUBLIC_HTML_PATHS,
  purgePublicHtmlCaches,
  putPublicHtmlCache,
  toClientHtmlResponse,
  writeThroughNoticeCache,
  writeThroughPricesCache,
} from './cache'
import { DEFAULT_PRICES } from './prices'

const createMockCache = (): Cache & { keys: () => string[] } => {
  const store = new Map<string, Response>()
  return {
    match: async (req: RequestInfo | URL) => {
      const key = req instanceof Request ? req.url : String(req)
      const hit = store.get(key)
      return hit ? hit.clone() : undefined
    },
    put: async (req: RequestInfo | URL, res: Response) => {
      const key = req instanceof Request ? req.url : String(req)
      store.set(key, res.clone())
    },
    delete: async (req: RequestInfo | URL) => {
      const key = req instanceof Request ? req.url : String(req)
      return store.delete(key)
    },
    keys: () => Array.from(store.keys()),
  } as unknown as Cache & { keys: () => string[] }
}

const ORIGIN = 'https://success-salon.haton14.com'

describe('HTML エッジキャッシュの TTL 計算', () => {
  const now = new Date('2026-12-17T12:00:00+09:00')

  it('お知らせが無効・未設定なら既定の TTL を返す', () => {
    expect(computeHtmlCacheTtl(null, now)).toBe(DEFAULT_HTML_CACHE_TTL_SECONDS)
    expect(
      computeHtmlCacheTtl({ message: '休業', startAt: '2026-12-17T12:05:00+09:00', endAt: '', enabled: false }, now)
    ).toBe(DEFAULT_HTML_CACHE_TTL_SECONDS)
  })

  it('未来の表示開始・終了時刻がある場合は残り秒数へ自動短縮する', () => {
    const notice: Notice = {
      message: '臨時休業します',
      startAt: '2026-12-17T12:05:00+09:00', // 300秒後
      endAt: '2026-12-17T12:30:00+09:00', // 1800秒後
      enabled: true,
    }
    expect(computeHtmlCacheTtl(notice, now)).toBe(300)
  })

  it('開始時刻が過去で終了時刻のみ未来なら終了時刻までの秒数を返す', () => {
    const notice: Notice = {
      message: '臨時休業します',
      startAt: '2026-12-17T09:00:00+09:00',
      endAt: '2026-12-17T12:02:00+09:00', // 120秒後
      enabled: true,
    }
    expect(computeHtmlCacheTtl(notice, now)).toBe(120)
  })

  it('切替時刻が既定TTLより遠い場合は既定TTLを超えない', () => {
    const notice: Notice = {
      message: '臨時休業します',
      startAt: '2026-12-18T12:00:00+09:00',
      endAt: '',
      enabled: true,
    }
    expect(computeHtmlCacheTtl(notice, now)).toBe(DEFAULT_HTML_CACHE_TTL_SECONDS)
  })
})

describe('公開 HTML キャッシュと一括パージ', () => {
  it('定義済みの公開パスのみキャッシュ対象にする', () => {
    expect(isCacheablePublicPath('/')).toBe(true)
    expect(isCacheablePublicPath('/pages/sins')).toBe(true)
    expect(isCacheablePublicPath('/admin')).toBe(false)
    expect(isCacheablePublicPath('/unknown-404')).toBe(false)
  })

  it('HTMLを保存・取得し、クライアント向け Cache-Control を復元する', async () => {
    const cache = createMockCache()
    const raw = new Response('<html>top</html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=UTF-8' },
    })

    await putPublicHtmlCache(ORIGIN, '/', raw, 600, cache)
    const hit = await matchPublicHtmlCache(ORIGIN, '/', cache)
    expect(hit).not.toBeNull()
    if (!hit) throw new Error('expected cache hit')

    const clientRes = toClientHtmlResponse(hit)
    expect(clientRes.headers.get('Cache-Control')).toBe(buildPublicHtmlCacheControl(600))
    expect(clientRes.headers.get('X-Edge-Cache-TTL')).toBeNull()
    expect(await clientRes.text()).toBe('<html>top</html>')
  })

  it('purgePublicHtmlCaches は全公開6ページのキャッシュを一括削除する', async () => {
    const cache = createMockCache()
    for (const path of PUBLIC_HTML_PATHS) {
      await putPublicHtmlCache(ORIGIN, path, new Response(`<html>${path}</html>`), 3600, cache)
    }
    expect(cache.keys()).toHaveLength(PUBLIC_HTML_PATHS.length)

    await purgePublicHtmlCaches(ORIGIN, cache)
    expect(cache.keys()).toHaveLength(0)
  })
})

describe('Write-Through データキャッシュ（KVの最大60秒遅延回避）', () => {
  it('writeThroughPricesCache で上書きすると KV の古い値より優先して最新値が返る', async () => {
    const cache = createMockCache()
    const staleKv = {
      get: vi.fn(async () => ({ ...DEFAULT_PRICES, 'cut.student': 4950 })),
    } as unknown as KVNamespace

    const latest = { ...DEFAULT_PRICES, 'cut.student': 3960 }
    await writeThroughPricesCache(ORIGIN, latest, cache)

    const loaded = await loadPricesWithCache(staleKv, ORIGIN, { cache })
    expect(loaded['cut.student']).toBe(3960)
    expect(staleKv.get).not.toHaveBeenCalled()
  })

  it('キャッシュMISS時はKVから読み込み、キャッシュへ載せる', async () => {
    const cache = createMockCache()
    const kv = {
      get: vi.fn(async () => ({ ...DEFAULT_PRICES, 'cut.normal': 6000 })),
    } as unknown as KVNamespace

    const first = await loadPricesWithCache(kv, ORIGIN, { cache })
    const second = await loadPricesWithCache(kv, ORIGIN, { cache })

    expect(first['cut.normal']).toBe(6000)
    expect(second['cut.normal']).toBe(6000)
    expect(kv.get).toHaveBeenCalledTimes(1)
  })

  it('お知らせも Write-Through で即時反映される', async () => {
    const cache = createMockCache()
    const staleKv = {
      get: vi.fn(async () => ({ message: '古いお知らせ', startAt: '', endAt: '', enabled: true })),
    } as unknown as KVNamespace

    const latest: Notice = { message: '新しいお知らせ', startAt: '', endAt: '', enabled: true }
    await writeThroughNoticeCache(ORIGIN, latest, cache)

    const loaded = await loadNoticeWithCache(staleKv, ORIGIN, { cache })
    expect(loaded).toEqual(latest)
    expect(staleKv.get).not.toHaveBeenCalled()
  })
})
