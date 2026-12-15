# AGENTS.md

このリポジトリでの Antigravity（agy）との作業履歴から抽出した、今後も参照すべきつまづき・回避策のまとめ。

## 1. Git / PR 運用

- **`main` ブランチへ直接 push しない（保護ブランチ）**
  - `main` は PR ＋ ステータスチェック `ci` が必須の保護ブランチのため、`git push origin main` は `GH006` で拒否される。
  - 「commit push」等を依頼された場合も、`main` に直接コミットせず**最初から作業ブランチ（`feat/...`, `fix/...`, `chore/...`）を切って commit → push → `gh pr create`** で進める。
- **一時メモを誤ってステージングしない**
  - ワークスペース直下に一時的な指示書や下書き（`task.md`, `draft.md` 等）が置かれることがある。`git add .` は避け、`git status` で確認したうえで対象パスを明示してステージングする。
- **旧リポジトリ URL のリダイレクト警告**
  - リモート `origin` が旧名（`success-salon-astro.git`）を指しており push 時に移転メッセージが出るが、新リポジトリ（`haton14/beauty-success-salon`）へ正常にリダイレクトされる。

## 2. テスト・型チェック・Lint

- **`app/routes/_renderer.tsx` のテストでは `honox/server` をモックする**
  - モックなしで `createHono()` から `_renderer.tsx` を実行すると、`honox/server` の `<Link>` / `<Script>` が失敗して `Internal Server Error`（500）になる。
  - `vi.mock('honox/server', ...)` で `Link` / `Script` をモックしてから `import renderer from './_renderer'` する（実装例: `app/routes/_renderer.test.tsx`）。
- **`noUncheckedIndexedAccess: true` での添字アクセス**
  - `tsconfig.json` で `noUncheckedIndexedAccess: true` が有効なため、正規表現のキャプチャ結果等に `match![1]` を使っても `string | undefined` となり `pnpm typecheck` が `TS2345` で落ちる。
  - `if (!match?.[1]) throw new Error(...)` のように型ガードで明示的に絞り込む。
- **Biome フォーマット規約（`lineWidth: 120` 等）**
  - 新規テストファイル作成や大きめの編集後は 120 文字超え等で `pnpm lint`（`biome check .`）に引っかかりやすい。チェックが落ちたら `pnpm lint:fix` または規約（シングルクォート・セミコロンなし・ES5 末尾カンマ・幅 120）に合わせて整形する。

## 3. UI・マークアップ修正時の確認

- **見出し階層と既存コンポーネント・テストの整合**
  - ページ内は見出しレベル（`h1` → `h2` → `h3` → `h4`）を飛ばさない。`MenuCard` は `h3`、`FAQItem` は内部で `h4` を使うため、FAQ をグループ化するときは親見出しを `h3` にすると既存コンポーネント・テストを壊さず階層を保てる。
  - ページ内アンカー先（`id` 付きカード等）には `scroll-mt-20` を付与して固定ヘッダーとの重なりを防ぐ。
  - 隣接セクションの背景色（`bg-white` / `bg-gray-50` 等）が連続しないよう全体の背景リズムも確認する。
  - トップページやナビ構造を変更した際は `app/routes/index.test.tsx`・`app/components/common/Header.test.tsx`・`app/components/pages/home/MenuCard.test.tsx` 等のアサーションも合わせて更新する。

## 4. この環境で agy からコマンドを実行するときの挙動

- **`node` / `pnpm` は標準サンドボックス内で見つからない**
  - `node` / `pnpm` が `mise` 管理（ホーム配下）のため、サンドボックス内では `pnpm` が `operation not permitted`、`./node_modules/.bin/*` も `exec: node: not found` で失敗する。
  - `./node_modules/.bin/vitest` 等へ書き換えて再試行しても同じく失敗するため無駄に迂回せず、正規の `pnpm` コマンドを使う。
- **検証コマンドはまとめて実行する**
  - 変更後の検証は `pnpm test` / `pnpm typecheck` / `pnpm lint` / `pnpm build` をバラバラに何度も往復せず、一連の検証としてまとめて実行する。
- **`git` / `gh` のサンドボックス挙動**
  - `git` の読み取り系（`status`, `log`, `diff`, `branch --show-current`）はサンドボックス内でも実行可能（`/Users/haton14/dotfiles/git/ignore` への `Operation not permitted` 警告は無害）。
  - `git` の書き込み系（`.git/*.lock` 作成を伴う `add` / `commit` / `checkout -b` / `branch -f` やネットワークを伴う `push`）および `gh`（`dotfiles/gh/config.yml` 参照）はサンドボックス外での実行が必要になる。
