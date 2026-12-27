---
title: AugurRS
description: >-
  Cross-platform Rust workbench for event-based vision cameras to record,
  replay, visualize in linked 2D and GPU 3D views, and analyze event streams.
logo: augur-rs.png
website: 'https://github.com/muthmann/augur-rs/releases/latest'
dependencies: 'Rust (egui, wgpu, rusb), optional Python (NumPy) client'
field_of_application: 'Event-Based Vision, Data Processing, Visualization'
source_code: 'https://github.com/muthmann/augur-rs'
license: MIT
supports_hardware: false
supports_NIR: false
language: 'Rust, Python'
maintainer: "Mika Uthmann"
draft: false
development_note: "AI-supported draft prepared with Gemini Neon (repository review and editorial drafting)."
---

## Overview

**AugurRS** is an open-source, cross-platform desktop workbench and command-line toolkit for event-based (neuromorphic) vision, written in Rust. It provides native applications for macOS, Linux, and Windows to record, replay, inspect, and analyze event streams without requiring the Metavision SDK or OpenEB.

## Key Capabilities

- **Linked 2D and GPU 3D Views:** Inspect event streams as a 2D event image and as a space-time 3D point cloud side by side, with synchronized selection across views and quick switching between 2D, split, and 3D modes.
- **Direct Camera Capture and Recording:** Includes built-in USB 3 support for the Prophesee EVK4 (IMX636) with live controls for biases, region of interest, pixel masks, and noise filters. Recording is decoupled from display rendering and writes sidecar metadata alongside captures. Additional cameras (iniVation, Prophesee EVK1/EVK3, CenturyArks, IDS, and Lucid) are available in beta through the companion Event Cameras plugin.
- **Broad Format Support:** Replays `.raw` (EVT3), `.dat`, `.es`, `.aedat4`, `.csv`, `.bin`, `.npy`, and `.h5` / `.hdf5` (via source build) recordings with real-time pacing, frame stepping, and TIFF export.
- **CLI and Python Integration:** Ships with the `augur` command-line tool (`devices`, `record`, `analyze`) for scripted capture and batch processing, plus the `augur_events` Python client for streaming NumPy arrays (including structured arrays from Tonic, Faery, or Expelliarmus) directly into the viewer over loopback.
- **Runtime Plugin System:** Supports runtime-loaded Rust plugins (ABI v7) for custom analysis algorithms, overlays, plots, 3D layers, camera sources, and a live bridge to ImageJ and Fiji.

## Getting Started

Prebuilt installers and archives for macOS (`.dmg`), Windows (`.exe`), and Linux (`.AppImage`), along with the `augur` CLI, are available from the [GitHub Releases](https://github.com/muthmann/augur-rs/releases/latest) page. The project can also be built from source with Cargo (`cargo run --release --bin AugurRS`), and the optional Python event client can be installed from the repository with `python -m pip install ./python`.
