use std::str::FromStr;

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri::{
    menu::{AboutMetadataBuilder, Menu, MenuBuilder, MenuItemBuilder, SubmenuBuilder},
    AppHandle, Wry,
};
use tauri_specta::Event;

use crate::ext::WebviewWindowExt;

#[derive(
    Debug,
    Clone,
    Copy,
    Serialize,
    Deserialize,
    Type,
    Event,
    strum::EnumString,
    strum::AsRefStr,
    strum::Display,
)]
pub enum MenuEvent {
    Preferences,
    Close,
}

/// Version as people see it: YYYY-WEEK-BUILD, e.g. 2026-49-1. Cargo needs the
/// dotted form (2026.49.1); see scripts/bump-version.mjs.
fn display_version() -> String {
    format!(
        "{}-{:0>2}-{}",
        env!("CARGO_PKG_VERSION_MAJOR"),
        env!("CARGO_PKG_VERSION_MINOR"),
        env!("CARGO_PKG_VERSION_PATCH"),
    )
}

pub fn setup_menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    app.on_menu_event(move |app, event| {
        #[cfg(all(target_os = "macos", feature = "sparkle"))]
        if event.id.0 == "check_updates" {
            use tauri_plugin_sparkle_updater::SparkleUpdaterExt;
            if let Some(updater) = app.sparkle_updater() {
                if let Err(err) = updater.check_for_updates() {
                    log::error!("Update check failed: {err}");
                }
            }
            return;
        }
        if let Ok(event) = MenuEvent::from_str(&event.id.0) {
            handle_menu_event(app, event);
        } else {
            // println!("Unknown menu event: {}", event);
        }
    });
    let app_menu = SubmenuBuilder::new(app, "powerflow").about(Some(
        AboutMetadataBuilder::new()
            .authors(Some(vec!["tame-gg".to_string()]))
            .license(Some("MIT"))
            .version(Some(display_version()))
            .build(),
    ));
    #[cfg(all(target_os = "macos", feature = "sparkle"))]
    let app_menu = app_menu.text("check_updates", "Check for Updates…");
    let app_menu = app_menu
        .separator()
        .item(
            &MenuItemBuilder::with_id(MenuEvent::Preferences, "Preferences")
                .accelerator("Cmd+,")
                .build(app)?,
        )
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .quit()
        .build()?;

    let view_menu = SubmenuBuilder::new(app, "View").fullscreen().build()?;

    let menu = MenuBuilder::new(app)
        .item(&app_menu)
        // .item(&file_menu)
        // .item(&edit_menu)
        .item(&view_menu)
        // .item(&window_menu)
        .build()?;

    Ok(menu)
}

pub fn handle_menu_event(app: &AppHandle, event: MenuEvent) {
    // event.emit(app).unwrap();
    match event {
        MenuEvent::Preferences => {
            app.get_or_create_window("settings")
                .unwrap()
                .0
                .show()
                .unwrap();
        }
        MenuEvent::Close => {
            app.exit(0);
        }
    }
}
