import { createRoute } from 'honox/factory'
import { Button, PhoneButton } from '../components/common/Button'
import { Card } from '../components/common/Card'
import { SectionHeader } from '../components/common/Heading'
import { Layout } from '../components/common/Layout'
import { SalonImage } from '../components/common/SalonImage'
import { FAQItem } from '../components/pages/home/FAQItem'
import { MenuCard } from '../components/pages/home/MenuCard'
import { PriceItem } from '../components/pages/home/PriceItem'
import {
  ACCESS_INFO,
  BUSINESS_HOURS,
  CUT_COLOR_FAQ,
  GOOGLE_MAPS_EMBED_URL,
  LINE_URL,
  SHOP_INFO,
  SINS_FAQ,
} from '../constants'
import {
  formatCatalogPrice,
  formatYen,
  getPricesFromContext,
  getShichigosanTotal,
  getSinsPriceItems,
} from '../lib/prices'
import { getYearsInBusiness } from '../utils'

export default createRoute((c) => {
  const prices = getPricesFromContext(c)
  const sinsPrices = getSinsPriceItems(prices)

  return c.render(
    <Layout showFullFooter>
      <h1 class="sr-only">茨城県鹿嶋市の美容室success | ドライカット・ダメージレスカラー・sins酸性ストレート</h1>

      {/* コンセプト */}
      <section id="concept" class="py-16 bg-white">
        <div class="container mx-auto px-4">
          <SectionHeader title="Concept" />
          <div class="max-w-3xl mx-auto text-center">
            <p class="text-gray-600 leading-relaxed mb-8">
              飾らない雰囲気で、長く通っていただける美容室を続けて{getYearsInBusiness() + 1}年目になりました。
            </p>
            <p class="text-gray-600 leading-relaxed">ダメージを極力出さずに</p>
            <p class="text-gray-600 leading-relaxed">普段のお手入れを扱いやすく</p>
            <p class="text-gray-600 leading-relaxed">美髪へと導く</p>
            <p class="text-gray-600 leading-relaxed mt-4">最高の技術、知識を提供いたします。</p>
            <div class="mt-8">
              <Button href="/pages/staff" variant="secondary">
                スタッフ紹介を見る
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 外観・内観 */}
      <section class="py-16 bg-gray-50">
        <div class="container mx-auto px-4">
          <div class="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div class="rounded-2xl overflow-hidden shadow-lg aspect-video">
              <SalonImage
                file="exterior.avif"
                alt="美容室successの外観"
                width={1282}
                height={961}
                eager
                className="w-full h-full object-cover"
              />
            </div>
            <div class="rounded-2xl overflow-hidden shadow-lg aspect-video">
              <SalonImage
                file="interior.avif"
                alt="美容室successの内観"
                width={1282}
                height={961}
                eager
                priority={false}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* カット・カラーへのこだわり */}
      <section id="commitment" class="py-16 bg-white">
        <div class="container mx-auto px-4">
          <SectionHeader
            title="カット・カラーへのこだわり"
            subtitle="毎日の扱いやすさと、繰り返し楽しめる美しい髪のために"
          />

          <div class="max-w-4xl mx-auto space-y-8">
            {/* ドライカット */}
            <article class="bg-gray-50 rounded-2xl p-6 md:p-8 shadow-lg">
              <p class="text-xs font-bold tracking-widest text-brand uppercase mb-2">CUT</p>
              <h3 class="text-heading-3 text-brand-strong border-b-2 border-brand-subtle pb-3 mb-6">
                髪質を活かす、こだわりのドライカット
              </h3>
              <div class="space-y-4 text-gray-700 leading-relaxed">
                <p>一人ひとりの髪質やクセ、毛流れを丁寧に見極め、自然でまとまりやすいスタイルをご提案します。</p>
                <p>
                  すきバサミで毛量を減らすと、毛先の重さが失われ、髪が広がったり、ヘアスタイルがまとまりにくくなったりすることがあります。
                </p>
                <p>
                  当店では、すきバサミを極力使用せず、ハサミだけで丁寧に毛量調整を行います。毛先に適度な重さを残しながら、髪本来のクセや毛流れを活かし、自然なまとまりと軽やかな動きのあるスタイルに仕上げます。
                </p>
                <p>
                  カット直後の美しさだけでなく、髪が伸びてからのまとまりやすさも考えてカットすることで、
                  <strong class="text-gray-900 font-bold">2〜3か月経っても扱いやすいヘアスタイル</strong>
                  を目指します。
                </p>
                <p>ご自宅でも簡単にスタイリングできる、再現性と持続性を大切にしたドライカットです。</p>
              </div>
              <div class="mt-6 pt-6 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p class="text-sm text-gray-600">
                  カット{' '}
                  <span class="text-lg font-bold text-brand-strong">{formatCatalogPrice(prices, 'cut.normal')}</span>
                  <span class="ml-1">（シャンプー・ブロー込）</span>
                </p>
                <Button href="#menu-cut" variant="secondary" size="sm">
                  カット料金を見る
                </Button>
              </div>
            </article>

            {/* ヘアカラー */}
            <article class="bg-gray-50 rounded-2xl p-6 md:p-8 shadow-lg">
              <p class="text-xs font-bold tracking-widest text-brand uppercase mb-2">COLOR</p>
              <h3 class="text-heading-3 text-brand-strong border-b-2 border-brand-subtle pb-3 mb-6">
                髪への負担を抑える、こだわりのヘアカラー
              </h3>
              <div class="space-y-4 text-gray-700 leading-relaxed">
                <p>
                  髪の状態に合わせて、
                  <strong class="text-gray-900 font-bold">根元と毛先でカラー剤を使い分けています</strong>。
                </p>
                <p>新しく伸びた根元には、髪を明るくし、しっかりと色を入れるためにアルカリカラーを使用します。</p>
                <p>
                  すでに染めている中間から毛先は、繰り返しアルカリカラーを使用することでダメージが蓄積し、パサつきやツヤの低下につながります。
                </p>
                <p>
                  そのため、中間から毛先には、髪への負担を抑えながら色味を補うことができる酸性カラーを使用しています。
                </p>
                <p>
                  繰り返しヘアカラーを楽しんでいただけるよう、髪へのダメージをできるだけ抑え、美しい色と自然なツヤ、なめらかな手触りを大切にしています。
                </p>
              </div>
              <div class="mt-6 pt-6 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p class="text-sm text-gray-600">
                  カラー＋カット{' '}
                  <span class="text-lg font-bold text-brand-strong">
                    {formatCatalogPrice(prices, 'color.with_cut')}
                  </span>
                  <span class="ml-1">／ カラーのみ {formatCatalogPrice(prices, 'color.only')}</span>
                </p>
                <Button href="#menu-color" variant="secondary" size="sm">
                  カラー料金を見る
                </Button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* sins 酸性ストレート */}
      <section id="sins" class="py-16 bg-blue-50/50">
        <div class="container mx-auto px-4">
          <SectionHeader
            title="sins 酸性ストレート"
            catchphrase="従来の縮毛矯正よりワンランク上の縮毛矯正"
            subtitle="茨城県で一番最初に導入。髪質に合わせたオーダーメイドのストレートで、時間が経ってもきれいに素敵でいられる、再現性の高い技術にこだわっています。"
          />

          <div class="max-w-3xl mx-auto">
            <div class="rounded-2xl overflow-hidden shadow-lg mb-8">
              <SalonImage
                file="sins-before-after.avif"
                alt="sins酸性ストレート before/after"
                width={1280}
                height={1280}
              />
            </div>

            <div class="text-center">
              <div class="grid md:grid-cols-2 gap-4 mb-8">
                <div class="bg-white rounded-xl p-4 shadow-lg">
                  <h3 class="font-bold mb-2">このような方に</h3>
                  <p class="text-sm text-gray-600">艶髪で、綺麗な髪質を求める方</p>
                </div>
                <div class="bg-white rounded-xl p-4 shadow-lg">
                  <h3 class="font-bold mb-2">特徴</h3>
                  <p class="text-sm text-gray-600">一人一人に合わせた調合・柔らかな仕上がり</p>
                </div>
              </div>

              <div class="bg-white rounded-xl p-6 mb-8 shadow-lg">
                <p class="text-lg font-bold text-brand-strong mb-3">料金</p>
                <div class="space-y-1 md:space-y-0">
                  {sinsPrices.map((item) => (
                    <p key={item.label} class="text-gray-700 md:hidden">
                      {item.label} {item.price}
                    </p>
                  ))}
                  <p class="text-gray-700 hidden md:block">
                    {sinsPrices.map((item) => `${item.label} ${item.price}`).join(' / ')}
                  </p>
                </div>
                <p class="text-sm text-gray-500 mt-2">※カット・シャンプー・ブロー込み</p>
              </div>

              <div class="flex flex-col sm:flex-row gap-4 items-center justify-center">
                <Button href="/pages/sins" className="w-44">
                  詳しく見る →
                </Button>
                <Button href="#contact" variant="secondary" className="w-44">
                  ご予約はこちら
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* メニュー */}
      <section id="menu" class="py-16 bg-gray-50">
        <div class="container mx-auto px-4">
          <SectionHeader title="Menu & Price" />

          <div class="text-center -mt-8 mb-12 text-gray-600">
            <p>価格は全て税込みです</p>
            <p>お支払い方法は現金のみとなっております</p>
          </div>

          <div class="max-w-5xl mx-auto space-y-12">
            <MenuCard id="menu-cut" title="カット">
              <PriceItem
                name="カット"
                price={formatCatalogPrice(prices, 'cut.normal')}
                note="（シャンプー・ブロー込）"
              />
              <PriceItem name="幼児カット" price={formatCatalogPrice(prices, 'cut.child')} />
              <PriceItem
                name="小中高校生"
                price={formatCatalogPrice(prices, 'cut.student')}
                note="（シャンプー・ブロー込）"
              />
              <PriceItem name="前髪カット" price={formatCatalogPrice(prices, 'cut.bangs')} />
              <PriceItem name="眉カット" price={formatCatalogPrice(prices, 'cut.eyebrow')} />
            </MenuCard>

            <MenuCard id="menu-color" title="カラー" note="※上記料金はシャンプー・ブロー込み">
              <PriceItem name="カラー＋カット" price={formatCatalogPrice(prices, 'color.with_cut')} />
              <PriceItem name="カラーのみ（全体）" price={formatCatalogPrice(prices, 'color.only')} />
              <PriceItem name="マニキア＋カット" price={formatCatalogPrice(prices, 'color.manicure_with_cut')} />
              <PriceItem name="マニキアのみ" price={formatCatalogPrice(prices, 'color.manicure_only')} />
              <PriceItem name="ヘナ＋カット" price={formatCatalogPrice(prices, 'color.henna_with_cut')} />
              <PriceItem name="ヘナのみ" price={formatCatalogPrice(prices, 'color.henna_only')} />
            </MenuCard>

            <MenuCard
              title="ストレート"
              note="※上記料金はカット・シャンプー・ブロー込み"
              linkHref="/pages/sins"
              linkText="sins酸性ストレートを詳しく見る"
            >
              {sinsPrices.map((item) => (
                <PriceItem key={item.label} name={`sins 酸性ストレート（${item.label}）`} price={item.price} />
              ))}
            </MenuCard>

            <MenuCard title="パーマ" note="※上記料金はカット・シャンプー・ブロー込み">
              <PriceItem name="パーマ" price={formatCatalogPrice(prices, 'perm.normal')} />
              <PriceItem name="エアパーマ" price={formatCatalogPrice(prices, 'perm.air')} />
              <PriceItem name="ツイストパーマ" price={formatCatalogPrice(prices, 'perm.twist')} />
              <PriceItem name="スパイラルパーマ" price={formatCatalogPrice(prices, 'perm.spiral')} />
              <PriceItem name="ツイストスパイラルパーマ" price={formatCatalogPrice(prices, 'perm.twist_spiral')} />
            </MenuCard>

            <MenuCard
              title="ヘッドスパ"
              note="※ドライヘッドスパは女性限定・完全個室"
              linkHref="/pages/head-spa"
              linkText="ヘッドスパを詳しく見る"
            >
              <PriceItem name="ドライヘッドスパ (30分)" price={formatCatalogPrice(prices, 'spa.dry_30')} />
              <PriceItem name="ドライヘッドスパ (60分)" price={formatCatalogPrice(prices, 'spa.dry_60')} />
              <PriceItem name="水のヘッドスパ (15分)" price={formatCatalogPrice(prices, 'spa.water_15')} />
            </MenuCard>

            <MenuCard title="ヘアセット・着付け" linkHref="/pages/kimono" linkText="ヘアセット・着付けを詳しく見る">
              <PriceItem name="ヘアセット" price={formatCatalogPrice(prices, 'kimono.hair_set')} />
              <PriceItem name="メイク" price={formatCatalogPrice(prices, 'kimono.makeup')} />
              <PriceItem name="着付け（振袖）" price={formatCatalogPrice(prices, 'kimono.furisode')} />
              <PriceItem name="着付け（留袖、訪問着、袴）" price={formatCatalogPrice(prices, 'kimono.tomesode')} />
              <PriceItem
                name="成人式(振袖着付け、ヘアセット、メイク)"
                price={formatCatalogPrice(prices, 'kimono.seijinshiki')}
              />
              <PriceItem
                name="七五三着付け(ヘアセット、着付け、メイク)"
                price={formatYen(getShichigosanTotal(prices))}
              />
              <PriceItem name="浴衣（着付け、ヘアセット）" price={formatCatalogPrice(prices, 'kimono.yukata')} />
            </MenuCard>

            <MenuCard title="まつ毛パーマ" linkHref="/pages/eyelash" linkText="まつ毛パーマを詳しく見る">
              <PriceItem name="まつ毛パーマ" price={formatCatalogPrice(prices, 'eyelash.perm')} />
              <div class="md:col-span-2">
                <SalonImage
                  file="eyelash-main.avif"
                  alt="まつ毛パーマの施術例"
                  width={1303}
                  height={1256}
                  className="rounded-xl shadow-lg w-full max-w-md mx-auto"
                />
              </div>
            </MenuCard>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section class="py-16 bg-white">
        <div class="container mx-auto px-4">
          <SectionHeader title="よくあるご質問" />
          <div class="max-w-4xl mx-auto space-y-12">
            <div>
              <h3 class="text-heading-3 text-gray-800 mb-6 text-center">カット・カラーについて</h3>
              <div class="space-y-6">
                {CUT_COLOR_FAQ.map((faq) => (
                  <FAQItem key={faq.question} question={faq.question} answer={faq.answer} />
                ))}
              </div>
            </div>
            <div>
              <h3 class="text-heading-3 text-gray-800 mb-6 text-center">sins 酸性ストレートについて</h3>
              <div class="space-y-6">
                {SINS_FAQ.map((faq) => (
                  <FAQItem key={faq.question} question={faq.question} answer={faq.answer} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 予約セクション */}
      <section id="contact" class="py-16 bg-gray-100">
        <div class="container mx-auto px-4">
          <SectionHeader title="ご予約・お問い合わせ" />

          <div class="max-w-4xl mx-auto">
            <div class="grid md:grid-cols-2 gap-8">
              <Card padding="lg" className="text-center">
                <h3 class="text-heading-3 font-semibold mb-4">電話予約</h3>
                <PhoneButton href={SHOP_INFO.telHref} className="text-2xl">
                  {SHOP_INFO.tel}
                </PhoneButton>
              </Card>

              <Card padding="lg" className="text-center">
                <h3 class="text-heading-3 font-semibold mb-4">LINE公式アカウント</h3>
                <PhoneButton href={LINE_URL} variant="line" target="_blank" className="text-xl">
                  LINEから予約する
                </PhoneButton>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* 営業時間・アクセス */}
      <section id="access" class="py-16 bg-white">
        <div class="container mx-auto px-4">
          <SectionHeader title="営業時間・アクセス" />

          <div class="max-w-4xl mx-auto">
            <div class="bg-gray-50 rounded-2xl p-8 shadow-lg">
              <div class="grid md:grid-cols-2 gap-8">
                <div>
                  <h3 class="text-xl font-semibold mb-4">営業時間</h3>
                  <ul class="space-y-2 text-gray-600 mb-8">
                    {BUSINESS_HOURS.map((hour) => (
                      <li key={hour.label} class="flex justify-between">
                        <span>{hour.label}</span>
                        <span>{hour.time}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 class="text-xl font-semibold mb-4">住所</h3>
                  <address class="not-italic">
                    <p class="text-gray-600 mb-2">{SHOP_INFO.postalCode}</p>
                    <p class="text-gray-600 mb-8">{SHOP_INFO.address}</p>
                  </address>

                  <h3 class="text-xl font-semibold mb-4">アクセス</h3>
                  <p class="text-gray-600">{ACCESS_INFO.parking}</p>
                  <ul class="text-gray-600">
                    {ACCESS_INFO.stations.map((station) => (
                      <li key={station}>{station}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div class="mt-8">
                <iframe
                  src={GOOGLE_MAPS_EMBED_URL}
                  title="美容室successの地図（Googleマップ）"
                  width="100%"
                  height="350"
                  allowfullscreen
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                  class="rounded-xl shadow-lg border-0"
                ></iframe>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>,
    { title: '美容室success | 茨城県鹿嶋市の美容室（ドライカット・カラー・酸性ストレート）' }
  )
})
