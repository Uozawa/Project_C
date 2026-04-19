# Project_C — 気づきトラッカー

このリポジトリは、感情と身体感覚の「気づき」を `records.xlsx` に書き溜めるためのものです。
現在に集中するトレーニング（反芻を減らすため）として使います。

## 🧘 スマホ Claude Code の振る舞い規約

ユーザーがこのリポジトリで気づきを口にしたら、**確認を挟まずに** `scripts/append.py`
を使って `records.xlsx` に1行追記し、コミット＆プッシュしてください。

### 追記のトリガー（例）

- 「今、胸がざわざわしてる。会議のことが頭を離れない」
- 「肩が重い。また反芻してた」
- 「呼吸が浅い気がする、不安」
- 「/log 落ち着いてる、肩の力が抜けてる」（明示コマンド風でも可）

### 抽出ルール

ユーザーの発話から、以下の6列を推測して埋めてください。埋まらない列は空文字列で構いません。

| 列 | 説明 | 抽出のヒント |
|---|---|---|
| `timestamp_iso` | 自動。`Asia/Tokyo` のISOライク `YYYY-MM-DD HH:MM:SS+0900` | `append.py`が自動付与 |
| `situation` | 何をしていた/どこにいた | 「会議前」「就寝前」「電車内」など |
| `emotion` | 感情ラベル | 「不安」「焦り」「中立」「安心」など短く |
| `body_sensation` | 身体の感覚（最重要） | 「胸が重い」「肩凝り」「呼吸浅い」など複数可 |
| `awareness` | 気づいたこと、メタ認知 | 「反芻していることに気づいた」「今ここに戻れた」など |
| `tags` | カンマ区切りタグ | `work,morning` `rumination` `breath` など |

### 実行コマンド

```bash
python3 scripts/append.py \
  --situation "会議前" \
  --emotion "不安" \
  --body "胸が重い、呼吸が浅い" \
  --awareness "反芻していることに気づいた" \
  --tags "work,morning" \
  --commit --push
```

- `--commit --push` を**必ず**付けてください（付けないとスマホ側で変更が残り、次回pullで衝突します）
- 実行後、ユーザーに「記録しました」と短く返答（長い分析や励ましは不要。本人の気づきを邪魔しないため）

### コミットメッセージ規約

`append.py` が自動で `log: <emotion>` を作ります。手動で別のメッセージにする必要はありません。

### 失敗時

- `records.xlsx not found` エラー → `python3 scripts/init_xlsx.py` を実行してから再試行
- push 失敗 → `git pull --rebase` してから再度 `append.py --commit --push`（append.py は追記のみなので rebase で競合しにくい）
- それでも駄目 → ユーザーに状況を報告

## 🗂 ファイル構成

| パス | 役割 |
|---|---|
| `records.xlsx` | 気づきログ本体（Excelで直接開けるし、PWAで編集もできる） |
| `scripts/init_xlsx.py` | 空の records.xlsx を生成（一度だけ） |
| `scripts/append.py` | 1行追記するCLI（モバイル Claude / 手動両対応） |
| `.gitattributes` | `records.xlsx` をバイナリ扱いに |
| `viewer/` | PC用 Excel風PWA のソース（別リポに push する前提） |

## ⚠️ 運用上の注意

- **Excelアプリで開いたまま放置しないこと**: ファイルがロックされ、追記コミットが衝突します。
  入力は **PWA か スマホClaude経由**、Excelで開くのは**閲覧のみ**にしてください。
- PC の PWA と スマホの Claude がほぼ同時に追記した場合、PWA側で SHA 競合再試行が走ります。
  それでも失敗したら、PC 側で手動リロードすれば最新が表示されます。
