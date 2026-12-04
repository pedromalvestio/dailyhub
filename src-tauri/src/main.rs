// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::process::Command;
use std::path::PathBuf;

#[tauri::command]
fn scan_teams_participants() -> Result<String, String> {
    // Check multiple candidate locations for teams-reader binary
    let candidates = [
        PathBuf::from("src-tauri/bin/teams-reader"),
        PathBuf::from("./bin/teams-reader"),
        PathBuf::from("../src-tauri/bin/teams-reader"),
    ];

    for candidate in &candidates {
        if candidate.exists() {
            match Command::new(candidate).output() {
                Ok(output) => {
                    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
                    let stderr = String::from_utf8_lossy(&output.stderr);
                    eprintln!(
                        "[teams-reader] {:?} status={} stdout={} stderr={}",
                        candidate,
                        output.status,
                        stdout.chars().filter(|c| *c != '\n').take(400).collect::<String>(),
                        stderr.trim()
                    );
                    if !stdout.is_empty() {
                        return Ok(stdout);
                    }
                }
                Err(e) => {
                    eprintln!("Error executing {:?}: {}", candidate, e);
                }
            }
        }
    }

    // Fallback: run swift script directly if available
    let swift_script = PathBuf::from("src-tauri/native/teams_reader.swift");
    if swift_script.exists() {
        match Command::new("swift").arg(&swift_script).output() {
            Ok(output) => {
                let stdout = String::from_utf8_lossy(&output.stdout).to_string();
                if !stdout.is_empty() {
                    return Ok(stdout);
                }
            }
            Err(e) => {
                return Err(format!("Falha ao executar script swift: {}", e));
            }
        }
    }

    Err("Binário teams-reader não encontrado. Execute a compilação do leitor nativo.".to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![scan_teams_participants])
        .run(tauri::generate_context!())
        .expect("error while running DailyHub application");
}
