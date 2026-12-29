import { jsxRenderer, useRequestContext } from 'hono/jsx-renderer'
import { Link, Script } from 'honox/server'
import { IMAGE_BASE_URL, LINE_URL, SHOP_INFO, SITE_URL, SOCIAL_LINKS } from '../constants'
import { getPricesFromContext, type PriceMap } from '../lib/prices'

const DEFAULT_TITLE = '美容室success | 茨城県鹿嶋市の美容室（ドライカット・カラー・酸性ストレート）'
const DEFAULT_DESCRIPTION =
  '茨城県鹿嶋市の美容室success。すきバサミに頼らない再現性の高いドライカットと、根元と毛先で薬剤を使い分けるダメージを抑えたヘアカラー、sins酸性ストレートが好評。飾らない雰囲気で長く通える夫婦で営む美容室です。'
const OGP_IMAGE_URL = `${SITE_URL}/ogp.jpg`

// ローカル検索・AI検索向けの構造化データ（LocalBusiness > HairSalon）
const buildJsonLd = (prices: PriceMap) => ({
  '@context': 'https://schema.org',
  '@type': 'HairSalon',
  name: SHOP_INFO.name,
  description:
    '茨城県鹿嶋市の美容室success。すきバサミを極力使わず2〜3か月扱いやすいスタイルを目指すドライカットと、根元にアルカリカラー・毛先に酸性カラーを使い分けるダメージを抑えたヘアカラー、茨城県初導入のsins酸性ストレートを提供。1998年創業、夫婦で営む美容室です。',
  url: SITE_URL,
  image: `${IMAGE_BASE_URL}/exterior.avif`,
  telephone: '+81-299-69-7700',
  address: {
    '@type': 'PostalAddress',
    postalCode: '311-2222',
    addressRegion: '茨城県',
    addressLocality: '鹿嶋市',
    streetAddress: '小山1072-88',
  },
  areaServed: {
    '@type': 'City',
    name: '鹿嶋市',
    containedInPlace: {
      '@type': 'AdministrativeArea',
      name: '茨城県',
    },
  },
  knowsAbout: [
    'ドライカット',
    'すきバサミを使わないカット',
    '再現性の高いカット',
    'ダメージを抑えたヘアカラー',
    '酸性カラー',
    'sins酸性ストレート',
    'ドライヘッドスパ',
  ],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: '主要メニュー',
    itemListElement: [
      {
        '@type': 'Offer',
        price: String(prices['cut.normal']),
        priceCurrency: 'JPY',
        itemOffered: {
          '@type': 'Service',
          name: 'ドライカット',
          description:
            'すきバサミを極力使わずハサミだけで丁寧に毛量調整を行い、髪質やクセを活かして2〜3か月経っても扱いやすいスタイルを目指します（シャンプー・ブロー込）。',
        },
      },
      {
        '@type': 'Offer',
        price: String(prices['color.only']),
        priceCurrency: 'JPY',
        itemOffered: {
          '@type': 'Service',
          name: 'ダメージを抑えたヘアカラー',
          description:
            '新しく伸びた根元にはアルカリカラー、すでに染めている中間〜毛先には酸性カラーを使い分け、髪への負担を抑えながら美しい色とツヤを保ちます（シャンプー・ブロー込）。',
        },
      },
      {
        '@type': 'Offer',
        price: String(prices['sins.short']),
        priceCurrency: 'JPY',
        itemOffered: {
          '@type': 'Service',
          name: 'sins 酸性ストレート',
          description:
            '茨城県初導入。髪に優しい弱酸性の薬剤でダメージを最小限に抑え、柔らかく自然な艶髪ストレートへ導きます（カット・シャンプー・ブロー込）。',
        },
      },
      {
        '@type': 'Offer',
        price: String(prices['spa.dry_30']),
        priceCurrency: 'JPY',
        itemOffered: {
          '@type': 'Service',
          name: 'ドライヘッドスパ',
          description: '女性限定・完全個室のオールハンドによるドライヘッドスパ。',
        },
      },
    ],
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      // 定休日: 火曜日・第一月曜日（第一月曜日は表現できないため通常営業日として記載）
      dayOfWeek: ['Monday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '09:00',
      closes: '19:00',
    },
  ],
  sameAs: SOCIAL_LINKS.map((link) => link.url).concat(LINE_URL),
})

export default jsxRenderer(({ children, title, description, noindex }) => {
  const c = useRequestContext()
  const pageTitle = title || DEFAULT_TITLE
  const pageDescription = description || DEFAULT_DESCRIPTION
  const canonicalUrl = `${SITE_URL}${c.req.path === '/' ? '/' : c.req.path}`
  const jsonLd = buildJsonLd(getPricesFromContext(c))

  return (
    <html lang="ja">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        {/* Google Search Console 所有権確認 */}
        <meta name="google-site-verification" content="TtRbVO7jsn2DdRzSxQnM533kT8MvdO3uJPKjKwDo_EE" />
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        {/* ファビコン: SVG対応ブラウザはSVG、非対応環境は.icoにフォールバック */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* 404等はインデックス対象外。存在しないURLへのcanonicalも出さない */}
        {noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={canonicalUrl} />}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SHOP_INFO.name} />
        <meta property="og:locale" content="ja_JP" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={OGP_IMAGE_URL} />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="preconnect" href={IMAGE_BASE_URL} />
        {/* JSON.stringify は </script> をエスケープしないため < を明示的に無害化する */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
        <Link href="/app/style.css" rel="stylesheet" />
        <Script src="/app/client.ts" async />
      </head>
      <body>{children}</body>
    </html>
  )
})
