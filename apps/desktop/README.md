# Windows host

The Rust/Tauri crate stays at [desktop-host](../../desktop-host) to preserve upgrade paths, resource paths, and the existing Windows validation workflow. App sources are built from that crate, apps/marketplace and runtime. Compile the synthetic service with cargo build --locked --features http-fixture --bin atmos-wallpaper from desktop-host. Never ship this fixture binary.
