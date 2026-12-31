---
description: >
  Explore ModNEF, an open-source CERN-OHL-S-2.0 modular VHDL FPGA neuromorphic
  emulator for low-power edge spiking neural network inference, developed by the
  BioInsp group at CRIStAL, University of Lille.
development_note: >
  Drafted from the public ModNEF GitLab repository (ModNEF2 branch, codemeta.json,
  and VHDL sources), CrossRef metadata for doi:10.1145/3730581, and HAL open-access
  record hal-05033844v1.
org_slug: university-of-lille
organization:
  org_logo: null
  product_page_link: https://gitlab.univ-lille.fr/bioinsp/ModNEF
product:
  applications: >-
    Low-power edge SNN inference, Quantization-aware training and PTQ evaluation,
    Modular FPGA neuromorphic prototyping
  chip_type: Digital (FPGA)
  neurons: Configurable (target FPGA LUT/BRAM dependent)
  synapses: Configurable (target FPGA BRAM/distributed RAM dependent)
  on_chip_learning: false
  power: null
  release_year: 2024
  release_date: '2024-10-20T00:00:00Z'
  software: modnef Python CLI/library (v2.5.1), PyTorch / snnTorch, Tonic, Vivado VHDL
  status:
    announced: true
    released: true
    retired: false
  availability: open-rtl
  availability_note: Public VHDL RTL (CERN-OHL-S-2.0) and Python tooling (GPL-3.0-or-later) on University of Lille GitLab, validated on Digilent Arty-Z7 20
  openness: open-hardware
  open_hardware: true
  license: CERN-OHL-S-2.0
  realization: fpga-rtl
  repo_url: https://gitlab.univ-lille.fr/bioinsp/ModNEF
product_name: ModNEF
software_tags:
  - snntorch
summary: >-
  ModNEF (Modular Neuromorphic Emulator for FPGA) is an open-source, clock-driven
  VHDL neuromorphic hardware architecture and Python/snnTorch deployment framework
  from CRIStAL at the University of Lille for modular, low-power edge spiking
  neural network inference on FPGAs.
title: ModNEF by University of Lille
---

## Overview

**ModNEF** (**Mod**ular **N**euromorphic **E**mulator for **F**PGA) is an open-source digital neuromorphic hardware architecture and deployment toolkit developed by the BioInsp group at the CRIStAL research center (UMR 9189), University of Lille, France.[^saulquin2025]

ModNEF structures spiking neural networks (SNNs) as independent hardware modules communicating over point-to-point connections. Its clock-driven emulation model updates neuron states at regular intervals, allowing researchers to compose custom network topologies and extend the platform with new neuron dynamics, routing blocks, or learning modules without redesigning the entire accelerator.

## Architecture & Capabilities

- **Modular Neuron & Routing Blocks (`ModNEF_Sources/`):** The `ModNEF2` VHDL source tree ships multiple neuron module families, including Integrate-and-Fire (**IF**), Beta-LIF (**BLIF**), Simplified LIF (**SLIF**), and **ShiftLIF**, with parallel, pipelined, sequential, and recurrent variants alongside `splitter`, `merger`, and `arbiter` routing modules.
- **Host & Debugging Interfaces:** Provides UART (`uart_classifier`, `uart_xstep`, and timer-equipped variants) and **AXI-Stream** (`axi_stream_wrapper.vhd`, `AXI_Stream_Controller.vhd`) I/O modules, paired with simulation-only `ModNEF_Debugger` VHDL probes for Vivado verification.
- **Offline Training & Quantization Pipeline:** The companion Python package (`modnef` v2.5.1 in `ModNEF2`, replacing the earlier `modneflib` layout) integrates with **PyTorch**, **[snnTorch](/neuromorphic-computing/software/snn-frameworks/snntorch/)**, and **Tonic** to generate project scaffolds, train models offline, run post-training quantization (PTQ) or quantization-aware training (QAT) with quantizer schedulers, emit VHDL and memory initialization files, and evaluate inference on hardware via `pyserial`.
- **Benchmarks:** Evaluated on MNIST and N-MNIST classification workloads.[^saulquin2025]

## Toolchain, Targets & Licensing

- **Target Hardware & Toolchain:** Implemented and validated on the **Digilent Arty-Z7 20** (AMD/Xilinx Zynq-7000 XC7Z020) using **Vivado**. The current `single_port_ram.vhd` memory primitive instantiates Xilinx Parameterized Macros (`xpm.vcomponents`), so non-Xilinx FPGA targets require replacing that memory wrapper.
- **Host Package:** Installable on Linux with Python 3.8+, providing the `modnef` CLI scaffold generator and Python modules for architecture building, debugging, drivers, and quantization. Earlier ModNEF v2.1 documentation also described a standalone Rust UART driver.
- **Dual Open Licensing:** FPGA VHDL sources are licensed under **CERN-OHL-S-2.0** (CERN Open Hardware Licence Version 2, Strongly Reciprocal), and the companion Python software is licensed under **GPL-3.0-or-later**.

## Selected References

[^saulquin2025]: Saulquin, A., Fatahi, M., Boulet, P., & Meftali, S. "ModNEF: An Open Source Modular Neuromorphic Emulator for FPGA for Low-Power In-Edge Artificial Intelligence." *ACM Transactions on Architecture and Code Optimization* 22(2), 1-24 (2025). [doi:10.1145/3730581](https://doi.org/10.1145/3730581) · [HAL hal-05033844](https://hal.science/hal-05033844v1)
