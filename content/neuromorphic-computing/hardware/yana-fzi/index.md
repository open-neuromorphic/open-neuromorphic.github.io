---
description: >
  Explore YANA (Yet Another Neuromorphic Accelerator), an open-source CERN-OHL-W-2.0
  event-driven FPGA spiking neural network accelerator from FZI with native Norse and NIR
  integration.
org_slug: fzi-research-center-for-information-technology
organization:
  org_logo: null
  product_page_link: https://github.com/fzi-forschungszentrum-informatik/yana
product:
  applications: >-
    Sparse event-based inference, Speech/audio benchmarks (SHD, N-MNIST),
    Simulation-to-hardware FPGA deployment
  chip_type: Digital (FPGA)
  neurons: Up to 1,024 per core
  synapses: Up to 131,072 per core
  on_chip_learning: false
  power: null
  release_year: 2025
  release_date: '2026-04-03T00:00:00Z'
  software: Norse, NIR, Verilator, YANA Python Framework
  status:
    announced: true
    released: true
    retired: false
  availability: open-rtl
  availability_note: Public RTL on GitHub (CERN-OHL-W-2.0 hardware / EUPL-1.2 software) targeting AMD Kria KR260 and KV260 FPGAs
  openness: open-hardware
  open_hardware: true
  license: CERN-OHL-W-2.0
  realization: fpga-rtl
  repo_url: https://github.com/fzi-forschungszentrum-informatik/yana
product_name: YANA
software_tags:
  - norse
  - neuromorphic-intermediate-representation
summary: >-
  YANA (Yet Another Neuromorphic Accelerator) is an open-source, event-driven FPGA
  neuromorphic accelerator and end-to-end Norse/NIR framework from FZI, targeting
  AMD Kria KR260/KV260 platforms with point-to-point arbitrary SNN graphs and
  near-linear sparsity scaling.
title: YANA by FZI Research Center for Information Technology
---

## Overview

**YANA (Yet Another Neuromorphic Accelerator)** is an open-source FPGA digital spiking neural network (SNN) emulator and deployment stack developed by researchers at the FZI Research Center for Information Technology in collaboration with KIT and Infineon Technologies to bridge the neuromorphic simulation-to-hardware gap.[^pachideh2025]

YANA combines a near-memory, time-multiplexed event-driven RTL accelerator with a Dockerized Python workflow integrating **Norse** for hardware-aware training and the **Neuromorphic Intermediate Representation (NIR)** for model interchange.

## Architecture & Core Specs

- **Five-Stage Event-Driven Pipeline:** Processes spikes strictly event-by-event with one-event-per-cycle input preprocessing and lookup-table membrane leak computation, avoiding dense time-stepped overhead on sparse streams.
- **Arbitrary Graph Support:** Event packets encode target neuron and synapse indices (`10-bit` neuron / `17-bit` synapse fields), enabling point-to-point recurrent topologies, weight reuse, and unstructured or structured pruning.
- **Kria KR260 Footprint:** On an **AMD Kria KR260** Robotics Starter Kit (`Zynq UltraScale+`), a single YANA core utilizes **740 LUTs**, **918 registers**, **7 BRAMs**, and **24 URAMs**, scaling up to **1,024 neurons** (`2¹⁰`) and **131,072 synapses** (`2¹⁷`) per core.[^pachideh2025]
- **Sparsity Scaling:** Evaluated on the Spiking Heidelberg Digits (SHD) benchmark, YANA demonstrates near-linear inference time scaling with both spatial and temporal spike sparsity.

## End-to-End Software Toolchain & Licensing

The companion framework ships three modules—`YANA core` (fixed-point configuration), `YANA train` (Norse hardware-aware training and pruning), and `YANA deploy` (NIR import and memory/routing generation)—with Verilator RTL testbenches included. YANA hardware sources (`hardware_accelerator/`) are licensed under **CERN-OHL-W-2.0** (incorporating MIT-licensed NoC/design elements derived from [RANC](https://github.com/UA-RCL/RANC) and `FPGADesignElements`), and `software_framework/` is licensed under **EUPL-1.2**.

## Selected References

[^pachideh2025]: Pachideh, B., Nitzsche, S., Neher, M., Krausse, J., Weigelt, C., Knobloch, K., Pazmino Betancourt, V., & Becker, J. "YANA: Bridging the Neuromorphic Simulation-to-Hardware Gap." *International Conference on Brain Informatics* (2025) / arXiv (2026). [arXiv:2604.03432](https://arxiv.org/abs/2604.03432)
