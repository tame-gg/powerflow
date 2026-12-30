# Powerflow has moved to Kestrel

Powerflow has been incorporated into [Kestrel](https://tame.gg/projects/kestrel). Standalone development has ended. This repository preserves the original source and release history.

In **Kestrel 0.4.0**, open **Battery** for live power flow, fan and sensor readings, and charging history. Open **More Devices** for iPhones, iPads and compatible accessories. Kestrel imports compatible charging sessions without changing Powerflow’s original database.

Use Powerflow’s update checker to get the [Kestrel installer](https://github.com/tame-gg/powerflow/releases/tag/v2026-52-3). The update replaces the standalone monitor. Cancel skips the Kestrel installation and leaves the installer in place. **Interim Sparkle release for existing Powerflow users.** Use Check for Updates in Powerflow. The installer and Kestrel use ad-hoc code signatures and have no Apple notarization. macOS may block direct downloads. Wait for the Developer ID release if you need Apple verification.

[Powerflow 2026.52.2](https://github.com/tame-gg/powerflow/releases/tag/v2026-52-2) remains the last standalone release. Keep Powerflow’s application data if you want to carry your history into Kestrel.

<a href="https://tame.gg/projects/powerflow"><img src="docs/images/banner.svg" width="100%" alt="Powerflow: see where your Mac's power goes. 96 watts flow into the battery, chip, screen and fans."></a>

## Original Powerflow features

- **Power flow**: a live diagram of power coming in from the adapter or battery and going out to the screen, the SoC, the fans and everything else, with ribbon widths in proportion to watts.
- **Fans**: each fan's speed, with an estimate of its power draw. Fans have no power sensor, so this is modelled from speed.
- **Inside Other**: what's left once screen, SoC and fans are accounted for, with the Thunderbolt ports measured separately.
- **Raw SMC readings**: every live power reading the Mac's system management controller exposes, named where the meaning is publicly known.
- **Battery**: charge, health against design capacity, cycle count and temperature.
- **Charging history**: each charging session, with its curve, average and peak power.
- **Paired devices**: battery and power for iPhones and iPads connected over USB or Wi-Fi.

Runs on Apple Silicon Macs, including macOS 27.

## Build the historical monitor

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
