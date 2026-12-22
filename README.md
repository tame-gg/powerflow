<a href="https://tame.gg/projects/powerflow"><img src="docs/images/banner.svg" width="100%" alt="Powerflow: see where your Mac's power goes. 96 watts flow into the battery, chip, screen and fans."></a>

# Powerflow

See where your Mac's power goes, from the menu bar.

Powerflow is a [tame.gg](https://tame.gg) project.

## What it shows

- **Power flow**: a live diagram of power coming in from the adapter or battery and going out to the screen, the SoC, the fans and everything else, with ribbon widths in proportion to watts.
- **Fans**: each fan's speed, with an estimate of its power draw. Fans have no power sensor, so this is modelled from speed.
- **Inside Other**: what's left once screen, SoC and fans are accounted for, with the Thunderbolt ports measured separately.
- **Raw SMC readings**: every live power reading the Mac's system management controller exposes, named where the meaning is publicly known.
- **Battery**: charge, health against design capacity, cycle count and temperature.
- **Charging history**: each charging session, with its curve, average and peak power.
- **Paired devices**: battery and power for iPhones and iPads connected over USB or Wi-Fi.

Runs on Apple Silicon Macs, including macOS 27.

## Install via Homebrew

```bash
brew tap tame-gg/tap
brew trust tame-gg/tap   # Homebrew 6+
brew install --cask powerflow
```

Tap: [tame-gg/homebrew-tap](https://github.com/tame-gg/homebrew-tap). Builds are unsigned, so the cask clears Gatekeeper quarantine after install.

## Install manually

Download the latest build from [Releases](https://github.com/tame-gg/powerflow/releases/latest), clear quarantine if needed, and open it:

```bash
xattr -cr /Applications/Powerflow.app
open /Applications/Powerflow.app
```

## Build

Requires Rust, Node, and pnpm:

```bash
pnpm install
SQLX_OFFLINE=true pnpm tauri build
```

Debug binary:

```bash
SQLX_OFFLINE=true cargo build -p powerflow
```

To work on the interface without building the app, `pnpm dev` runs it in a browser with simulated readings. Add `?battery`, `?remote` or `?empty` to the URL to see other states.

## Credits

Powerflow's original base was [lzt1008/powerflow](https://github.com/lzt1008/powerflow), released under the MIT license.

SMC power key names come from [Asahi Linux](https://asahilinux.org/docs/hw/soc/smc/) and [Stats](https://github.com/exelban/stats).

## License

MIT. See [LICENSE](LICENSE).
