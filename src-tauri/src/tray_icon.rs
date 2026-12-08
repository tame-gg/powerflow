use std::{
    process,
    sync::atomic::{AtomicBool, Ordering},
};

use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButtonState, TrayIconBuilder, TrayIconEvent},
    ActivationPolicy, AppHandle, Manager, Runtime,
};
use objc2_app_kit::NSWindow;
use tauri_plugin_nspopover::{AppExt, WindowExt as _};
use tauri_plugin_pinia::ManagerExt;
use tauri_specta::Event;

use crate::{
    event::{PowerUpdatedEvent, PreferenceEvent},
    ext::WebviewWindowExt,
};

/// Whether the menu bar icon is shown ("statusBarVisible" preference).
static TRAY_VISIBLE: AtomicBool = AtomicBool::new(true);

/// With the menu bar icon hidden the Dock icon is the only way back into
/// Powerflow, so the app must stay a regular (Dock) app.
pub fn is_tray_visible() -> bool {
    TRAY_VISIBLE.load(Ordering::Relaxed)
}

pub fn setup_tray_icon<R: Runtime>(app: &impl Manager<R>) -> tauri::Result<()> {
    let show = MenuItemBuilder::new("Show Window").build(app)?;
    let quit = MenuItemBuilder::new("Quit").build(app)?;

    let menu = MenuBuilder::new(app)
        .item(&show)
        .separator()
        .item(&quit)
        .build()
        .unwrap();

    let tray_icon = TrayIconBuilder::with_id("main")
        .title("0 w")
        .menu_on_left_click(false)
        .menu(&menu)
        .build(app)
        .unwrap();

    tray_icon.on_menu_event(move |tray_handle, event| match event.id() {
        val if val == show.id() => {
            let (window, _) = tray_handle
                .app_handle()
                .get_or_create_window("main")
                .unwrap();

            if !window.is_visible().unwrap() {
                window.show().unwrap();
                window.set_focus().unwrap();

                tray_handle
                    .app_handle()
                    .set_activation_policy(ActivationPolicy::Regular)
                    .unwrap();
            }
        }
        val if val == quit.id() => {
            tray_handle.app_handle().cleanup_before_exit();
            process::exit(0);
        }
        _ => {}
    });

    tray_icon.on_tray_icon_event(move |tray_handle, event| {
        tauri_plugin_positioner::on_tray_event(tray_handle.app_handle(), &event);
        if let TrayIconEvent::Click {
            button_state: MouseButtonState::Up,
            ..
        } = event
        {
            let handle = tray_handle.app_handle();
            if handle.is_popover_shown() {
                handle.hide_popover();
            } else {
                handle.show_popover();
            }
        }
    });

    let visible = app
        .app_handle()
        .pinia()
        .try_get::<bool>("preference", "statusBarVisible")
        .unwrap_or(true);
    TRAY_VISIBLE.store(visible, Ordering::Relaxed);
    if let Err(e) = tray_icon.set_visible(visible) {
        log::warn!("failed to set menu bar icon visibility: {e}");
    }

    let tray = tray_icon.clone();
    PreferenceEvent::listen(app.app_handle(), move |event| {
        if let PreferenceEvent::StatusBarVisible(visible) = event.payload {
            TRAY_VISIBLE.store(visible, Ordering::Relaxed);
            let handle = tray.app_handle();
            if !visible {
                if handle.is_popover_shown() {
                    handle.hide_popover();
                }
                // Keep a Dock icon so Powerflow stays reachable.
                if let Err(e) = handle.set_activation_policy(ActivationPolicy::Regular) {
                    log::warn!("failed to set activation policy: {e}");
                }
            }
            if let Err(e) = tray.set_visible(visible) {
                log::warn!("failed to set menu bar icon visibility: {e}");
                return;
            }
            if visible {
                // Showing the icon creates a new status item, so the popover
                // has to be anchored to its new button.
                let app = handle.clone();
                let _ = handle.run_on_main_thread(move || attach_popover(&app));
            }
        }
    });

    PowerUpdatedEvent::listen(app.app_handle(), move |event| {
        tray_icon.set_title(Some(event.payload.0)).unwrap();
    });

    // With the icon hidden there is no status item to anchor the popover to
    // (and the plugin unwraps it), so attach it once the icon is shown.
    if visible {
        attach_popover(app.app_handle());
    }

    Ok(())
}

/// Turn the popover window into an NSPopover anchored to the menu bar icon.
/// Must run on the main thread, with the tray icon visible.
fn attach_popover<R: Runtime>(app: &AppHandle<R>) {
    let Some(window) = app.popover_window() else {
        log::warn!("popover window missing; menu bar popover not attached");
        return;
    };
    // The plugin unwraps the window's content view; skip rather than abort.
    let has_content_view = window
        .ns_window()
        .ok()
        .and_then(|w| unsafe { (w as *mut NSWindow).as_ref() })
        .is_some_and(|w| w.contentView().is_some());
    if !has_content_view {
        log::warn!("popover window has no content view; menu bar popover not attached");
        return;
    }
    window.to_popover();
}
