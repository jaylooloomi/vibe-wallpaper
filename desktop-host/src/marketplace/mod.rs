use crate::asset_store::hash_bytes;
use serde_json::{json, Value};
use std::{fs, path::Path};

pub fn valid(key: &str) -> bool {
    key.strip_prefix("local-")
        .is_some_and(|s| s.len() == 64 && s.bytes().all(|c| c.is_ascii_hexdigit()))
}
const PACKS: &[&str] = &["moss-pack01","moss-pack02","moss-pack03","moss-pack04","moss-pack07","moss-pack08",];
fn installed(root: &Path, key: &str) -> bool {
    let Ok(bytes) = crate::asset_store::read_bytes(&root.join(key), 512, "INVALID_PACKAGE") else { return false };
    serde_json::from_slice::<Value>(&bytes).ok() == Some(json!({"id":key,"version":"1.0.0"}))
}
fn read(root: &Path, key: &str) -> Option<Value> {
    if !valid(key) {
        return None;
    }
    let data =
        crate::asset_store::read_bytes(&root.join(key), 2 * 1048576, "INVALID_PACKAGE").ok()?;
    if hash_bytes(&data) != key[6..] {
        return None;
    }
    serde_json::from_slice(&data).ok()
}
const HIDDEN_DEFAULTS: [&str; 6] = ["moss-petals", "moss-garden", "moss-orrery", "moss-lilies","moss-ivorybell","moss-miststair"];
fn hidden_keys(dir: &Path) -> Result<std::collections::BTreeSet<String>, String> {
    let file = dir.join("hidden.json");
    if !file.try_exists().map_err(|_|"VISIBILITY_READ")? {
        return Ok(HIDDEN_DEFAULTS.into_iter().map(String::from).collect());
    }
    let bytes = crate::asset_store::read_bytes(&file, 262144, "VISIBILITY_READ")?;
    // Legacy lists predate the two additional defaults. Explicit choices win thereafter.
    let saved: Value = serde_json::from_slice(&bytes).map_err(|_|"VISIBILITY_INVALID")?;
    let legacy = saved.is_array();
    let mut keys: std::collections::BTreeSet<String> =
        serde_json::from_value(if legacy {saved} else {saved["hidden"].clone()})
            .map_err(|_|"VISIBILITY_INVALID")?;
    if legacy {
        keys.extend(["moss-ivorybell","moss-miststair"].map(String::from));
    }
    Ok(keys)
}

pub fn handle(store: &Path, route: &str, body: &[u8]) -> Result<Value, String> {
    let root = store.join("marketplace").join("packages");
    crate::portable_store::no_links(&root)?;
    fs::create_dir_all(&root).map_err(|_| "PACKAGE_STORE")?;
    crate::portable_store::no_links(&root)?;
    let directory = store.join("marketplace");
    if route == "/api/marketplace/visibility" {
        #[derive(serde::Deserialize)]
        #[serde(deny_unknown_fields)]
        struct Change { id: String, hidden: bool }
        let change: Change = serde_json::from_slice(body).map_err(|_|"VISIBILITY_INVALID")?;
        let key = change.id;
        if key.is_empty() || key.len()>80 || !key.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c==b'-') {
            return Err("VISIBILITY_INVALID".into());
        }
        static LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());
        let _lock=LOCK.lock().map_err(|_|"VISIBILITY_BUSY")?;
        let mut hidden=hidden_keys(&directory)?;
        if change.hidden { hidden.insert(key); } else { hidden.remove(&key); }
        if hidden.len()>2048 {return Err("VISIBILITY_LIMIT".into())}
        crate::host_settings::atomic(&directory,"hidden.json",&json!({"hidden":hidden}))?;
        return Ok(json!({"hidden":hidden}));
    }
    if route == "/api/marketplace" {
        let mut items = Vec::new();
        for entry in fs::read_dir(&root).map_err(|_| "PACKAGE_STORE")?.flatten() {
            let key = entry.file_name().to_string_lossy().into_owned();
            if let Some(v) = read(&root, &key) {
                items.push(json!({"key":key,"name":v["name"],"manifest":v["manifest"],"preview":v["preview"]}));
            }
        }
        let packs: Vec<_> = PACKS.iter().filter(|k|installed(&root,k)).collect();
        return Ok(json!({"items":items,"installed":packs,"hidden":hidden_keys(&directory)?}));
    }
    if route == "/api/marketplace/install" {
        #[derive(serde::Deserialize)]
        #[serde(deny_unknown_fields)]
        struct Install { id: String }
        let input: Install = serde_json::from_slice(body).map_err(|_|"INVALID_PACKAGE")?;
        let key = input.id.as_str();
        if !PACKS.contains(&key) {return Err("PACKAGE_MISSING".into())}
        let package=json!({"id":key,"version":"1.0.0"});
        crate::host_settings::atomic(&root,key,&package)?;
        if !installed(&root,key){return Err("PACKAGE_WRITE".into())}
        return Ok(package);
    }
    if let Some(key) = route.strip_prefix("/api/marketplace/package/") {
        return read(&root, key).ok_or("PACKAGE_MISSING".into());
    }
    let data: Value = serde_json::from_slice(body).map_err(|_| "INVALID_PACKAGE")?;
    let name = data["name"]
        .as_str()
        .filter(|s| !s.trim().is_empty() && s.len() <= 180)
        .ok_or("INVALID_NAME")?;
    let html = data["html"]
        .as_str()
        .filter(|s| !s.trim().is_empty())
        .ok_or("INVALID_HTML")?;
    let package = if data["manifest"]["schemaVersion"]==2 {
        let id=data["manifest"]["id"].as_str().unwrap_or("");
        let version=data["manifest"]["version"].as_str().unwrap_or("");
        if version.split('.').count()!=3 || version.split('.').any(|n| n.is_empty()|| !n.bytes().all(|c|c.is_ascii_digit()))
          || !matches!(data["manifest"]["type"].as_str(),Some("basic-html"|"css-animation"|"canvas-particles"|"threejs"|"shader"))
          || id.is_empty() || id.len()>64 || !id.bytes().all(|b|b.is_ascii_lowercase()||b.is_ascii_digit()||b==b'-')
          || data["manifest"]["entry"]!="index.html" || !data["js"].is_string() {return Err("INVALID_MANIFEST".into())}
        json!({"name":name,"html":html,"js":data["js"],"preview":data["preview"],"manifest":data["manifest"]})
    }else{json!({"name":name,"html":html})};
    let bytes=serde_json::to_vec(&package).map_err(|_|"INVALID_PACKAGE")?;
    if bytes.len()>2*1048576{return Err("INVALID_PACKAGE".into())}
    let key = format!("local-{}", hash_bytes(&bytes));
    if read(&root, &key).is_none() {
        let staging = root.join(format!(".{}-{}.tmp",key,std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_nanos()));
        let mut file = fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&staging)
            .map_err(|_| "IMPORT_BUSY")?;
        use std::io::Write;
        file.write_all(&bytes)
            .and_then(|_| file.sync_all())
            .map_err(|_| "PACKAGE_WRITE")?;
        drop(file);
        fs::rename(staging, root.join(&key)).map_err(|_| "PACKAGE_WRITE")?;
    }
    Ok(json!({"key":key,"name":name}))
}
