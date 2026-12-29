import type { Child } from 'hono/jsx'
import type { PriceMap } from '../lib/prices'

// ナビゲーション関連
export type NavLink = {
  href: string
  label: string
  key: string
}

// ページキー
export type PageKey = 'sins' | 'eyelash' | 'kimono' | 'staff' | 'head-spa'

// 店舗情報
export type ShopInfo = {
  name: string
  postalCode: string
  address: string
  tel: string
  telHref: string
}

// SNSリンク
export type SocialLink = {
  name: string
  url: string
  icon: 'blog' | 'instagram'
}

// 営業時間
export type BusinessHour = {
  label: string
  time: string
}

// FAQ
export type FAQItemType = {
  question: string
  answer: string
}

// お知らせ（臨時休業など）。startAt/endAt は +09:00 オフセット付きISO文字列、または空文字。
export type Notice = {
  message: string
  startAt: string
  endAt: string
  enabled: boolean
}

// Cloudflare Workers のバインディング（wrangler.toml と対応）
export type Bindings = {
  NOTICE: KVNamespace
}

// Hono の Env。_middleware.ts が Context へ載せる値を Variables で型付けする。
// Hono v5 では declare module 'hono' による ContextVariableMap の拡張が効かないため、
// グローバルなモジュール拡張ではなく Env のジェネリクスで型を流す。
export type AppEnv = {
  Bindings: Bindings
  Variables: {
    activeNotice: Notice | null
    prices: PriceMap
  }
}

// コンポーネント共通Props
export type LayoutProps = {
  children: Child
  currentPage?: PageKey
  showFullFooter?: boolean
}

export type HeaderProps = {
  currentPage?: PageKey
}

export type FooterProps = {
  showFullInfo?: boolean
}
