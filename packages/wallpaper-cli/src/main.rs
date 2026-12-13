use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    env, fs,
    path::{Path, PathBuf},
    process::Command,
    time::Duration,
};
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
const SDK: &str = include_str!("../../wallpaper-sdk/vibe.js");
const TEMPLATES: &[&str] = &[
    "basic-html",
    "css-animation",
    "canvas-particles",
    "threejs",
    "shader",
];
fn file(dir: &Path, name: &str) -> Result<Vec<u8>> {
    let p = dir.join(name);
    let m = p.symlink_metadata()?;
    if !m.is_file() || m.len() > 2_000_000 {
        return Err("Invalid or oversized file".into());
    }
    Ok(fs::read(p)?)
}
fn text(dir: &Path, name: &str) -> Result<String> {
    Ok(String::from_utf8(file(dir, name)?)?)
}
fn package(dir: &Path) -> Result<Value> {
    let m: Value = serde_json::from_slice(&file(dir, "wallpaper.json")?)?;
    let id = m["id"].as_str().unwrap_or("");
    let version = m["version"].as_str().unwrap_or("");
    let name = m["name"].as_str().unwrap_or("");
    let kind = m["type"].as_str().unwrap_or("");
    if m["schemaVersion"] != 2
        || m["entry"] != "index.html"
        || !TEMPLATES.contains(&kind)
        || name.trim().is_empty()
        || name.len() > 180
        || id.is_empty()
        || id.len() > 64
        || !id
            .bytes()
            .all(|x| x.is_ascii_lowercase() || x.is_ascii_digit() || x == 45)
        || version.split('.').count() != 3
        || version
            .split('.')
            .any(|s| s.is_empty() || !s.bytes().all(|b| b.is_ascii_digit()))
    {
        return Err("Invalid wallpaper.json (see v2 schema)".into());
    }
    let mut html = text(dir, "index.html")?;
    if dir.join("style.css").exists() {
        let css = text(dir, "style.css")?;
        if css.to_ascii_lowercase().contains("</style") {
            return Err("Invalid CSS".into());
        }
        html = format!("<style>{css}</style>{html}");
    }
    if html.trim().is_empty()
        || [
            "<script", "<iframe", "<base", "<form", "<object", "<embed", "http://", "https://",
        ]
        .iter()
        .any(|s| html.to_lowercase().contains(s))
    {
        return Err("Use offline HTML and a separate main.js".into());
    }
    let mut files = 0;
    let assets = dir.join("assets");
    if assets.exists() {
        if assets.symlink_metadata()?.is_symlink() {
            return Err("Invalid assets directory".into());
        }
        for entry in fs::read_dir(&assets)? {
            let f = entry?
                .file_name()
                .into_string()
                .map_err(|_| "Invalid name")?;
            if !f
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"-._".contains(&b))
            {
                return Err("Invalid asset name".into());
            }
            let ext = match f.rsplit('.').next() {
                Some("jpg" | "jpeg") => "jpeg",
                Some("png") => "png",
                Some("webp") => "webp",
                _ => return Err("Unsupported image".into()),
            };
            files += 1;
            if files > 95 {
                return Err("Too many assets".into());
            }
            let url = format!(
                "data:image/{};base64,{}",
                ext,
                STANDARD.encode(file(&assets, &f)?)
            );
            let key = format!("assets/{f}");
            if html.matches(&key).count() > 1 {
                return Err("Reference each embedded asset once".into());
            }
            html = html.replace(&key, &url);
            if html.len() > 2_000_000 {
                return Err("Package too large".into());
            }
        }
    }
    let js = if dir.join("main.js").exists() {
        text(dir, "main.js")?
    } else {
        String::new()
    };
    let preview = if dir.join("preview.png").exists() {
        let bytes = file(dir, "preview.png")?;
        if !bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
            return Err("Invalid PNG".into());
        }
        format!("data:image/png;base64,{}", STANDARD.encode(bytes))
    } else {
        String::new()
    };
    let data = json!({"name":name,"html":html,"manifest":m,"js":js,"preview":preview});
    if serde_json::to_vec(&data)?.len() > 2_097_152 {
        return Err("Package exceeds 2 MiB".into());
    }
    Ok(data)
}
fn render(dir: &Path, v: &Value) -> Result<()> {
    let exe = env::var_os("VIBE_CHROME")
        .map(PathBuf::from)
        .or_else(|| {
            [
                r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            ]
            .iter()
            .map(PathBuf::from)
            .find(|p| p.is_file())
        })
        .ok_or("Set VIBE_CHROME to Chromium")?;
    let tmp = env::temp_dir().join(format!(
        "vibe-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)?
            .as_nanos()
    ));
    fs::create_dir(&tmp)?;
    let page = tmp.join("preview.html");
    let nonce = format!("{:x}", Sha256::digest(tmp.to_string_lossy().as_bytes()));
    let src = format!(
        r#"<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';img-src data:;script-src 'nonce-{nonce}';base-uri 'none';form-action 'none'"><style>body{{margin:0;overflow:hidden}}</style><script nonce="{nonce}">{}</script>{}<script nonce="{nonce}">{}</script>"#,
        format!(
            "{};{}",
            SDK,
            if v["manifest"]["type"] == "threejs" {
                include_str!("../../wallpaper-sdk/three.min.js")
            } else {
                ""
            }
        ),
        v["html"].as_str().unwrap(),
        v["js"].as_str().unwrap().replace("</script", "<\\/script")
    );
    fs::write(&page,format!("<iframe sandbox=\"allow-scripts\" style=\"position:fixed;inset:0;width:100%;height:100%;border:0\" srcdoc=\"{}\"></iframe>",src.replace('&',"&amp;").replace('"',"&quot;")))?;
    let out = tmp.join("capture.png");
    let mut proc = Command::new(exe)
        .args([
            "--headless=new",
            "--no-first-run",
            "--disable-extensions",
            "--disable-background-networking",
            "--hide-scrollbars",
            "--window-size=1920,1080",
            "--force-device-scale-factor=1",
            "--virtual-time-budget=2500",
        ])
        .arg(format!("--user-data-dir={}", tmp.join("profile").display()))
        .arg(format!("--screenshot={}", out.display()))
        .arg(&page)
        .spawn()?;
    for _ in 0..600 {
        if proc.try_wait()?.is_some() {
            break;
        }
        std::thread::sleep(Duration::from_millis(100))
    }
    if proc.try_wait()?.is_none() {
        proc.kill()?;
        return Err("Capture timeout".into());
    }
    let bytes = fs::read(out)?;
    if bytes.get(16..24) != Some(&[0, 0, 7, 128, 0, 0, 4, 56]) {
        return Err("Expected 1920x1080".into());
    }
    let target = dir.join("preview.png");
    if target.is_symlink() {
        return Err("Refusing symlink".into());
    }
    fs::write(target, bytes)?;
    let _ = fs::remove_dir_all(tmp);
    Ok(())
}
fn main() -> Result<()> {
    let args: Vec<String> = env::args().collect();
    if args.len() < 3 {
        println!("vibe create DIR [--template TYPE] | validate DIR | dev DIR | screenshot DIR | pack DIR | install DIR --store DIR");
        return Ok(());
    }
    let dir = Path::new(&args[2]);
    if args[1] == "create" {
        let kind = if args.get(3).map(String::as_str) == Some("--template") {
            args.get(4).ok_or("Missing template")?.as_str()
        } else {
            "basic-html"
        };
        let index = TEMPLATES
            .iter()
            .position(|x| *x == kind)
            .ok_or("Unknown template")?;
        let id = dir
            .file_name()
            .and_then(|v| v.to_str())
            .ok_or("Invalid id")?;
        if id.len() > 64
            || !id
                .bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == 45)
        {
            return Err("Use lowercase slug".into());
        }
        fs::create_dir(dir)?;
        fs::write(
            dir.join("wallpaper.json"),
            serde_json::to_string_pretty(
                &json!({"schemaVersion":2,"id":id,"entry":"index.html","name":id,"version":"1.0.0","type":kind,"preview":"preview.png"}),
            )?,
        )?;
        let (html, js) = templates::FILES[index];
        fs::write(dir.join("index.html"), html)?;
        fs::write(dir.join("main.js"), js)?;
        fs::write(
            dir.join("AGENTS.md"),
            include_str!("../../../wallpaper-kit/AGENTS.md"),
        )?;
        return Ok(());
    }
    if dir.is_symlink() {
        return Err("Linked project directory".into());
    }
    let mut data = package(dir)?;
    match args[1].as_str() {
        "validate" => println!("Valid {}", data["name"]),
        "screenshot" => render(dir, &data)?,
        "dev" => loop {
            let before = data.clone();
            render(dir, &data)?;
            println!("Updated preview.png (Ctrl+C to stop)");
            loop {
                std::thread::sleep(Duration::from_millis(600));
                match package(dir) {
                    Ok(v) => {
                        data = v;
                        if data["html"] != before["html"] || data["js"] != before["js"] {
                            break;
                        }
                    }
                    Err(e) => eprintln!("{e}"),
                }
            }
        },
        "pack" => {
            let path = dir.join("wallpaper.vibe");
            if path.is_symlink() {
                return Err("Invalid output".into());
            }
            fs::write(path, serde_json::to_vec(&data)?)?
        }
        "install" => {
            if args.get(3).map(String::as_str) != Some("--store") {
                return Err("Explicit --store required".into());
            }
            let root = Path::new(args.get(4).ok_or("Missing store")?);
            if !root.is_absolute() {
                return Err("Use an absolute store path".into());
            }
            let folder = root.join("marketplace/packages");

            if folder.ancestors().any(|p| p.is_symlink()) {
                return Err("Invalid store".into());
            }
            fs::create_dir_all(&folder)?;
            let bytes = serde_json::to_vec(&data)?;
            let key = format!("local-{:x}", Sha256::digest(&bytes));
            let path = folder.join(&key);
            if !path.exists() {
                let tmp = folder.join(format!(".{}-{}", key, std::process::id()));
                use std::io::Write;
                let mut f = fs::OpenOptions::new()
                    .create_new(true)
                    .write(true)
                    .open(&tmp)?;
                f.write_all(&bytes)?;
                f.sync_all()?;
                drop(f);
                fs::rename(tmp, &path)?;
            } else if path.is_symlink() || fs::read(&path)? != bytes {
                return Err("Package conflict".into());
            }
            println!("{key}");
        }
        _ => return Err("Unknown command".into()),
    }
    Ok(())
}
mod templates;
