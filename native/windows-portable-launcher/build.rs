fn main() {
    #[cfg(windows)]
    {
        let icon_path = "../../resources/build/icon.ico";
        if std::path::Path::new(icon_path).exists() {
            let mut res = winres::WindowsResource::new();
            res.set_icon(icon_path);
            res.set("ProductName", "Orca");
            res.set("FileDescription", "Orca Portable Launcher");
            if let Err(err) = res.compile() {
                println!("cargo:warning=Failed to embed Windows icon resource: {err}");
            }
        } else {
            println!("cargo:warning=Icon not found at {icon_path}; skipping icon embedding.");
        }
    }
}
