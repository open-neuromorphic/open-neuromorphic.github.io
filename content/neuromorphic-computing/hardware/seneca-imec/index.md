---
description: "imec SENeCA digital neuromorphic processor specs: 22nm FDSOI RISC-V + 8-NPE core (0.47 mm2, ~2.8 pJ/SOP), int4/int8/BF16 support, and multicast NoC."
org_slug: imec
image: seneca.png
organization:
  org_logo: imec.png
  product_page_link: https://imec-publications.be/entities/publication/0ad2a426-20f0-4fc4-b41b-35de4b55f9c9
product:
  announced_date: '2022-03-01T00:00:00Z'
  applications: Extreme edge applications
  chip_type: Digital
  activation_bits: null
  on_chip_learning: true
  power: ~2.8 pJ/SOP (22nm FD-SOI)
  release_year: 2022
  release_date: '2022-03-01T00:00:00Z'
  software: SENeCA SDK
  status:
    announced: true
    released: true
    retired: false
  availability: research-access
  availability_note: Simulation framework and SDK available for academic research upon request from imec
  openness: proprietary
  open_hardware: false
  license: Proprietary
  realization: fabricated-asic
product_name: SENeCA
summary: 'SENeCA is a RISC-V-based digital neuromorphic processor targeting extreme edge applications
  by accelerating Spiking Neural Networks inside or near sensors and small devices where ultra-low power
  and adaptivity are required. It inherits fundamental properties from the biological brain: spatio-temporal
  sparsity exploitation, parallel processing, infinite scalability, low-precision parameters, asynchronous
  non-deterministic execution, adaptation and fault-tolerance architecture, interconnect of neuron cluster
  cores with RISC-V-based instruction set.'
title: SENeCA by imec
---

## Overview
SENeCA (Scalable Energy-efficient Neuromorphic Computer Architecture) is a RISC-V-based digital neuromorphic processor IP developed by imec for extreme-edge and near-sensor applications where ultra-low power and on-device adaptivity are required ([Tang et al., 2023](https://doi.org/10.3389/fnins.2023.1187252)). It targets sparse, event-driven workloads with programmable neuron models, multi-precision arithmetic, and scalable multi-core routing.

## Architecture & Metrics
To balance energy efficiency with algorithmic flexibility, each SENeCA neuro-synaptic core pairs a general-purpose RISC-V controller with specialized dataflow acceleration:

- **Technology Node & Area:** Synthesized in GlobalFoundries 22 nm FD-SOI (`GF-22nm`), with an estimated single-core footprint of ~0.47 mm2.
- **Energy Efficiency:** Achieves roughly 2.8 pJ per synaptic operation (SOP) by offloading repetitive inner loops from the RISC-V controller to a dedicated loop buffer.
- **Compute & Precision:** Each core integrates 8 Neural Processing Elements (NPEs) acting as a SIMD-style vector pipeline for time-multiplexed neuron updates across `int4`, `int8`, and `BF16` data types, alongside on-chip learning/adaptivity support.
- **Memory & Clocking:** Standard core configurations pair 22 kb of register-based memory, 2 Mb of data memory, and 128 kb of instruction memory in a three-level hierarchy running up to 500 MHz.
- **Interconnect:** Cores connect over a custom event-based Network-on-Chip (NoC) supporting source-based routing, multicast, and event compression for multi-core arrays.

## Related Publications

| Date | Title | Authors | Venue/Source |
|------|-------|---------|--------------|
| June 2023 | [SENECA: building a fully digital neuromorphic processor, design trade-offs and challenges](https://doi.org/10.3389/fnins.2023.1187252) | Guangzhi Tang, Kanishkan Vadivel, Yingfu Xu, Refik Bilgic, Kevin Shidqi, Paul Detterer, Stefano Traferro, Mario Konijnenburg, Manolis Sifalakis, Gert-Jan van Schaik, Amirreza Yousefzadeh | Frontiers in Neuroscience |
