// Life OS for Windows: a window with the Life OS app, without the browser bar.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("Could not start Life OS");
}
