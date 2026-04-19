# Project_C — 気づきトラッカー 🧘

感情と身体感覚の気づきを `records.xlsx` に書き溜めるための個人用システム。

- **PC（Windows）**: Chrome のタスクバーにピン留めした PWA から、Excel風の一覧を見ながら数秒で追記
- **スマホ**: Claude Code に話しかけると自動で追記・コミット・プッシュ
- **保存形式**: 本物の `.xlsx`（Excelで直接開いて閲覧・整形・集計できる）

## セットアップ（初回のみ）

### 1. このリポジトリを Private にする
`Settings → Danger Zone → Change visibility → Private`。内容がセンシティブなので必須。

### 2. PWA配信用リポジトリを別に作る
GitHub Pages は無料プランでは Public リポのみで動くため、PWA のコードは別の Public リポに置きます。

1. GitHub で `Uozawa/project-c-viewer`（Public）を新規作成
2. `viewer/` の中身をそのまま新リポの root に push
3. そのリポの Settings → Pages → Branch: `main` / root で Pages を有効化

### 3. Fine-grained Personal Access Token を作る
`Settings → Developer settings → Fine-grained tokens → New token`

- Resource owner: `Uozawa`
- Repository access: Only selected → `Project_C`
- Permissions: Contents **Read and write**、Metadata Read-only
- 有効期限: 1年（カレンダーにリマインダー必須）

### 4. PWAをChromeのタスクバーにピン留め（Windows）

1. Chrome で `https://uozawa.github.io/project-c-viewer/` を開く
2. 右上 `⋮` → 「キャスト、保存、共有」→ **アプリとしてインストール**
3. Windows スタートメニューに「きづき」が出現 → 右クリック → **タスクバーにピン留めする**

### 5. 初回 PAT 入力
インストールしたPWAを開く → 設定ページで PAT を貼り付けて保存（以後 localStorage で保持）

### 6. スマホで使うには
Claude Code アプリでこのリポ（`Uozawa/Project_C`）をクローンするだけ。
`CLAUDE.md` に動作指示が書いてあるので、会話するだけで自動追記されます。

## 毎日の使い方

### PC
タスクバーのアイコンをクリック → Excel風の画面で過去ログを見ながら、上部入力行に
`situation / emotion / body_sensation / awareness` を Tab キーで進めつつ入力 → Enter。

### スマホ
Claude Code を開いて「今、胸が重い。会議が心配」と話す。Claude が自動で記録してくれます。

### Excelで分析したい
`git pull` → `records.xlsx` を Excel で開く。ピボット、グラフ、条件付き書式、なんでも。
**⚠️ Excelで開いたまま放置すると書き込み衝突します**。閲覧が終わったら閉じること。

## ファイル構成

```
Project_C/
├── records.xlsx              ← 気づきログ本体
├── scripts/
│   ├── init_xlsx.py          ← 初期化（1回だけ）
│   └── append.py             ← 1行追記CLI（Claude/手動どちらも）
├── viewer/                   ← PC用 PWA（別リポへ push する）
│   ├── index.html
│   ├── app.js
│   ├── styles.css
│   ├── manifest.webmanifest
│   ├── sw.js
│   └── settings.html
├── CLAUDE.md                 ← スマホClaudeへの動作指示
└── .gitattributes
```

## 哲学（なぜこれを作るか）

反芻を減らすには、過去や未来ではなく**現在＝身体感覚**に集中すること。
日常で身体感覚を言語化してログに残す習慣が、今ここに戻ってくる筋トレになる。
書き留めるUXは限りなく速く、摩擦を小さく保つことが最優先。

## トラブルシューティング

| 症状 | 対処 |
|---|---|
| `records.xlsx not found` | `python3 scripts/init_xlsx.py` |
| PWA で `409 Conflict` | 自動リトライ、駄目ならリロード |
| `git push` が拒否される | `git pull --rebase` → 再 push |
| Excel でロック警告 | どこかでExcelが開きっぱなし。閉じる |
| PATが期限切れ | 作り直して PWA の設定ページに再入力 |
