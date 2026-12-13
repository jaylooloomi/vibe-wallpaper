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
  <a href="README.ja.md"><img src="docs/badges/ja.svg" alt="日本語" height="20"></a>
  <img src="docs/badges/ko.svg" alt="한국어" height="20">
</p>

<p align="center"><strong>살고 싶은 세계를 말로 그려 보세요. 에이전트가 움직이는 Windows 배경화면으로 만들어 줍니다.</strong></p>

**Vibe Wallpaper는 Windows용 라이브 배경화면 앱입니다.** HTML 애니메이션과 실시간 3D 장면을 미리 보고 바탕 화면에 적용할 수 있습니다. Rust와 Tauri 기반 앱이 WebView2로 로컬에서 렌더링합니다.

**직접 만들고 싶으세요?** AI 코딩 에이전트에게 원하는 장면을 설명하거나 [템플릿 5종](wallpaper-kit/templates) 중 하나를 선택하세요. HTML, CSS, JavaScript 또는 Three.js로 제작한 뒤 Rust CLI로 `.vibe` 파일을 만드세요.

![라라와 하늘 도시 · 실시간 3D 미리보기](docs/screenshots/ko-preview.jpg)

## 배경화면 고르기

1. WebView2가 있는 Windows에 Vibe Wallpaper를 설치하세요. 썸네일을 좌우로 드래그해 둘러보고 설치 표시가 있는 작품은 먼저 설치하세요.
2. **3D 재생** 으로 움직임을 확인하고 **적용** 을 누르세요. 오른쪽 위 톱니바퀴에서 **기존 배경화면 복원** 을 선택하면 원래대로 돌아갑니다.
3. 왼쪽 아래 점 여섯 개를 누르면 배경화면 목록이 열립니다. 눈 아이콘으로 작품을 숨기고 **숨김** 필터에서 다시 표시할 수 있습니다.

![배경화면 목록 · 검색, 필터, 가져오기](docs/screenshots/ko-library.jpg)

**파일 가져오기** 로 `.vibe` 또는 HTML을 열거나 **폴더 가져오기** 로 SDK 프로젝트를 여세요. 신뢰하는 작품만 가져오세요.

## 에이전트와 배경화면 만들기

에이전트에서 이 저장소를 열고 아래 문구를 붙여 넣으세요. 첫 줄을 원하는 풍경으로 바꾸면 됩니다.

```text
비 오는 밤의 길모퉁이를 1920 × 1080 배경화면으로 만들어 줘. 물웅덩이에 가로등이 비치고 비는 왼쪽 아래로 내리게 해 줘. 왼쪽에는 아이콘을 놓을 공간을 남겨 줘.
먼저 wallpaper-kit/AGENTS.md를 읽고 내장 THREE.WebGLRenderer로 빗줄기와 반사를 그려 줘. SDK 일시 정지와 절전 이벤트를 처리하고 로컬 리소스만 사용해 줘.
vibe create rainy-corner --template threejs
생성된 프로젝트에 장면을 구현한 다음 아래 검증과 패키징 명령을 실행해 줘.
vibe validate rainy-corner
vibe screenshot rainy-corner
vibe pack rainy-corner
WebGL 그리기 호출과 오류, 화면 잘림, 움직임, 절전 후 복귀를 확인해 줘. 문제를 고친 뒤 원본 코드, 미리보기, .vibe 파일을 전달하고 적용은 내 확인을 기다려 줘.
```

## 제작 도구

SDK v2에는 0.7.37 이상이 필요합니다. CLI는 별도로 구하거나 Rust로 빌드하세요. 캡처에는 Edge 또는 Chrome이 필요합니다. 앱과 CLI는 Node.js 없이 실행되며 호스트 프런트엔드 개발에는 Node.js가 필요합니다.

저장소 루트에서 PowerShell을 여세요. 프로젝트를 만든 뒤 `index.html`, `style.css`, `main.js`를 편집하고 마지막 세 명령을 실행하세요.

```powershell
cargo build --locked --manifest-path packages/wallpaper-cli/Cargo.toml
$vibe = (Resolve-Path packages/wallpaper-cli/target/debug/vibe.exe).Path
& $vibe create rainy-corner --template threejs

& $vibe validate rainy-corner
& $vibe screenshot rainy-corner
& $vibe pack rainy-corner
```

[SDK](wallpaper-kit/README.md) · [AGENTS.md](wallpaper-kit/AGENTS.md) · [Agent Skill](.agents/skills/vibe-wallpaper/SKILL.md) · [Templates](wallpaper-kit/templates) · [API](packages/wallpaper-sdk/vibe.d.ts)

## 성능 측정

개발 버전은 선택한 장면을 미리 불러옵니다. GT 710과 격리된 Chromium에서 각 장면을 한 번씩 측정했습니다. 미리 불러온 세 장면은 클릭 후 45~57ms, 별도로 측정한 세 장면은 처음 불러올 때 8.3~9.4초가 걸렸습니다.

## 출처 및 개발

- [Mossmere 4.5.0 · Ethan Mollick](https://github.com/emollick/mossmere/tree/2215ef62de5fed48ce6cb1f99674911d54a13d91) · [MIT](frontend/src/mossmere/LICENSE) · [Three.js](frontend/src/mossmere/LICENSE-three) · [Lucide](frontend/src/mossmere/LICENSE-lucide)
- 디자인 참고 — [konbini-town-3d](https://github.com/StarSharkk/konbini-town-3d) · [Nightscape](https://github.com/WeebLabs/Nightscape) · [beautiful-water](https://github.com/VictorZakharov/beautiful-water) · [NOTICE](frontend/src/marketplace/NOTICE.txt)
- [Catalog](wallpapers/catalog.json) · [Architecture](docs/vibe-platform.md) · [Development](DEVELOPMENT.md) · [Atmos history & licenses](docs/history/README.md)
