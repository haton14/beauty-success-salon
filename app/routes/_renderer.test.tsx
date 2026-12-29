import type { Hono } from 'hono'
import { createHono } from 'honox/factory'
import { describe, expect, it, vi } from 'vitest'
import type { AppEnv } from '../types'

vi.mock('honox/server', () => ({
  Link: ({ href, rel }: { href: string; rel: string }) => <link href={href} rel={rel} />,
  Script: ({ src, async: isAsync }: { src: string; async?: boolean }) => <script src={src} async={isAsync} />,
}))

import renderer from './_renderer'

const renderWithRenderer = async (path = '/'): Promise<string> => {
  const app = createHono()
  app.use('*', renderer)
  app.get('*', (c) => c.render(<main>content</main>))
  const res = await app.request(`https://success-salon.haton14.com${path}`)
  return res.text()
}

describe('ルートレンダラーのSEO・構造化データ', () => {
  it('デフォルトのtitleとmeta descriptionに鹿嶋市とカット・カラー・酸性ストレートが含まれる', async () => {
    const html = await renderWithRenderer('/')

    expect(html).toContain(
      '<title>美容室success | 茨城県鹿嶋市の美容室（ドライカット・カラー・酸性ストレート）</title>'
    )
    expect(html).toContain('茨城県鹿嶋市の美容室success')
    expect(html).toContain('ドライカット')
    expect(html).toContain('ヘアカラー')
    expect(html).toContain('sins酸性ストレート')
  })

  it('HairSalonのJSON-LDに地域・専門性・主要メニューが含まれる', async () => {
    const html = await renderWithRenderer('/')
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    expect(match?.[1]).toBeTruthy()
    if (!match?.[1]) {
      throw new Error('JSON-LD script tag not found')
    }

    const jsonLd = JSON.parse(match[1]) as {
      '@type': string
      areaServed: { name: string }
      knowsAbout: string[]
      hasOfferCatalog: { itemListElement: Array<{ price: string; itemOffered: { name: string } }> }
    }
    expect(jsonLd['@type']).toBe('HairSalon')
    expect(jsonLd.areaServed.name).toBe('鹿嶋市')
    expect(jsonLd.knowsAbout).toContain('ドライカット')
    expect(jsonLd.knowsAbout).toContain('酸性カラー')
    expect(jsonLd.hasOfferCatalog.itemListElement.map((item) => item.itemOffered.name)).toEqual(
      expect.arrayContaining(['ドライカット', 'ダメージを抑えたヘアカラー', 'sins 酸性ストレート'])
    )
    const dryCutOffer = jsonLd.hasOfferCatalog.itemListElement.find((item) => item.itemOffered.name === 'ドライカット')
    expect(dryCutOffer?.price).toBe('5500')
  })

  it('Contextに上書き価格があればJSON-LDの主要メニュー価格に反映される', async () => {
    const { DEFAULT_PRICES } = await import('../lib/prices')
    // createHono() は Env ジェネリクスを受け付けないため、Context 変数の型付けのためにキャストする
    const app = createHono() as unknown as Hono<AppEnv>
    app.use('*', async (c, next) => {
      c.set('prices', { ...DEFAULT_PRICES, 'cut.normal': 6000, 'spa.dry_30': 3500 })
      await next()
    })
    app.use('*', renderer)
    app.get('*', (c) => c.render(<main>content</main>))

    const res = await app.request('https://success-salon.haton14.com/')
    const html = await res.text()
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    if (!match?.[1]) throw new Error('JSON-LD script tag not found')

    const jsonLd = JSON.parse(match[1]) as {
      hasOfferCatalog: { itemListElement: Array<{ price: string; itemOffered: { name: string } }> }
    }
    expect(jsonLd.hasOfferCatalog.itemListElement.find((i) => i.itemOffered.name === 'ドライカット')?.price).toBe(
      '6000'
    )
    expect(jsonLd.hasOfferCatalog.itemListElement.find((i) => i.itemOffered.name === 'ドライヘッドスパ')?.price).toBe(
      '3500'
    )
  })
})
