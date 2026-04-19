# きづき PWA — viewer

Project_C の PC 側フロントエンド。`records.xlsx` を Excel風のグリッドで表示し、
上部の入力行から1クリックで追記できます。GitHub Contents API を直接叩いて
Private リポ `Uozawa/Project_C` の `records.xlsx` に読み書きします。

## このディレクトリの意味

`Project_C` を Private にすると GitHub Pages が無料プランで使えないため、
この `viewer/` の中身は **別の Public リポ** にまるごと push して、
そちらで GitHub Pages を有効化する運用を想定しています。

### セットアップ

1. GitHub で `Uozawa/project-c-viewer`（Public）を新規作成
2. このディレクトリの内容（`viewer/` の直下のファイル群）を新リポの root に push:
   ```bash
   git clone https://github.com/Uozawa/project-c-viewer.git /tmp/viewer
   cp -r viewer/* viewer/.* /tmp/viewer/   # ドットファイルに注意
   cd /tmp/viewer
   git add . && git commit -m "init viewer PWA" && git push
   ```
3. 新リポの **Settings → Pages** で `main` / `root` を選んで Pages を有効化
4. `https://uozawa.github.io/project-c-viewer/` が200を返せばOK
5. Chrome でそのURLを開き、⋮ → 「アプリとしてインストール」→ タスクバーにピン留め
6. 初回、`/settings.html` に進んで PAT と owner/repo を入力
7. `/` に戻ると読み込み→履歴表示→入力開始できる状態

## 依存

- [SheetJS (xlsx.js)](https://github.com/SheetJS/sheetjs) — `index.html` から CDN で読み込み
  （`https://cdn.sheetjs.com/xlsx-0.20.3/...`）。初回ロード後はブラウザキャッシュに
  残るので、以降はオフラインでも立ち上がります。
- Fine-grained Personal Access Token（Contents: Read and write）

## アイコン

`icons/icon-192.png` と `icons/icon-512.png` を置けばPWAとしてタスクバーに綺麗なアイコンが出ます。
手抜きしたい場合はプレースホルダの単色PNGでも動きます。
