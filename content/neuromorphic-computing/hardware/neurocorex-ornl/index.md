---
description: >
  Explore NeuroCoreX, an open-source BSD-3-Clause VHDL FPGA spiking neural network
  emulator with on-chip STDP learning developed at Oak Ridge National Laboratory.
org_slug: oak-ridge-national-laboratory
organization:
  org_logo: null
  product_page_link: https://github.com/ORNL/NeuroCoreX
product:
  applications: >-
    Adaptive on-chip STDP learning, Arbitrary/graph-topology SNN co-design, Edge FPGA
    neuromorphic prototyping
  chip_type: Digital (FPGA)
  neurons: Up to 100 (time-multiplexed LIF)
  synapses: 10,000 recurrent + 10,000 input
  weight_bits: 8 bits (signed fixed-point)
  on_chip_learning: true
  power: ~305 mW (estimated Artix-7 on-chip)
  release_year: 2025
  release_date: '2025-06-17T00:00:00Z'
  software: Python UART API, SuperNeuroMAT, Vivado VHDL
  status:
    announced: true
    released: true
    retired: false
  availability: open-rtl
  availability_note: Public BSD-3-Clause VHDL RTL, Vivado project, and Python UART tooling on GitHub targeting Artix-7 FPGAs
  openness: open-hardware
  open_hardware: true
  license: BSD-3-Clause
  realization: fpga-rtl
  repo_url: https://github.com/ORNL/NeuroCoreX
product_name: NeuroCoreX
summary: >-
  NeuroCoreX is an open-source VHDL FPGA neuromorphic emulator from Oak Ridge National
  Laboratory supporting all-to-all bidirectional SNN connectivity, time-multiplexed
  LIF neurons, and on-chip Spike-Timing-Dependent Plasticity (STDP) controlled over
  UART from Python.
title: NeuroCoreX by Oak Ridge National Laboratory
---

## Overview

**NeuroCoreX** (`ORNL/NeuroCoreX`) is an open-source VHDL spiking neural network (SNN) emulator developed at Oak Ridge National Laboratory (ORNL) for flexible hardware/software co-design and on-chip plasticity experimentation on low-cost FPGAs.[^gautam2025]

Unlike fixed feed-forward SNN inference accelerators, NeuroCoreX models fully reconfigurable all-to-all bidirectional networks—supporting arbitrary layered or small-world graph topologies—and integrates real-time on-chip Spike-Timing-Dependent Plasticity (STDP).

## Architecture & Measured Metrics

- **Time-Multiplexed Core & Memory:** Uses a single pipelined physical Leaky Integrate-and-Fire (LIF) neuron circuit with current-based exponential synapses and BRAM-backed weight/trace storage to emulate up to **100 neurons**, **10,000 recurrent all-to-all synapses**, and **10,000 feedforward input synapses** with signed **8-bit** fixed-point weights.
- **Dual Clock Domains on Artix-7:** Combines a **100 MHz** BRAM access and UART host clock with a **100 kHz** neural state-update clock (yielding ~1 ms biological-time steps at 100 neurons, scalable by clock selection).
- **On-Chip STDP & Observability:** Implements a rectangular STDP weight-update window directly in VHDL, streaming live FIFO-buffered spike rasters, membrane potential traces, and post-learning synaptic weights back to a Python UART host for comparison with SuperNeuroMAT simulations.
- **Power Profile:** Estimated total on-chip power on an Artix-7 FPGA is approximately **305 mW** (roughly 75% dynamic power, dominated by the MMCM and BRAM trace/weight accesses).

## Licensing & Availability

The VHDL RTL, Vivado project files (`AG_NCX`), testbenches, and host utilities are released permissively on GitHub under the **BSD-3-Clause** license (`ORNL/NeuroCoreX`) and registered via DOE CODE.[^gautam2025]

## Selected References

[^gautam2025]: Gautam, A., Date, P., Kulkarni, S., Patton, R., & Potok, T. "NeuroCoreX: An Open-Source FPGA-Based Spiking Neural Network Emulator with On-Chip Learning." *Neuro Inspired Computational Elements (NICE)* (2026) / arXiv (2025). [arXiv:2506.14138](https://arxiv.org/abs/2506.14138) · DOE CODE [doi:10.11578/dc.20250326.2](https://doi.org/10.11578/dc.20250326.2)
