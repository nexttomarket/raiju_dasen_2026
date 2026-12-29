# 打線メーカー

2026年にアップされた動画から9本を選んで、打順とポジションをきめて、スコアボード風の画像をつくるWebアプリです。
対象チャンネル: `@user-raiju`

## しくみ

- `index.html` / `style.css` / `app.js` だけの静的サイトです。
- 動画リストとサムネイルは GitHub Actions が毎日 日本時間4:00ごろに取得して、サイトと一緒に公開します。
- 画像の生成・保存は、見る人のブラウザの中だけで行います。

## 公開の手順（最初に1回だけ）

1. **Settings → Secrets and variables → Actions** で、`YT_API_KEY` に YouTube Data API v3 のAPIキーを登録する。
2. **Settings → Pages → Source** を **GitHub Actions** にする。
3. ファイルを `main` ブランチに上げる。`.github/workflows/main.yml` は最後に入れる。
4. **Actions** タブが緑のチェックになったら `https://<ユーザー名>.github.io/<リポジトリ名>/` で見られます。

## 変えたくなったら

- チャンネル・年・ショート動画の除外: `scripts/fetch-videos.mjs` の先頭。
- ハッシュタグ・タイトル・最初のポジション・役どころ: `app.js` の先頭。

## 知っておくこと

- APIキーはファイルに書かないでください。
- リポジトリに60日間なにも変更がないと、毎日の自動更新が止まります。Actionsタブから再開できます。
- 同梱の `data/videos.json` はサンプルです。公開時に本物のデータで上書きされます。
