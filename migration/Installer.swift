import Foundation
import CryptoKit

struct MigrationError: LocalizedError {
    let errorDescription: String?
    init(_ message: String) { errorDescription = message }
}

struct Installer {
    static let identifier = "gg.tame.kestrel"
    let version: String
    #if SPARKLE_INTERIM
    // Pin this one arm64 CodeDirectory as well as the SHA-256 of the full archive.
    static let requirement = #"identifier "gg.tame.kestrel" and cdhash H"8a5859034e142c8ec965201ad59030e3c43d28df""#
    #else
    static let requirement = #"identifier "gg.tame.kestrel" and anchor apple generic and certificate leaf[subject.OU] = "T26SRT9YNZ" and certificate leaf[field.1.2.840.113635.100.6.1.13] exists"#
    #endif
    let destination: URL
    let payload: URL
    let digest: String
    private let fm = FileManager.default

    static func target() -> URL {
        let fm = FileManager.default
        let system = URL(fileURLWithPath: "/Applications", isDirectory: true)
        let user = fm.homeDirectoryForCurrentUser.appendingPathComponent("Applications", isDirectory: true)
        let paths = [user, system].map { $0.appendingPathComponent("Kestrel.app", isDirectory: true) }
        return paths.first { fm.fileExists(atPath: $0.path) } ?? paths[fm.isWritableFile(atPath: system.path) ? 1 : 0]
    }

    private func run(_ path: String, _ args: [String]) throws {
        let task = Process()
        task.executableURL = URL(fileURLWithPath: path)
        task.arguments = args
        try task.run()
        task.waitUntilExit()
        guard task.terminationStatus == 0 else {
            throw MigrationError("Could not unpack or verify Kestrel. Download a fresh copy from the Powerflow release page.")
        }
    }

    private func verify(_ url: URL) throws {
        try run("/usr/bin/codesign", ["--verify", "--deep", "--strict", "--all-architectures", "-R=" + Self.requirement, url.path])
    }

    // Read the plist from disk. Bundle(url:) may cache an older version after replacement.
    func installedVersion() throws -> String? {
        guard fm.fileExists(atPath: destination.path) else { return nil }
        guard try destination.resourceValues(forKeys: [.isSymbolicLinkKey]).isSymbolicLink != true,
              let info = try? Data(contentsOf: destination.appendingPathComponent("Contents/Info.plist")),
              let values = try? PropertyListSerialization.propertyList(from: info, format: nil) as? [String:Any],
              values["CFBundleIdentifier"] as? String == Self.identifier,
              let version = values["CFBundleShortVersionString"] as? String, !version.isEmpty else {
            throw MigrationError("Another item already exists at \(destination.path). Move it aside and reopen Powerflow.")
        }
        return version
    }

    func current(_ installed: String?) -> Bool {
        guard let installed else { return false }
        return installed.compare(version, options: .numeric) != .orderedAscending
    }

    func install(replacing expected: String?) throws {
        guard !current(expected) else { throw MigrationError("Kestrel is already up to date.") }
        let hash = SHA256.hash(data: try Data(contentsOf: payload))
            .map { String(format:"%02x", $0) }.joined()
        guard hash == digest else { throw MigrationError("The bundled Kestrel download is damaged.") }
        let directory = destination.deletingLastPathComponent()
        try fm.createDirectory(at: directory, withIntermediateDirectories: true)
        let stage = directory.appendingPathComponent(".powerflow-" + UUID().uuidString, isDirectory: true)
        try fm.createDirectory(at: stage, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
        defer { try? fm.removeItem(at: stage) }
        try run("/usr/bin/ditto", ["-x", "-k", payload.path, stage.path])
        let app = stage.appendingPathComponent("Kestrel.app", isDirectory: true)
        try verify(app)
        guard Bundle(url: app)?.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String == version,
              try installedVersion() == expected else {
            throw MigrationError("The app version changed. Please reopen Powerflow and try again.")
        }
        if expected == nil {
            try fm.moveItem(at: app, to: destination)
        } else {
            _ = try fm.replaceItemAt(destination, withItemAt: app, options: [.usingNewMetadataOnly])
        }
    }
}
