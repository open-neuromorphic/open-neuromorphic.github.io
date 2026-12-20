---
title: FEAGI
type: neuromorphic-software
secondary_categories:
  - simulators
description: >-
  Open-source, Rust-powered spiking neural network execution engine and
  embodied AI framework for robotics, featuring connectome voxel modeling and a
  real-time 3D Brain Visualizer.
website: 'https://brainsforrobots.com/feagi'
dependencies: 'Rust (feagi-core crates), Python 3.10+, ZeroMQ (optional: Godot Engine for Brain Visualizer)'
field_of_application: 'Robotics, Embodied AI, Machine Learning, Neuroscience'
source_code: 'https://github.com/feagi/feagi'
pypi_id: feagi
license: Apache-2.0
supports_hardware: false
supports_NIR: false
language: 'Rust, Python'
maintainer:
  - Neuraville
draft: false
---

## Overview

**FEAGI (Framework for Evolutionary Artificial General Intelligence)** is an open-source, biologically inspired spiking neural network (SNN) execution engine developed by Neuraville for **robotics and embodied AI** ([Nadji-Tehrani & Eslami, 2020](https://doi.org/10.1109/TNNLS.2020.2965567)). Rather than training monolithic neural networks offline on static datasets, FEAGI models artificial brains through neuroembryogenesis-inspired connectomes—arranging heterogeneous cortical regions as 3D voxel populations that connect directly to physical or simulated sensors and actuators in real time.

At its core, FEAGI runs locally as a **standalone, Rust-powered execution engine** ([`feagi/feagi-core`](https://github.com/feagi/feagi-core)), paired with official open-source SDKs for [Python (`feagi/feagi`)](https://github.com/feagi/feagi), Rust, and Java, plus an open-source Godot-based [3D Brain Visualizer (`feagi/brain-visualizer`)](https://github.com/feagi/brain-visualizer) for inspecting live spiking activity and connectome topology.

## Key Capabilities

- **Standalone Local Execution:** Installable directly via `pip install feagi` (full engine, SDK, and Brain Visualizer) or `pip install feagi-core` (headless Rust engine + Python bindings) on Linux, macOS, and Windows without requiring a cloud account.
- **Connectome & Plasticity Modeling:** Supports individual spiking neuron dynamics (membrane potential, leak, refractory periods), structural plasticity (neurogenesis and synaptogenesis), and modular reusable brain regions ("genomes").
- **Embodied Robotics Integration:** Communicates over standardized ZeroMQ and REST interfaces so the same spiking connectome can drive physical robots, physics simulators, or virtual agents in real time, including FPGA-deployed Central Pattern Generator (CPG) locomotion research ([Ereifej et al., 2024](https://doi.org/10.1109/ICRC64395.2024.10937017)).
- **Deterministic Execution:** Recent architectural work formalizes deterministic burst execution, replay/auditability, and hardware/ASIC co-design pathways ([Mondal et al., 2026](https://doi.org/10.1109/DCAS69364.2026.11544706)).

## Openness and Companion Ecosystem

- **Open-Source Core (`Apache-2.0`):** Both the core Rust crates (`feagi/feagi-core`, verbatim `Apache-2.0`) and the Python SDK (`feagi/feagi`) are open source and operate standalone locally.
- **Companion Desktop Application:** Neuraville also distributes **NeuroRobotics Studio** (`brainsforrobots.com/nrs`), a separate desktop GUI environment built on top of FEAGI for graphical connectome editing and web-portal sharing; it is optional and not required to run the open-source FEAGI engine or SDKs.

## Related publications

| Date | Title | Authors | Venue/Source |
|------|-------|---------|--------------|
| December 2020 | [A Brain-Inspired Framework for Evolutionary Artificial General Intelligence](https://doi.org/10.1109/TNNLS.2020.2965567) | Mohammad Nadji-Tehrani, Ali Eslami | IEEE Transactions on Neural Networks and Learning Systems (Vol. 31, No. 12, pp. 5257–5271) |
| December 2024 | [A Configurable CPG Controller using Connectome based SNN on FPGA for Robot Locomotion](https://doi.org/10.1109/ICRC64395.2024.10937017) | Joseph Ereifej, Kevin Araujo, Mohammad Nadji-Tehrani, Rajkumar Kubendran | IEEE International Conference on Rebooting Computing (ICRC) |
| 2026 | [FEAGI: A Deterministic and Composable Neuromorphic Framework](https://doi.org/10.1109/DCAS69364.2026.11544706) | Soumik Sarkar Mondal, Mohammad Nadji-Tehrani, Hrishikesh Das | IEEE 19th Dallas Circuits and Systems Conference (DCAS) |
