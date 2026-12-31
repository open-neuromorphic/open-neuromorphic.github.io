---
title: SNE - PULP Platform (ETH Zurich & University of Bologna)
product_name: SNE (Sparse Neural Engine)
image: charlie-the-bear.jpg
description: >-
  Explore SNE, an open-RTL 22 nm FD-SOI energy-proportional digital spiking
  neural network accelerator developed by the PULP Platform at ETH Zurich and
  the University of Bologna for sparse event-based vision.
org_slug: "pulp-platform"
organization:
  group_name: PULP Platform (Integrated Systems Laboratory)
  product_page_link: 'https://github.com/pulp-platform/sne'
product:
  announced_date: '2022-03-14'
  applications: >-
    Event-based vision, DVS gesture recognition, Nano-UAV perception,
    Ultra-low-power edge inference
  availability: open-rtl
  availability_note: SystemVerilog RTL under SHL-0.51 (Apache-2.0 option) and Python model under Apache-2.0; academic 22 nm tape-out
  chip_type: Digital
  interfaces: 'AXI/PULP cluster interconnect, AER event streams (inside Kraken SoC)'
  license: SHL-0.51
  neurons: Configurable event-driven spiking convolutional layers
  open_hardware: true
  openness: open-hardware
  realization: fpga-rtl
  repo_url: 'https://github.com/pulp-platform/sne'
  synapses: On-chip SRAM weight and state storage
  weight_bits: 4-bit quantized
  activation_bits: 1-bit spikes (sparse spatiotemporal events)
  on_chip_learning: false
  power: 0.221 pJ/SOP (IBM DVS-Gesture); up to 4.5 TSOP/s/W in 22 nm FD-SOI
  release_year: 2022
  release_date: '2022-03-14'
  software: vsne_conv (Python model), Bender RTL build system, ModelSim testbench
  status:
    announced: true
    released: true
    retired: false
summary: >-
  SNE (Sparse Neural Engine) is an open-RTL digital neuromorphic accelerator
  from the PULP Platform (ETH Zurich and University of Bologna) designed to
  execute sparse event-based convolutions with energy proportional to incoming
  event activity. Fabricated in 22 nm FD-SOI inside the heterogeneous Kraken
  SoC, its SystemVerilog RTL is openly released under the Solderpad Hardware
  License (SHL-0.51).
draft: false
development_note: "AI-supported draft prepared with Gemini Neon (research synthesis, citation verification, and editorial drafting)."
---

## Overview

Event-based cameras such as Dynamic Vision Sensors (DVS) output sparse streams of asynchronous brightness changes rather than dense video frames, yet conventional frame-based CNN accelerators burn energy multiplying zeros across the entire image plane. Developed by the **PULP Platform** team at **ETH Zurich (Integrated Systems Laboratory)** and the **University of Bologna**, the **Sparse Neural Engine (SNE)** addresses this mismatch directly in digital silicon by scaling computation (and energy consumption) proportionally to the sparsity of incoming events.[^dimauro2022sne]

Rather than standing alone as an isolated research chip, SNE was architected as a modular hardware accelerator and taped out in **22 nm FD-SOI** inside **Kraken**, a heterogeneous multi-sensor fusion RISC-V System-on-Chip targeting ultra-low-power visual processing on nano-UAVs and edge robotics.[^dimauro2022kraken] Inside Kraken, SNE works alongside a parallel RISC-V cluster and CUTIE (a ternary frame-based neural network accelerator) so a single edge system can combine asynchronous event-camera tracking with dense frame-based recognition.

## Architecture

SNE is a fully digital, clock-driven architecture specialized for **4-bit quantized event-based convolutional spiking neural networks (eCNNs / SNNs)**:[^dimauro2022sne]

- **Energy-Proportional Event Processing:** Operations are triggered strictly by active spatiotemporal input events rather than dense feature maps, preserving input sparsity throughout convolutional layers.
- **Data Reuse and Local SRAM:** Explicit spatial and temporal event-location encoding paired with on-chip SRAM buffering minimizes costly off-chip memory transfers.
- **Measured / Post-Layout Efficiency (22 nm FD-SOI):** Reported figures in the DATE 2022 paper reach up to **51.2 GSOP/s** peak throughput, **~4.5 TSOP/s/W** energy efficiency, and **0.221 pJ/SOP** on the IBM DVS-Gesture classification benchmark.[^dimauro2022sne]
- **Heterogeneous SoC Role (Kraken):** Integrating SNE with a PULP RISC-V host allows conventional pre-/post-processing and control code to run in software while offloading sparse spiking convolutions to SNE.[^dimauro2022kraken]

## Software and Tools

The [pulp-platform/sne](https://github.com/pulp-platform/sne) repository provides both hardware RTL and a companion software model:

- **`rtl/` & `sim/`:** SystemVerilog RTL and standalone convolutional regression testbenches managed via PULP's [Bender](https://github.com/pulp-platform/bender) dependency tool.
- **`vsne_conv/`:** A high-level Python behavioral model of the SNE accelerator (licensed separately under `Apache-2.0`) for verifying event-based convolutional workloads against hardware execution.

## Openness and Availability

- **Openness:** **Open-source RTL**, released under permissive licenses: **Solderpad Hardware License v0.51 (`SHL-0.51`)** for the SystemVerilog RTL and **Apache-2.0** for `vsne_conv`.
- **Hardware & Academic Access:** **No commercial silicon or off-the-shelf dev kit is sold**; Kraken/SNE was fabricated as an academic 22 nm research tape-out. Anyone can inspect, simulate, or adapt the RTL from GitHub without an NDA.
- **Maintenance & Tooling Caveats:** As documented in the repository, the standalone simulation flow targets commercial **ModelSim**, and `pulp-platform/sne` has had no public commits since **November 2022** as the PULP group progressed to follow-on heterogeneous SoCs (such as Kraken and Siracusa). It remains a clean, citable reference architecture for open-RTL sparse SNN acceleration.

## Selected References

[^dimauro2022sne]: Di Mauro, A., Prasad, A. S., Huang, Z., Spallanzani, M., Conti, F. & Benini, L. "SNE: an Energy-Proportional Digital Accelerator for Sparse Event-Based Convolutions." *Design, Automation & Test in Europe Conference & Exhibition (DATE)*, 825–830 (2022). [doi:10.23919/DATE54114.2022.9774552](https://doi.org/10.23919/DATE54114.2022.9774552) (open preprint: [arXiv:2204.10687](https://arxiv.org/abs/2204.10687))

[^dimauro2022kraken]: Di Mauro, A., Scherer, M., Rossi, D. & Benini, L. "Kraken: A Direct Event/Frame-Based Multi-sensor Fusion SoC for Ultra-Efficient Visual Processing in Nano-UAVs." *IEEE Hot Chips 34 Symposium (HCS)*, 1–19 (2022). [doi:10.1109/HCS55958.2022.9895621](https://doi.org/10.1109/HCS55958.2022.9895621) (open preprint: [arXiv:2209.01065](https://arxiv.org/abs/2209.01065))
