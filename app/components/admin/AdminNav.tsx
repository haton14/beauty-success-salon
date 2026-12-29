import type { FC } from 'hono/jsx'

type AdminTab = 'notice' | 'prices'

type AdminNavProps = {
  activeTab: AdminTab
  title: string
  userEmail: string | null
}

const TAB_ITEMS: ReadonlyArray<{ key: AdminTab; href: string; label: string }> = [
  { key: 'notice', href: '/admin', label: 'お知らせ' },
  { key: 'prices', href: '/admin/prices', label: '料金変更' },
]

export const AdminNav: FC<AdminNavProps> = ({ activeTab, title, userEmail }) => (
  <header class="mb-6 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-baseline gap-4">
        <h1 class="text-2xl font-bold text-gray-900">{title}</h1>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          class="text-sm font-medium text-blue-700 hover:text-brand-strong underline whitespace-nowrap"
        >
          トップページを見る ↗
        </a>
      </div>
      {userEmail && <span class="text-xs sm:text-sm text-gray-500 break-all">{userEmail}</span>}
    </div>

    <nav aria-label="管理メニュー" class="grid grid-cols-2 gap-2 rounded-2xl bg-gray-200/80 p-1.5">
      {TAB_ITEMS.map((tab) => {
        const isActive = tab.key === activeTab
        return (
          <a
            key={tab.key}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            class={`flex min-h-12 items-center justify-center rounded-xl px-4 py-3 text-base sm:text-lg font-bold transition-colors ${
              isActive ? 'bg-white text-brand-strong shadow-sm' : 'text-gray-700 hover:bg-white/60 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </a>
        )
      })}
    </nav>
  </header>
)
