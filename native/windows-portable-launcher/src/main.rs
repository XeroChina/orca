#![windows_subsystem = "windows"]

use std::env;
use std::process::{exit, Command};

#[cfg(windows)]
fn show_error(message: &str) {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use std::ptr::null_mut;

    #[link(name = "user32")]
    extern "system" {
        fn MessageBoxW(
            hwnd: *mut core::ffi::c_void,
            text: *const u16,
            caption: *const u16,
            utype: u32,
        ) -> i32;
    }

    let title: Vec<u16> = OsStr::new("Orca Portable").encode_wide().chain(Some(0)).collect();
    let body: Vec<u16> = OsStr::new(message).encode_wide().chain(Some(0)).collect();
    const MB_OK: u32 = 0x0000_0000;
    const MB_ICONERROR: u32 = 0x0000_0010;
    unsafe {
        MessageBoxW(null_mut(), body.as_ptr(), title.as_ptr(), MB_OK | MB_ICONERROR);
    }
}

#[cfg(not(windows))]
fn show_error(message: &str) {
    eprintln!("Orca Portable: {message}");
}

fn main() {
    let exe_path = match env::current_exe() {
        Ok(path) => path,
        Err(err) => {
            show_error(&format!("Failed to determine launcher path: {err}"));
            exit(1);
        }
    };

    let root_dir = match exe_path.parent() {
        Some(dir) => dir,
        None => {
            show_error("Failed to determine launcher directory.");
            exit(1);
        }
    };

    let target = root_dir.join("Program").join("Orca.exe");
    if !target.is_file() {
        show_error(&format!(
            "Could not find Orca executable at:\n{}\n\nMake sure the Program folder is next to orca.exe.",
            target.display()
        ));
        exit(1);
    }

    match Command::new(&target).args(env::args_os().skip(1)).spawn() {
        Ok(_) => exit(0),
        Err(err) => {
            show_error(&format!(
                "Failed to launch {}:\n{err}",
                target.display()
            ));
            exit(1);
        }
    }
}
