# Final macOS update

Powerflow 2026.52.3 is a one-time installer for Kestrel 0.4.0 on Apple Silicon. The last standalone monitor is [2026.52.2](https://github.com/tame-gg/powerflow/releases/tag/v2026-52-2). The original monitor source remains in this repository.

The installer uses Powerflow’s bundle identifier and feed key so existing installations can verify the update. It carries the signed, stapled Kestrel ZIP in its resources. After confirmation it verifies the SHA-256 digest, Developer ID, team, bundle identifier and version before moving the app into place. A current or newer Kestrel installation is opened without replacement. The installer never modifies charging history. Kestrel imports compatible sessions on first launch.

## Building the installer

Run `migration/build.sh /absolute/path/Kestrel.app /absolute/path/new-output-directory` on macOS with Xcode. The input must be a notarized and stapled Kestrel 0.4.0 app. The output needs Developer ID signing, notarization and stapling before distribution. The historical Tauri build produces the old monitor.

## Testing

Compile with `swiftc -j 1 migration/Installer.swift migration/tests/main.swift -o /tmp/powerflow-installer-tests`. Pass the test binary a signed Kestrel ZIP, its version, and a ZIP containing an untrusted test build. All test installations are isolated in a temporary directory.
