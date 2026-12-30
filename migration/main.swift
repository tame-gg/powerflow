import AppKit

let application = NSApplication.shared
application.setActivationPolicy(.regular)
application.activate(ignoringOtherApps: true)

func alert(_ title: String, _ text: String, _ action: String) -> Bool {
    let panel = NSAlert()
    panel.messageText = title
    panel.informativeText = text
    panel.addButton(withTitle: action)
    panel.addButton(withTitle: "Cancel").keyEquivalent = "\u{1b}"
    return panel.runModal() == .alertFirstButtonReturn
}

func migrate() throws -> Bool {
    guard let payload = Bundle.main.url(forResource: "Kestrel", withExtension: "zip"),
          let digest = Bundle.main.object(forInfoDictionaryKey: "KestrelSHA256") as? String else {
        throw MigrationError("The Kestrel installer is missing.")
    }
    let installer = Installer(version: "0.4.0", destination: Installer.target(), payload: payload, digest: digest)
    let existing = try installer.installedVersion()
    let ready = installer.current(existing)
    let action = ready ? "Open Kestrel" : existing == nil ? "Install and Open Kestrel" : "Update and Open Kestrel"
    let result = ready ? "Kestrel is already installed." :
        "This will \(existing == nil ? "install" : "update") Kestrel \(installer.version) at \(installer.destination.path)."
    #if SPARKLE_INTERIM
    let notice = "This interim build uses ad-hoc signing and has no Apple notarization. You can cancel and wait for the Developer ID release.\n\n"
    #else
    let notice = ""
    #endif
    guard alert("Powerflow has moved to Kestrel",
        "Find power flow and charging history in Battery, and your iPhone and iPad in More Devices. Kestrel copies your charging history and leaves the original data in place.\n\n\(notice)\(result)", action) else { return false }
    if !ready {
        while !NSRunningApplication.runningApplications(withBundleIdentifier: Installer.identifier).isEmpty {
            if !alert("Quit Kestrel to continue", "Quit Kestrel from its menu bar, then try again.", "Try Again") { return false }
        }
        try installer.install(replacing: existing)
    }
    let configuration = NSWorkspace.OpenConfiguration()
    configuration.activates = true
    NSWorkspace.shared.openApplication(at: installer.destination, configuration: configuration) { _, error in
        if let error { NSAlert(error: error).runModal() }
        NSApp.terminate(nil)
    }
    return true
}

DispatchQueue.main.async {
    do {
        if try migrate() { return }
    } catch {
        if alert("Couldn't install Kestrel", error.localizedDescription, "View Downloads") {
            NSWorkspace.shared.open(URL(string: "https://github.com/tame-gg/powerflow/releases/latest")!)
        }
    }
    application.terminate(nil)
}
application.run()
