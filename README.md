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
  <img src="docs/badges/en.svg" alt="English" height="20">
  <a href="README.zh-TW.md"><img src="docs/badges/zh-TW.svg" alt="繁體中文" height="20"></a>
  <a href="README.zh-CN.md"><img src="docs/badges/zh-CN.svg" alt="简体中文" height="20"></a>
  <a href="README.ja.md"><img src="docs/badges/ja.svg" alt="日本語" height="20"></a>
  <a href="README.ko.md"><img src="docs/badges/ko.svg" alt="한국어" height="20"></a>
</p>

<p align="center"><strong>Describe a world. Let your agent turn it into a live Windows wallpaper.</strong></p>

**Vibe Wallpaper is a live wallpaper app for Windows.** Preview animated HTML and real-time 3D scenes in the Marketplace, then apply one behind your desktop icons. The Rust and Tauri host renders locally with WebView2.

<p align="center"><a href="https://cdn.jsdelivr.net/gh/jaylooloomi/vibe-wallpaper@main/docs/media/vibe-wallpaper-intro-en.mp4"><img src="docs/media/vibe-wallpaper-demo-en.gif" width="720" alt="Animated demo: press Play 3D and the flying city scene starts to move, then the library filters 3D Scenes and scrolls the list"></a><br><sub>▶ Click for the full video with music</sub></p>

**Want to make your own wallpaper?** Give an AI coding agent a scene description. The SDK and Rust CLI turn a local HTML, CSS, JavaScript or Three.js project into an editable wallpaper package (`.vibe`). You can also start from one of the [five templates](wallpaper-kit/templates) without an agent.

![Vibe Wallpaper live 3D preview of Lara and the flying city, with the Stop preview button and the wallpaper thumbnail strip below](docs/screenshots/en-preview.jpg)

## How to set a live wallpaper on Windows

1. Install Vibe Wallpaper on Windows with WebView2. Drag the thumbnail strip to browse. If a scene has an **Install** badge, install it first.
2. Select **Play 3D** to see the scene move, then **Apply**. To switch back, open the gear menu and choose **Restore original wallpaper**.
3. Open the six-dot menu at the bottom left to search the library. Use the eye icon to hide a wallpaper and the **Hidden** filter to bring it back.

![Vibe Wallpaper library panel open on the left, listing wallpapers with a search box, filter chips and Import file and Import folder buttons](docs/screenshots/en-library.jpg)

Choose **Import file** for `.vibe` or HTML, or **Import folder** for an SDK project. Only import work you trust.

## Create an HTML or Three.js wallpaper with an AI agent

Open this repository in your coding agent and paste the prompt below. Replace the first line with your own scene.

```text
Build a 1920 × 1080 rainy street corner. Reflect streetlights in puddles, let rain fall diagonally to the left, and leave space for desktop icons on the left.
Read wallpaper-kit/AGENTS.md first. Render rain and reflections with the bundled THREE.WebGLRenderer. Respect SDK pause and power-saving events. Use local assets only.
vibe create rainy-corner --template threejs
Implement the scene in the generated project before running the checks below. Do not ship the stock template.
vibe validate rainy-corner
vibe screenshot rainy-corner
vibe pack rainy-corner
Check WebGL draw calls and errors, cropping, motion and resume after power saving. Fix issues before packing. Deliver editable sources, a preview and the .vibe file. Wait for my approval before applying.
```

## Creator tools

SDK v2 requires Vibe Wallpaper 0.7.37 or later. Obtain the CLI separately or build it with Rust. Screenshots use Edge or Chrome. The app and CLI run without Node.js. Building the host frontend still requires it.

Run these PowerShell commands from the repository root. After creation, edit `index.html`, `style.css` or `main.js` before running the last three commands.

```powershell
cargo build --locked --manifest-path packages/wallpaper-cli/Cargo.toml
$vibe = (Resolve-Path packages/wallpaper-cli/target/debug/vibe.exe).Path
& $vibe create rainy-corner --template threejs

& $vibe validate rainy-corner
& $vibe screenshot rainy-corner
& $vibe pack rainy-corner
```

[SDK](wallpaper-kit/README.md) · [AGENTS.md](wallpaper-kit/AGENTS.md) · [Agent Skill](.agents/skills/vibe-wallpaper/SKILL.md) · [Templates](wallpaper-kit/templates) · [API](packages/wallpaper-sdk/vibe.d.ts)

## Frequently asked questions

### Do I need Node.js or an AI subscription?

No. Use the Windows app to play built-in scenes or import a trusted local project. An AI coding agent is optional. Building the app frontend from source requires Node.js.

### Can I import a website?

Import a local HTML file for markup and CSS animation. For JavaScript or WebGL, use an SDK project with local assets and the bundled Three.js subset. See the [manifest schema](packages/wallpaper-schema/wallpaper.schema.json). A remote URL is not a wallpaper package.

### How do I restore my Windows wallpaper?

Open the gear menu and select **Restore original wallpaper**, or exit from the system tray. The app removes its own desktop layer.

## Measured performance

The development build preloads the selected scene. On a GT 710, three preloaded scenes took 45–57 ms from click to preview. A separate cold-start test of three scenes took 8.3–9.4 s. These are single runs in isolated Chromium. Results vary by device.

## Credits and development

- [Mossmere 4.5.0 · Ethan Mollick](https://github.com/emollick/mossmere/tree/2215ef62de5fed48ce6cb1f99674911d54a13d91) · [MIT](frontend/src/mossmere/LICENSE) · [Three.js](frontend/src/mossmere/LICENSE-three) · [Lucide](frontend/src/mossmere/LICENSE-lucide)
- Visual references — [konbini-town-3d](https://github.com/StarSharkk/konbini-town-3d) · [Nightscape](https://github.com/WeebLabs/Nightscape) · [beautiful-water](https://github.com/VictorZakharov/beautiful-water) · [NOTICE](frontend/src/marketplace/NOTICE.txt)
- [Catalog](wallpapers/catalog.json) · [Architecture](docs/vibe-platform.md) · [Development](DEVELOPMENT.md) · [Atmos history & licenses](docs/history/README.md)

## License

MIT — free to use, modify, and use commercially; just keep the author credit and a link to this repo.

See [LICENSE](LICENSE). Author: jaylooloomi · Repo: https://github.com/jaylooloomi/vibe-wallpaper
