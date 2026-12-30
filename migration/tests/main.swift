// Run with a Developer ID signed Kestrel ZIP, its version, and a separate untrusted ZIP.
import Foundation
import CryptoKit

let fm = FileManager.default
let root = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
try fm.createDirectory(at: root, withIntermediateDirectories: false)
defer { try? fm.removeItem(at: root) }
let target = root.appendingPathComponent("Kestrel.app", isDirectory: true)
let version = CommandLine.arguments[2]
func fixture(_ arg: Int, corrupt: Bool = false) throws -> Installer {
    let zip = URL(fileURLWithPath: CommandLine.arguments[arg])
    let hash = SHA256.hash(data: try Data(contentsOf: zip)).map { String(format:"%02x",$0) }.joined()
    return Installer(version: version, destination: target, payload: zip, digest: corrupt ? "" : hash)
}
func reject(_ body: () throws -> Void) {
    do { try body(); fatalError("expected rejection") } catch {}
}
let installer = try fixture(1)
precondition(!installer.current(nil) && !installer.current("0.2.0") && installer.current("10.0.0"))
reject { try fixture(1, corrupt:true).install(replacing:nil) }
reject { try fixture(3).install(replacing:nil) }
try fm.createDirectory(at: target, withIntermediateDirectories:false)
reject { _ = try installer.installedVersion() }
try fm.removeItem(at:target)
try installer.install(replacing:nil)
let installed = try installer.installedVersion()
precondition(installed == version)
reject { try installer.install(replacing:installed) }
reject { try installer.install(replacing:nil) }
let plist = target.appendingPathComponent("Contents/Info.plist")
var old = try PropertyListSerialization.propertyList(from: Data(contentsOf:plist), format:nil) as! [String:Any]
old["CFBundleShortVersionString"] = "0.2.0"
try PropertyListSerialization.data(fromPropertyList:old,format:.xml,options:0).write(to:plist)
try installer.install(replacing:"0.2.0")
let updated = try installer.installedVersion()
precondition(updated == version)
print("PASS: archive integrity, signing identity, conflicting target, clean install, no downgrade, destination race and replacement")
