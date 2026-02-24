#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::Engine;
use reqwest::Client;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use tokio::time::sleep;

use serde_json::json;

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use windows_sys::Win32::Foundation::RECT;
use windows_sys::Win32::Graphics::Dwm::{
    DwmSetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_DONOTROUND,
};
use windows_sys::Win32::UI::Input::KeyboardAndMouse::GetAsyncKeyState;
use windows_sys::Win32::UI::WindowsAndMessaging::{
    FindWindowW, GetForegroundWindow, GetWindowRect, IsWindowVisible,
};

// Configuración del Overlay
const OVERLAY_WIDTH: f64 = 220.0;
const OVERLAY_HEIGHT: f64 = 700.0;

// Estructura para el estado de la aplicación
struct AppState {
    auto_accept: Arc<AtomicBool>,
    overlay_width: Arc<std::sync::atomic::AtomicU32>,
    overlay_height: Arc<std::sync::atomic::AtomicU32>,
    overlay_offset_x: Arc<std::sync::atomic::AtomicI32>,
    overlay_offset_y: Arc<std::sync::atomic::AtomicI32>,
    game_phase: Arc<std::sync::Mutex<String>>,
    hotkey_codes: Arc<std::sync::Mutex<Vec<i32>>>,
}

// Estructura para configuración persistente
#[derive(serde::Serialize, serde::Deserialize, Debug, Clone)]
struct OverlayConfig {
    width: u32,
    height: u32,
    offset_x: i32,
    offset_y: i32,
}

impl Default for OverlayConfig {
    fn default() -> Self {
        Self {
            width: 220,
            height: 700,
            offset_x: 0,
            offset_y: 0,
        }
    }
}

fn get_config_path(app: &AppHandle) -> PathBuf {
    app.path()
        .app_config_dir()
        .unwrap()
        .join("overlay_settings.json")
}

fn load_overlay_config(app: &AppHandle) -> OverlayConfig {
    let config_path = get_config_path(app);
    if config_path.exists() {
        if let Ok(content) = fs::read_to_string(config_path) {
            if let Ok(config) = serde_json::from_str(&content) {
                return config;
            }
        }
    }
    OverlayConfig::default()
}

fn save_overlay_config(app: &AppHandle, config: &OverlayConfig) {
    let config_path = get_config_path(app);
    if let Some(parent) = config_path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let _ = fs::write(config_path, serde_json::to_string_pretty(config).unwrap());
}

// Estructura para credenciales LCU
#[derive(Debug, Clone)]
struct LcuCredentials {
    port: String,
    password: String,
}

fn get_lcu_credentials() -> Option<LcuCredentials> {
    // Ruta por defecto en Windows
    let lockfile_path = PathBuf::from("C:\\Riot Games\\League of Legends\\lockfile");

    if !lockfile_path.exists() {
        return None;
    }

    match fs::read_to_string(lockfile_path) {
        Ok(content) => {
            // Formato: ProcessName:PID:Port:Password:Protocol
            let parts: Vec<&str> = content.split(':').collect();
            if parts.len() >= 5 {
                Some(LcuCredentials {
                    port: parts[2].to_string(),
                    password: parts[3].to_string(),
                })
            } else {
                None
            }
        }
        Err(_) => None,
    }
}

#[tauri::command]
fn toggle_auto_accept(state: tauri::State<'_, AppState>, enabled: bool) {
    state.auto_accept.store(enabled, Ordering::Relaxed);
    println!("Auto-accept toggled: {}", enabled);
}

#[tauri::command]
fn update_overlay_dimensions(
    app: AppHandle,
    state: tauri::State<'_, AppState>,
    width: u32,
    height: u32,
) {
    state.overlay_width.store(width, Ordering::Relaxed);
    state.overlay_height.store(height, Ordering::Relaxed);

    // Persistir
    let offset_x = state.overlay_offset_x.load(Ordering::Relaxed);
    let offset_y = state.overlay_offset_y.load(Ordering::Relaxed);
    save_overlay_config(
        &app,
        &OverlayConfig {
            width,
            height,
            offset_x,
            offset_y,
        },
    );
}

