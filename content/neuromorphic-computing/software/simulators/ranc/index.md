---
title: RANC
type: neuromorphic-software
secondary_categories:
  - fpga-implementations
description: >-
  Open-source MIT-licensed neuromorphic architecture experimentation ecosystem
  combining a configurable C++ software simulator, Vivado VHDL FPGA IP cores,
  and TensorFlow mapping tools from the University of Arizona.
website: 'https://ua-rcl.github.io/projects/ranc/'
dependencies: 'C++11+ (simulator), Xilinx Vivado (FPGA IP), Python / TensorFlow (training & mapping utilities)'
field_of_application: 'Neuromorphic Architecture Exploration, FPGA Emulation, Hardware-Software Co-Design'
source_code: 'https://github.com/UA-RCL/RANC'
license: MIT
supports_hardware: true
supports_NIR: false
language: 'C++, VHDL, Python'
maintainer:
  - University of Arizona Reconfigurable Computing Lab
draft: false
development_note: "AI-supported draft prepared with Gemini Neon (research synthesis, citation verification, and editorial drafting)."
---

## Overview

Exploring architectural trade-offs in digital neuromorphic hardware, such as crossbar dimensions, router topologies, or neuron precision, often requires either access to proprietary ASICs or writing custom RTL and cycle-accurate simulators from scratch. **RANC (Reconfigurable Architecture for Neuromorphic Computing)**, developed by the **Reconfigurable Computing Lab (RCL) at the University of Arizona** in collaboration with researchers at Carnegie Mellon University, UIUC, and the Air Force Research Laboratory, provides a unified open-source ecosystem spanning both software simulation and FPGA hardware emulation.[^mack2021]

Inspired by scalable digital multi-core crossbar architectures such as IBM TrueNorth while remaining fully parameterized and open, RANC allows researchers to train spiking networks, test architectural configurations quickly in a C++ behavioral simulator, and deploy identical network configurations onto Xilinx FPGAs through synthesizable VHDL IP cores.

## Ecosystem Components

The [UA-RCL/RANC](https://github.com/UA-RCL/RANC) repository is structured into four tightly coupled sub-projects:

- **Software Simulator (`simulator/`):** A configurable C++ simulator that models multi-core neuromorphic routing, crossbar connectivity, and discrete-time spiking dynamics for rapid architecture exploration before hardware synthesis.
- **FPGA Hardware IP (`hardware/`):** Synthesizable VHDL hardware modules and Vivado project infrastructure for building and deploying parameterized RANC cores on Xilinx FPGAs.
- **Software & Training Utilities (`software/`):** Python and TensorFlow tooling for training networks and compiling weights, connectivity, and input spike streams into simulation and FPGA emulation payloads.
- **Benchmarks & Experiments (`experiments/`):** End-to-end example experiments demonstrating the workflow from network definition through software simulation and hardware execution.

## Openness and Maintenance Status

- **Open-Source License (`MIT`):** All simulator, VHDL FPGA IP, and software tooling components are released under the permissive **MIT License**, with full citation metadata included via `CITATION.cff`.
- **Activity Note:** The public GitHub repository has had no commits since January 2024 and no tagged GitHub releases. However, in November 2026 outreach coordinated by Open Neuromorphic ([issue #451](https://github.com/open-neuromorphic/open-neuromorphic.github.io/issues/451)), the maintainers confirmed that active development continues internally (focusing on integrating RANC with heterogeneous runtime systems) and expressed interest in collaborating with community researchers on FPGA workflows.

## Selected References

[^mack2021]: Mack, J., Purdy, R., Rockowitz, K., Inouye, M., Richter, E., Valancius, S., Kumbhare, N., Hassan, M. S., Fair, K., Mixter, J. & Akoglu, A. "RANC: Reconfigurable Architecture for Neuromorphic Computing." *IEEE Transactions on Computer-Aided Design of Integrated Circuits and Systems* 40(11), 2265–2278 (2021). [doi:10.1109/TCAD.2020.3038151](https://doi.org/10.1109/TCAD.2020.3038151)
