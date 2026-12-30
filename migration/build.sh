#!/bin/bash
# Build the final Powerflow Sparkle bridge from Kestrel. Default to Developer ID.
set -euo pipefail
cd "$(dirname "$0")/.."
kestrel=${1:?Pass an absolute path to a notarized Kestrel.app}
out=${2:?Pass a new absolute output directory}
[[ "$kestrel" = /*/Kestrel.app && "$out" = /* && ! -e "$out" ]]
[[ "$(plutil -extract CFBundleShortVersionString raw "$kestrel/Contents/Info.plist")" = 0.4.0 ]]
flags=(-j 1)
if [[ ${3:-} = --sparkle-interim ]]; then
  flags+=(-D SPARKLE_INTERIM)
  codesign --verify --deep --strict --all-architectures -R='identifier "gg.tame.kestrel" and cdhash H"8a5859034e142c8ec965201ad59030e3c43d28df"' "$kestrel"
else
codesign --verify --deep --strict --all-architectures -R='identifier "gg.tame.kestrel" and anchor apple generic and certificate leaf[subject.OU] = "T26SRT9YNZ" and certificate leaf[field.1.2.840.113635.100.6.1.13] exists' "$kestrel"
xcrun stapler validate "$kestrel"
spctl -a -t execute "$kestrel"
fi
lipo "$kestrel/Contents/MacOS/kestrel" -verify_arch arm64
contents="$out/powerflow.app/Contents"
mkdir -p "$contents"/{MacOS,Resources,Frameworks}
ditto -c -k --keepParent "$kestrel" "$contents/Resources/Kestrel.zip"
cp src-tauri/icons/icon.icns "$contents/Resources/"
ditto "$kestrel/Contents/Frameworks/Sparkle.framework" "$contents/Frameworks/Sparkle.framework"
swiftc "${flags[@]}" -target arm64-apple-macos12.0 -O migration/Installer.swift migration/main.swift -o "$contents/MacOS/powerflow"
python3 - "$contents" <<'PY'
import hashlib, plistlib, sys
from pathlib import Path
c = Path(sys.argv[1])
p = plistlib.loads(Path("src-tauri/Info.plist").read_bytes())
p.update(CFBundleIdentifier="Powerflow", CFBundleName="powerflow",
         CFBundleDisplayName="Powerflow", CFBundlePackageType="APPL",
         CFBundleExecutable="powerflow", CFBundleIconFile="icon.icns",
         CFBundleShortVersionString="2026.52.3", CFBundleVersion="20261230.054500",
         LSMinimumSystemVersion="12.0", LSApplicationCategoryType="public.app-category.utilities",
         KestrelSHA256=hashlib.sha256((c/"Resources/Kestrel.zip").read_bytes()).hexdigest())
(c/"Info.plist").write_bytes(plistlib.dumps(p))
PY
codesign --force --sign - "$out/powerflow.app"
codesign --verify --strict --deep "$out/powerflow.app"