#[tauri::command]
fn update_hotkey(state: tauri::State<'_, AppState>, codes: Vec<i32>) {
    if let Ok(mut keys) = state.hotkey_codes.lock() {
        *keys = codes.clone();
        println!("Hotkey setting updated to: {:?}", keys);
    }
}

#[tauri::command]
fn update_overlay_offset(app: AppHandle, state: tauri::State<'_, AppState>, x: i32, y: i32) {
    state.overlay_offset_x.store(x, Ordering::Relaxed);
    state.overlay_offset_y.store(y, Ordering::Relaxed);

    // Persistir
    let width = state.overlay_width.load(Ordering::Relaxed);
    let height = state.overlay_height.load(Ordering::Relaxed);
    save_overlay_config(
        &app,
        &OverlayConfig {
            width,
            height,
            offset_x: x,
            offset_y: y,
        },
    );
}

#[tauri::command]
async fn open_settings_window(app: AppHandle) {
    if let Some(window) = app.get_webview_window("settings") {
        let _ = window.show();
        let _ = window.set_focus();
        return;
    }

    let settings_window = tauri::WebviewWindowBuilder::new(
        &app,
        "settings",
        tauri::WebviewUrl::App("index.html".into()),
    )
    .title("Ajustes Overlay")
    .inner_size(800.0, 600.0)
    .resizable(true)
    .minimizable(false)
    .always_on_top(true)
    .decorations(false)
    .build();

    if let Ok(w) = settings_window {
        let _ = w.center();
    }
}

#[tauri::command]
async fn close_settings_window(app: AppHandle) {
    if let Some(window) = app.get_webview_window("settings") {
        let _ = window.close();
    }
}

async fn identify_and_link_account(
    client: &Client,
    game_name: &str,
    tag_line: &str,
    lcu_puuid: &str,
) -> Option<String> {
    let supabase_url = "https://qeeaptyhcqfaqdecsuqc.supabase.co/rest/v1/linked_accounts_riot";
    let supabase_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlZWFwdHloY3FmYXFkZWNzdXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxMTQxNzgsImV4cCI6MjA3MDY5MDE3OH0.j4SBjerO0y0RHVj2iR5LXS1r7MCqfc-jnvRmKzMtDPU";

    // 1. Intentamos buscar por LCU PUUID primero (identidad fuerte de la app)
    let by_puuid_url = format!(
        "{}?lcu_puuid=eq.{}&select=id,lcu_puuid,game_name,tag_line",
        supabase_url, lcu_puuid
    );
    let mut found_account: Option<Value> = None;

    if let Ok(resp) = client
        .get(&by_puuid_url)
        .header("apikey", supabase_key)
        .header("Authorization", format!("Bearer {}", supabase_key))
        .send()
        .await
    {
        if let Ok(accounts) = resp.json::<Vec<Value>>().await {
            if let Some(acc) = accounts.first() {
                found_account = Some(acc.clone());
            }
        }
    }

    // 2. Si no encontramos por PUUID, buscamos por Nombre/Tag (vinculación legacy o web)
    if found_account.is_none() {
        let query_params = [
            ("game_name", format!("ilike.{}", game_name)),
            ("tag_line", format!("ilike.{}", tag_line)),
        ];

        if let Ok(resp) = client
            .get(supabase_url)
            .header("apikey", supabase_key)
            .header("Authorization", format!("Bearer {}", supabase_key))
            .query(&query_params)
            .send()
            .await
        {
            if let Ok(accounts) = resp.json::<Vec<Value>>().await {
                if let Some(acc) = accounts.first() {
                    found_account = Some(acc.clone());
                }
            }
        }
    }

    // 3. Procesar resultado
    if let Some(account) = found_account {
        // ENCONTRADO: Actualizamos LCU PUUID si falta o Nombre si cambió
        let account_id = account.get("id").and_then(|v| v.as_str())?;
        let current_lcu = account.get("lcu_puuid").and_then(|v| v.as_str());
        let current_name = account
            .get("game_name")
            .and_then(|v| v.as_str())
            .unwrap_or("");

        let needs_puuid_update = current_lcu != Some(lcu_puuid);
        let needs_name_update = !current_name.eq_ignore_ascii_case(game_name);

        if needs_puuid_update || needs_name_update {
            let mut patch_json = json!({});
            if needs_puuid_update {
                patch_json
                    .as_object_mut()
                    .unwrap()
                    .insert("lcu_puuid".to_string(), json!(lcu_puuid));
            }
            if needs_name_update {
                patch_json
                    .as_object_mut()
                    .unwrap()
                    .insert("game_name".to_string(), json!(game_name));
                patch_json
                    .as_object_mut()
                    .unwrap()
                    .insert("tag_line".to_string(), json!(tag_line));
            }

            let patch_url = format!("{}?id=eq.{}", supabase_url, account_id);
            let _ = client
                .patch(&patch_url)
                .header("apikey", supabase_key)
                .header("Authorization", format!("Bearer {}", supabase_key))
                .header("Content-Type", "application/json")
                .json(&patch_json)
                .send()
                .await;

            println!(
                "🔗 [Supabase] Identidad actualizada: {}#{}",
                game_name, tag_line
            );
        }
        return Some(account_id.to_string());
    } else {
        // NO ENCONTRADO: Creamos cuenta "App-Only"
        println!(
            "👤 [Supabase] Creando perfil App-Only para {}#{}",
            game_name, tag_line
        );
        let new_account = json!({
            "game_name": game_name,
            "tag_line": tag_line,
            "lcu_puuid": lcu_puuid,
            "is_app_only": true
            // user_id y puuid (global) quedan NULL
        });

        if let Ok(resp) = client
            .post(supabase_url)
            .header("apikey", supabase_key)
            .header("Authorization", format!("Bearer {}", supabase_key))
            .header("Content-Type", "application/json")
            .header("Prefer", "return=representation")
            .json(&new_account)
            .send()
            .await
        {
            if let Ok(created_accounts) = resp.json::<Vec<Value>>().await {
                if let Some(acc) = created_accounts.first() {
                    return acc
                        .get("id")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string());
                }
            }
        }
    }
    None
}

