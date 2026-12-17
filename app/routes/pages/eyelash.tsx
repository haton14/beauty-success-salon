import { createRoute } from 'honox/factory'
import { Card } from '../../components/common/Card'
import { CTA } from '../../components/common/CTA'
import { Heading } from '../../components/common/Heading'
import { Layout } from '../../components/common/Layout'
import { PageHeader } from '../../components/common/PageHeader'
import { SalonImage } from '../../components/common/SalonImage'
import { formatCatalogPrice, getPricesFromContext } from '../../lib/prices'

export default createRoute((c) => {
  const prices = getPricesFromContext(c)

  return c.render(
    <Layout currentPage="eyelash" showFullFooter>
      <PageHeader title="まつ毛パーマ" bgGradient="from-pink-50 to-white" />

      {/* メイン写真 */}
      <section class="py-16 bg-white">
        <div class="container mx-auto px-4">
          <div class="max-w-2xl mx-auto rounded-2xl overflow-hidden shadow-lg">
            <SalonImage file="eyelash-main.avif" alt="まつ毛パーマ 施術例" width={1303} height={1256} eager />
          </div>
        </div>
      </section>

      {/* 説明・料金 */}
      <section class="py-16 bg-gray-50">
        <div class="container mx-auto px-4">
          <div class="max-w-3xl mx-auto">
            <Card padding="lg" className="text-center">
              <p class="text-gray-700 leading-relaxed mb-8">
                施術全体のお時間は1時間ほどです。
                <br />
                お好みに応じて、ご対応いたしております。
                <br />
                長持ちすると好評のまつ毛パーマをぜひお試しくださいませ。
              </p>
              <p class="text-4xl font-bold text-brand-strong">{formatCatalogPrice(prices, 'eyelash.perm')}</p>
            </Card>
          </div>
        </div>
      </section>

      {/* 施術例写真 */}
      <section class="py-16 bg-white">
        <div class="container mx-auto px-4">
          <div class="max-w-4xl mx-auto">
            <Heading level={2} centered className="mb-8">
              施術例
            </Heading>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} class="rounded-2xl overflow-hidden shadow-lg">
                  <SalonImage file={`eyelash-${n}.avif`} alt={`まつ毛パーマ 施術例${n}`} width={1108} height={1477} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <CTA bgColor="bg-pink-50" />
    </Layout>,
    {
      title: 'まつ毛パーマ | 美容室success',
      description:
        '長持ちすると好評のまつ毛パーマ。施術時間は約1時間、お好みに応じてご対応いたします。茨城県鹿嶋市の美容室success。',
    }
  )
})
