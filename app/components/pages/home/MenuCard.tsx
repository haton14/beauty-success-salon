import type { Child, FC } from 'hono/jsx'
import { Button } from '../../common/Button'
import { Card } from '../../common/Card'

type Props = {
  id?: string
  title: string
  children: Child
  note?: string
  linkHref?: string
  linkText?: string
}

export const MenuCard: FC<Props> = ({ id, title, children, note, linkHref, linkText }) => {
  return (
    <Card id={id} padding="lg" className={id ? 'scroll-mt-20' : ''}>
      <h3 class="text-heading-3 mb-6 text-brand-strong border-b-2 border-brand-subtle pb-3">{title}</h3>
      <div class="grid md:grid-cols-2 gap-x-8 gap-y-4">{children}</div>
      {note && <p class="text-sm text-gray-500 mt-3">{note}</p>}
      {linkHref && linkText && (
        <div class="mt-4">
          <Button href={linkHref} size="sm">
            {linkText}
          </Button>
        </div>
      )}
    </Card>
  )
}