async fn sync_skins_to_supabase(
    client: &Client,
    linked_account_id: Option<&str>,
    puuid: &str,
    skin_ids: Vec<i64>,
) {
    let supabase_url = "https://qeeaptyhcqfaqdecsuqc.supabase.co/rest/v1/player_skins";
    let supabase_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlZWFwdHloY3FmYXFkZWNzdXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxMTQxNzgsImV4cCI6MjA3MDY5MDE3OH0.j4SBjerO0y0RHVj2iR5LXS1r7MCqfc-jnvRmKzMtDPU";

    let skins_payload: Vec<Value> = skin_ids
        .into_iter()
        .map(|id| {
            let mut val = json!({
                "puuid": puuid,
                "skin_id": id,
                "champion_id": id / 1000
            });
            if let Some(laid) = linked_account_id {
                val.as_object_mut()
                    .unwrap()
                    .insert("linked_account_id".to_string(), json!(laid));
            }
            val
        })
        .collect();

    if skins_payload.is_empty() {
        return;
    }

    match client
        .post(supabase_url)
        .header("apikey", supabase_key)
        .header("Authorization", format!("Bearer {}", supabase_key))
        .header("Content-Type", "application/json")
        .header("Prefer", "resolution=merge-duplicates")
        .json(&skins_payload)
        .send()
        .await
    {
        Ok(resp) => {
            let status = resp.status();
            if status.is_success() {
                println!(
                    "✅ [Supabase] {} skins sincronizadas para PUUID: {}",
                    skins_payload.len(),
                    puuid
                );
            } else {
                let err_body = resp.text().await.unwrap_or_default();
                eprintln!("❌ [Supabase] Error al sincronizar skins: {}", err_body);
            }
        }
        Err(e) => eprintln!("❌ [Supabase] Error de red: {}", e),
    }
}

