<h1 align="center">Vibe Wallpaper</h1>

<p align="center">
  <img src="docs/badges/windows.svg" alt="Windows" height="20">
  <img src="docs/badges/rust.svg" alt="Rust" height="20">
  <img src="docs/badges/tauri.svg" alt="Tauri 2" height="20">
  <img src="docs/badges/webview2.svg" alt="WebView2" height="20">
  <img src="docs/badges/javascript.svg" alt="JavaScript" height="20">
  <img src="docs/badges/threejs.svg" alt="Three.js" height="20">
  <img src="docs/badges/webgl.svg" alt="WebGL 2" height="20">
</p>

<p align="center">
  <a href="README.md"><img src="docs/badges/en.svg" alt="English" height="20"></a>
  <a href="README.zh-TW.md"><img src="docs/badges/zh-TW.svg" alt="繁體中文" height="20"></a>
  <a href="README.zh-CN.md"><img src="docs/badges/zh-CN.svg" alt="简体中文" height="20"></a>
  <img src="docs/badges/ja.svg" alt="日本語" height="20">
  <a href="README.ko.md"><img src="docs/badges/ko.svg" alt="한국어" height="20"></a>
</p>

<p align="center"><strong>暮らしてみたい世界を言葉に。あとはエージェントが Windows の動く壁紙に。</strong></p>

**Vibe Wallpaper は Windows 用のライブ壁紙アプリです。** HTML アニメーションやリアルタイム 3D シーンをプレビューして、デスクトップの背景に設定できます。Rust と Tauri を使い、WebView2 でローカル描画します。

**自分で壁紙を作るには？** AI コーディングエージェントに風景を伝えるか、[5 種類のテンプレート](wallpaper-kit/templates)を選びます。HTML、CSS、JavaScript、Three.js で制作し、Rust CLI で `.vibe` にまとめられます。

![ララと空飛ぶ街 · 3D プレビュー](docs/screenshots/ja-preview.jpg)

## 壁紙を選ぶ

1. WebView2 が使える Windows に Vibe Wallpaper をインストールします。サムネイルを左右にドラッグして選びます。インストールが必要な作品は先に追加してください。
2. **3D 再生** で動きを確認し、**適用** を押します。元に戻すには右上の歯車から **元の壁紙に戻す** を選びます。
3. 左下の 6 つの点を押すと壁紙一覧が開きます。目のアイコンで作品を隠し、**非表示** から再表示できます。

![壁紙一覧 · 検索、絞り込み、取り込み](docs/screenshots/ja-library.jpg)

壁紙一覧の **ファイルを追加** で `.vibe` または HTML を、**フォルダーを追加** で SDK プロジェクトを読み込みます。信頼できる作品だけを追加してください。

## エージェントと壁紙を作る

このリポジトリを開いたエージェントに次の文章を渡します。最初の行を好きな風景に書き換えてください。

```text
雨の夜の街角を 1920 × 1080 の壁紙にしてください。街灯が水たまりに映り、雨は左下に降ります。左側にはアイコン用の余白を残してください。
まず wallpaper-kit/AGENTS.md を読み、同梱の THREE.WebGLRenderer で雨と反射を描画してください。SDK の一時停止と省電力に対応し、素材はローカルに限定してください。
vibe create rainy-corner --template threejs
作成したプロジェクトにシーンを実装してから、以下の検証とパッケージ作成に進んでください。
vibe validate rainy-corner
vibe screenshot rainy-corner
vibe pack rainy-corner
WebGL の描画回数とエラー、画面の見切れ、動き、省電力からの復帰を確認してください。問題を修正してからソース、プレビュー、.vibe を渡し、適用は私の確認を待ってください。
```

## 制作ツール

SDK v2 には 0.7.37 以降が必要です。CLI は別途入手するか Rust でビルドします。撮影には Edge または Chrome を使います。Node.js はホストのフロントエンド開発時に必要ですが、アプリや CLI の実行には不要です。

リポジトリ直下で PowerShell を開きます。作成後に `index.html`、`style.css`、`main.js` を編集してから最後の 3 行を実行します。

```powershell
cargo build --locked --manifest-path packages/wallpaper-cli/Cargo.toml
$vibe = (Resolve-Path packages/wallpaper-cli/target/debug/vibe.exe).Path
& $vibe create rainy-corner --template threejs

& $vibe validate rainy-corner
& $vibe screenshot rainy-corner
& $vibe pack rainy-corner
```

[SDK](wallpaper-kit/README.md) · [AGENTS.md](wallpaper-kit/AGENTS.md) · [Agent Skill](.agents/skills/vibe-wallpaper/SKILL.md) · [Templates](wallpaper-kit/templates) · [API](packages/wallpaper-sdk/vibe.d.ts)

## 動作検証

開発版では選択したシーンを先読みします。GT 710 と独立した Chromium で各 1 回測定したところ、先読み済みの 3 シーンはクリックから表示まで 45～57 ミリ秒、別途測定した 3 シーンのコールドスタートは 8.3～9.4 秒でした。

## クレジットと開発

- [Mossmere 4.5.0 · Ethan Mollick](https://github.com/emollick/mossmere/tree/2215ef62de5fed48ce6cb1f99674911d54a13d91) · [MIT](frontend/src/mossmere/LICENSE) · [Three.js](frontend/src/mossmere/LICENSE-three) · [Lucide](frontend/src/mossmere/LICENSE-lucide)
- ビジュアルの参考 — [konbini-town-3d](https://github.com/StarSharkk/konbini-town-3d) · [Nightscape](https://github.com/WeebLabs/Nightscape) · [beautiful-water](https://github.com/VictorZakharov/beautiful-water) · [NOTICE](frontend/src/marketplace/NOTICE.txt)
- [Catalog](wallpapers/catalog.json) · [Architecture](docs/vibe-platform.md) · [Development](DEVELOPMENT.md) · [Atmos history & licenses](docs/history/README.md)