async fn start_polling(app: AppHandle) {
    // Cliente HTTP inseguro (acepta certificados autofirmados de Riot)
    let client = Client::builder()
        .danger_accept_invalid_certs(true)
        .build()
        .unwrap_or_else(|_| Client::new());

    // Cliente seguro para Supabase
    let supabase_client = Client::new();
    let mut last_skin_sync_puuid = String::new();

    loop {
        let state = app.state::<AppState>();
        let auto_accept_enabled = state.auto_accept.load(Ordering::Relaxed);

        if let Some(creds) = get_lcu_credentials() {
            let base_url = format!("https://127.0.0.1:{}", creds.port);
            let auth = format!("riot:{}", creds.password);
            let auth_header = base64::engine::general_purpose::STANDARD.encode(auth.clone());

            // Helper para fetch
            let fetch_lcu = |endpoint: &str| {
                let url = format!("{}{}", base_url, endpoint);
                let client = client.clone();
                let auth = auth_header.clone();
                async move {
                    match client
                        .get(&url)
                        .header("Authorization", format!("Basic {}", auth))
                        .send()
                        .await
                    {
                        Ok(resp) => resp.json::<Value>().await.ok(),
                        Err(_) => None,
                    }
                }
            };

            // Helper para post
            let post_lcu = |endpoint: &str| {
                let url = format!("{}{}", base_url, endpoint);
                let client = client.clone();
                let auth = auth_header.clone();
                async move {
                    let _ = client
                        .post(&url)
                        .header("Authorization", format!("Basic {}", auth))
                        .send()
                        .await;
                }
            };

            // 1. Datos Generales
            let summoner_data = fetch_lcu("/lol-summoner/v1/current-summoner").await;
            let ranked_data = fetch_lcu("/lol-ranked/v1/current-ranked-stats").await;

            // ---------------------------------------------------------
            // NUEVO: Sincronización de Skins a Supabase con Vínculo
            // ---------------------------------------------------------
            let mut owned_skins_ids: Option<Vec<i64>> = None;
            if let Some(ref summ) = summoner_data {
                let current_puuid = summ.get("puuid").and_then(|v| v.as_str());
                let game_name = summ.get("gameName").and_then(|v| v.as_str());
                let tag_line = summ.get("tagLine").and_then(|v| v.as_str());
                let current_s_id = summ.get("summonerId").and_then(|v| {
                    v.as_i64()
                        .map(|n| n.to_string())
                        .or_else(|| v.as_str().map(|s| s.to_string()))
                });

                if let (Some(puuid), Some(s_id), Some(name), Some(tag)) =
                    (current_puuid, current_s_id, game_name, tag_line)
                {
                    if puuid != last_skin_sync_puuid {
                        println!(
                            "🔍 [LCU] Nuevo invocador detectado: {}#{}. Sincronizando...",
                            name, tag
                        );

                        // 1. Buscamos si hay una cuenta vinculada (opcional)
                        let linked_id =
                            identify_and_link_account(&supabase_client, name, tag, puuid).await;

                        // 2. Obtenemos las skins (método Colección Completa)
                        let champions_endpoint =
                            format!("/lol-champions/v1/inventories/{}/champions", s_id);
                        if let Some(champions_data) = fetch_lcu(&champions_endpoint).await {
                            if let Some(champions_array) = champions_data.as_array() {
                                let mut owned_ids = Vec::new();
                                for champion in champions_array {
                                    if let Some(skins) =
                                        champion.get("skins").and_then(|s| s.as_array())
                                    {
                                        for skin in skins {
                                            let is_owned = skin
                                                .get("ownership")
                                                .and_then(|o| o.get("owned"))
                                                .and_then(|owned| owned.as_bool())
                                                .unwrap_or(false);
                                            if is_owned {
                                                if let Some(id) =
                                                    skin.get("id").and_then(|id| id.as_i64())
                                                {
                                                    owned_ids.push(id);
                                                }
                                            }
                                        }
                                    }
                                }

                                if !owned_ids.is_empty() {
                                    println!(
                                        "📦 [LCU] {} skins encontradas. Sincronizando...",
                                        owned_ids.len()
                                    );
                                    sync_skins_to_supabase(
                                        &supabase_client,
                                        linked_id.as_deref(), // Pass None if not found
                                        puuid,
                                        owned_ids.clone(),
                                    )
                                    .await;
                                    last_skin_sync_puuid = puuid.to_string();
                                    owned_skins_ids = Some(owned_ids);
                                }
                            }
                        }
                    }
                }
            }

            // 2. Fase del Juego
            if let Some(phase_val) = fetch_lcu("/lol-gameflow/v1/gameflow-phase").await {
                let phase = phase_val.as_str().unwrap_or("Unknown").to_string();
                let _ = app.emit("lcu-phase", &phase);

                // Update phase in state
                if let Ok(mut p) = app.state::<AppState>().game_phase.lock() {
                    *p = phase.clone();
                }

                if phase == "ReadyCheck" && auto_accept_enabled {
                    println!("¡Partida encontrada! Auto-aceptando...");
                    post_lcu("/lol-matchmaking/v1/ready-check/accept").await;
                }

                let match_history = if phase != "InProgress" && phase != "ChampSelect" {
                    fetch_lcu("/lol-match-history/v1/products/lol/current-summoner/matches?begIndex=0&endIndex=10").await
                } else {
                    None
                };

                let mut payload = json!({
                    "phase": phase,
                    "summoner": summoner_data,
                    "ranked": ranked_data,
                    "autoAcceptEnabled": auto_accept_enabled,
                    "matchHistory": match_history,
                    "ownedSkins": owned_skins_ids
                });

                let payload_obj = payload.as_object_mut().unwrap();

                match phase.as_str() {
                    "EndOfGame" => {
                        if let Some(data) = fetch_lcu("/lol-end-of-game/v1/eog-stats-block").await {
                            payload_obj.insert("endOfGame".to_string(), data);
                        }
                        if let Some(lp_data) =
                            fetch_lcu("/lol-ranked/v1/current-lp-change-notification").await
                        {
                            payload_obj.insert("lpChangeNotification".to_string(), lp_data);
                        }
                    }
                    "Lobby" | "Matchmaking" | "ReadyCheck" | "ChampSelect" => {
                        if let Some(mut data) = fetch_lcu("/lol-lobby/v2/lobby").await {
                            if let Some(members) =
                                data.get_mut("members").and_then(|m| m.as_array_mut())
                            {
                                for member in members {
                                    let name_missing = member
                                        .get("summonerName")
                                        .and_then(|s| s.as_str())
                                        .map(|s| s.is_empty())
                                        .unwrap_or(true);

                                    if name_missing {
                                        if let Some(summ_id) =
                                            member.get("summonerId").and_then(|id| id.as_u64())
                                        {
                                            let profile_endpoint =
                                                format!("/lol-summoner/v1/summoners/{}", summ_id);
                                            if let Some(profile) =
                                                fetch_lcu(&profile_endpoint).await
                                            {
                                                if let Some(display_name) = profile
                                                    .get("displayName")
                                                    .and_then(|s| s.as_str())
                                                {
                                                    member["summonerName"] = json!(display_name);
                                                }
                                                if let Some(game_name) =
                                                    profile.get("gameName").and_then(|s| s.as_str())
                                                {
                                                    member["gameName"] = json!(game_name);
                                                    member["summonerName"] = json!(game_name);
                                                }
                                                if let Some(tag_line) =
                                                    profile.get("tagLine").and_then(|s| s.as_str())
                                                {
                                                    member["tagLine"] = json!(tag_line);
                                                }
                                                if let Some(puuid) =
                                                    profile.get("puuid").and_then(|s| s.as_str())
                                                {
                                                    let ranked_endpoint = format!(
                                                        "/lol-ranked/v1/ranked-stats/{}",
                                                        puuid
                                                    );
                                                    if let Some(ranked_stats) =
                                                        fetch_lcu(&ranked_endpoint).await
                                                    {
                                                        if let Some(queues) = ranked_stats
                                                            .get("queues")
                                                            .and_then(|q| q.as_array())
                                                        {
                                                            for queue in queues {
                                                                if queue
                                                                    .get("queueType")
                                                                    .and_then(|s| s.as_str())
                                                                    == Some("RANKED_SOLO_5x5")
                                                                {
                                                                    member["rankTier"] =
                                                                        queue["tier"].clone();
                                                                    member["rankDivision"] =
                                                                        queue["division"].clone();
                                                                    member["rankWins"] =
                                                                        queue["wins"].clone();
                                                                    member["rankLosses"] =
                                                                        queue["losses"].clone();
                                                                    member["rankLp"] = queue
                                                                        ["leaguePoints"]
                                                                        .clone();
                                                                    break;
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                            payload_obj.insert("lobby".to_string(), data);
                        }

                        if phase == "Matchmaking" {
                            if let Some(data) = fetch_lcu("/lol-matchmaking/v1/search").await {
                                payload_obj.insert("matchmaking".to_string(), data);
                            }
                        }

                        if phase == "ChampSelect" {
                            if let Some(data) = fetch_lcu("/lol-champ-select/v1/session").await {
                                payload_obj.insert("champSelect".to_string(), data);
                            }
                        }
                    }
                    "InProgress" => {
                        if let Some(data) = fetch_lcu("/lol-gameflow/v1/session").await {
                            payload_obj.insert("gameData".to_string(), data);
                        }
                        let live_url = "https://127.0.0.1:2999/liveclientdata/allgamedata";
                        let live_client = client.clone();
                        if let Ok(resp) = live_client.get(live_url).send().await {
                            if let Ok(live_data) = resp.json::<Value>().await {
                                payload_obj.insert("liveData".to_string(), live_data);
                            }
                        }
                    }
                    _ => {}
                }
                let _ = app.emit("game-update", &payload);
            }
        }
        sleep(Duration::from_secs(1)).await;
    }
}

async fn start_window_sync(app: AppHandle) {
    let mut last_x = 0;
    let mut last_y = 0;
    let mut last_w = 0;
    let mut last_h = 0;

    let mut is_locked = true;
    let mut was_f7_down = false;
    let mut was_hotkey_down = false;

    loop {
        if let Some(overlay) = app.get_webview_window("overlay") {
            unsafe {
                // Check F7 (0x76) for toggle
                // 0x8000 is the high-order bit (key is down)
                let f7_down = (GetAsyncKeyState(0x76) as u16 & 0x8000) != 0;

                if f7_down && !was_f7_down {
                    is_locked = !is_locked;
                    println!("Overlay Locked State: {}", is_locked);

                    let _ = overlay.set_ignore_cursor_events(is_locked);
                    let _ = app.emit("overlay-lock-state", is_locked);
                }
                was_f7_down = f7_down;

                // Check Configured Hotkey
                let hotkey_down = {
                    let state = app.state::<AppState>();
                    let keys_guard = state.hotkey_codes.lock();
                    if let Ok(keys) = keys_guard {
                        if keys.is_empty() {
                            false
                        } else {
                            // All keys must be pressed
                            keys.iter()
                                .all(|&k| (GetAsyncKeyState(k) as u16 & 0x8000) != 0)
                        }
                    } else {
                        false
                    }
                };

                if hotkey_down != was_hotkey_down {
                    let _ = app.emit("overlay-hotkey-state", hotkey_down);
                    was_hotkey_down = hotkey_down;
                }

                let hwnd_foreground = GetForegroundWindow();
                let hwnd_overlay = overlay.hwnd().map(|h| h.0 as isize).unwrap_or(0);

                // Intentar encontrar el Cliente (Lobby) o el Juego (In-Game)
                let client_name: Vec<u16> = "League of Legends\0".encode_utf16().collect();
                let hwnd_client = FindWindowW(std::ptr::null(), client_name.as_ptr());

                let game_name: Vec<u16> =
                    "League of Legends (TM) Client\0".encode_utf16().collect();
                let hwnd_game = FindWindowW(std::ptr::null(), game_name.as_ptr());

                // Prioridad a la ventana del juego si ambas existen
                let lol_hwnd = if hwnd_game != 0 && IsWindowVisible(hwnd_game) != 0 {
                    hwnd_game
                } else if hwnd_client != 0 && IsWindowVisible(hwnd_client) != 0 {
                    hwnd_client
                } else {
                    0
                };

                if lol_hwnd != 0 {
                    // Solo mostrar si LoL, el propio Overlay, o los Ajustes tienen el foco
                    let is_lol_focused = hwnd_foreground == lol_hwnd;
                    let is_overlay_focused = hwnd_foreground == hwnd_overlay;

                    let is_settings_focused = app
                        .get_webview_window("settings")
                        .map(|w| {
                            w.hwnd()
                                .map(|h| h.0 as isize == hwnd_foreground)
                                .unwrap_or(false)
                        })
                        .unwrap_or(false);

                    let is_main_focused = app
                        .get_webview_window("main")
                        .map(|w| {
                            w.hwnd()
                                .map(|h| h.0 as isize == hwnd_foreground)
                                .unwrap_or(false)
                        })
                        .unwrap_or(false);

                    if is_lol_focused
                        || is_overlay_focused
                        || is_settings_focused
                        || is_main_focused
                    {
                        let mut rect: RECT = std::mem::zeroed();
                        if GetWindowRect(lol_hwnd, &mut rect) != 0 {
                            let _ = overlay.show();

                            // Force ignore events if locked and in-game
                            // if is_locked {
                            //    let _ = overlay.set_ignore_cursor_events(true);
                            // }

                            let client_width = rect.right - rect.left;
                            let client_height = rect.bottom - rect.top;

                            // Obtener dimensiones dinámicas y fase del estado
                            let state = app.state::<AppState>();
                            let overlay_w = state.overlay_width.load(Ordering::Relaxed);
                            let offset_x = state.overlay_offset_x.load(Ordering::Relaxed);
                            let offset_y = state.overlay_offset_y.load(Ordering::Relaxed);

                            let current_phase = {
                                if let Ok(p) = state.game_phase.lock() {
                                    p.clone().to_lowercase()
                                } else {
                                    "unknown".to_string()
                                }
                            };

                            let is_in_game_phase =
                                current_phase == "inprogress" || current_phase == "reconnect";

                            let (target_x, target_y, target_w, target_h) = if !is_in_game_phase {
                                // MODO SIDEBAR (Lobby / Champ Select / Etc)
                                let _ = overlay.set_ignore_cursor_events(false);

                                let x_pos = rect.left + offset_x;
                                let y_pos = rect.top + offset_y;

                                (x_pos, y_pos, overlay_w, client_height as u32)
                            } else {
                                // MODO IN-GAME (Full Screen Overlay)
                                let _ = overlay.set_ignore_cursor_events(is_locked);

                                (
                                    rect.left,
                                    rect.top,
                                    client_width as u32,
                                    client_height as u32,
                                )
                            };

                            // Only update if changed significantly (prevent drag stutter)
                            if (target_x - last_x).abs() > 2
                                || (target_y - last_y).abs() > 2
                                || (target_w as i32 - last_w as i32).abs() > 2
                                || (target_h as i32 - last_h as i32).abs() > 2
                            {
                                let _ =
                                    overlay.set_size(tauri::Size::Physical(tauri::PhysicalSize {
                                        width: target_w,
                                        height: target_h,
                                    }));

                                let _ = overlay.set_position(tauri::Position::Physical(
                                    tauri::PhysicalPosition {
                                        x: target_x,
                                        y: target_y,
                                    },
                                ));

                                last_x = target_x;
                                last_y = target_y;
                                last_w = target_w as i32;
                                last_h = target_h as i32;
                            }
                        }
                    } else {
                        // Si LoL no tiene el foco (ej. clic en Chrome), ocultamos
                        // Optional: keep it visible if unlocked?
                        let _ = overlay.hide();
                    }
                } else {
                    // Si no se encuentra ninguna ventana de LoL
                    let _ = overlay.hide();
                }
            }
        }
        sleep(Duration::from_millis(50)).await; // 20 updates per second: fluid and efficient
    }
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let app_handle = app.handle().clone();

            // Cargar configuración persistente
            let config = load_overlay_config(&app_handle);
            println!("⚙️ Configuración cargada: {:?}", config);

            app.manage(AppState {
                auto_accept: Arc::new(AtomicBool::new(false)),
                overlay_width: Arc::new(std::sync::atomic::AtomicU32::new(config.width)),
                overlay_height: Arc::new(std::sync::atomic::AtomicU32::new(config.height)),
                overlay_offset_x: Arc::new(std::sync::atomic::AtomicI32::new(config.offset_x)),
                overlay_offset_y: Arc::new(std::sync::atomic::AtomicI32::new(config.offset_y)),
                game_phase: Arc::new(std::sync::Mutex::new("None".to_string())),
                hotkey_codes: Arc::new(std::sync::Mutex::new(vec![0x09])), // Default: Tab
            });

            // Menu de la bandeja (System Tray)
            let quit_i = tauri::menu::MenuItem::with_id(
                app,
                "quit",
                "Salir de KoreApp",
                true,
                None::<&str>,
            )?;
            let show_i =
                tauri::menu::MenuItem::with_id(app, "show", "Mostrar Panel", true, None::<&str>)?;
            let menu = tauri::menu::Menu::with_items(app, &[&show_i, &quit_i])?;

            let _tray = tauri::tray::TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .on_menu_event(
                    |app: &tauri::AppHandle, event: tauri::menu::MenuEvent| match event.id.as_ref()
                    {
                        "quit" => {
                            app.exit(0);
                        }
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        _ => {}
                    },
                )
                .on_tray_icon_event(
                    |tray: &tauri::tray::TrayIcon, event: tauri::tray::TrayIconEvent| {
                        if let tauri::tray::TrayIconEvent::Click {
                            button: tauri::tray::MouseButton::Left,
                            ..
                        } = event
                        {
                            let app = tray.app_handle();
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    },
                )
                .build(app)?;

            // Crear ventana overlay
            let overlay_window = tauri::WebviewWindowBuilder::new(
                app,
                "overlay",
                tauri::WebviewUrl::App("index.html".into()),
            )
            .title("Overlay")
            .inner_size(OVERLAY_WIDTH, OVERLAY_HEIGHT)
            .decorations(false)
            .transparent(true)
            .always_on_top(true)
            .resizable(false)
            .visible(true)
            .skip_taskbar(true)
            .focused(false)
            .build();

            match overlay_window {
                Ok(window) => {
                    println!("✅ Ventana overlay creada exitosamente");

                    // Desactivar bordes redondeados en Windows 11
                    #[cfg(target_os = "windows")]
                    if let Ok(hwnd) = window.hwnd() {
                        unsafe {
                            let preference = DWMWCP_DONOTROUND;
                            DwmSetWindowAttribute(
                                hwnd.0 as _,
                                DWMWA_WINDOW_CORNER_PREFERENCE as u32,
                                &preference as *const _ as _,
                                std::mem::size_of::<i32>() as u32,
                            );
                        }
                    }
                    // Posicionar en la esquina superior derecha
                    if let Ok(monitor) = window.current_monitor() {
                        if let Some(monitor) = monitor {
                            let size = monitor.size();
                            let _ = window.set_position(tauri::Position::Physical(
                                tauri::PhysicalPosition {
                                    x: (size.width as i32) - (OVERLAY_WIDTH as i32 + 5),
                                    y: 20,
                                },
                            ));
                        }
                    }
                }
                Err(e) => {
                    eprintln!("❌ Error creando ventana overlay: {}", e);
                }
            }

            let handle_poll = app_handle.clone();
            tauri::async_runtime::spawn(async move {
                start_polling(handle_poll).await;
            });

            let handle_sync = app_handle.clone();
            tauri::async_runtime::spawn(async move {
                start_window_sync(handle_sync).await;
            });

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                // Si es la ventana principal, solo la ocultamos
                if window.label() == "main" {
                    let _ = window.hide();
                    api.prevent_close();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            toggle_auto_accept,
            update_overlay_dimensions,
            update_overlay_offset,
            update_hotkey,
            open_settings_window,
            close_settings_window
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
