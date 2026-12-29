---
description: >
  Explore OpenSpike, an open-source 130 nm SkyWater CMOS spiking neural network
  accelerator taped out at UC Santa Cruz using OpenRAM and open-source EDA tools.
image: chip.jpg
org_slug: uc-santa-cruz
organization:
  org_logo: null
  product_page_link: https://github.com/sfmth/OpenSpike
product:
  applications: >-
    Edge vision classification, Reprogrammable SNN inference, Open-source ASIC
    research
  chip_type: Digital
  neurons: Reprogrammable (Schmitt-trigger LIF)
  synapses: '>1 million OpenRAM weights'
  on_chip_learning: false
  power: 56.8 GOPS/W (1.8 V, 40 MHz)
  release_year: 2023
  release_date: '2023-05-21T00:00:00Z'
  software: snnTorch, PicoRV32 C control, OpenLane / OpenRAM
  status:
    announced: true
    released: true
    retired: false
  availability: open-rtl
  availability_note: Open-source Verilog, OpenLane flow, and OpenRAM configuration on GitHub (GPL-3.0 code / CC-BY-4.0 docs); taped out in 130 nm SkyWater CMOS
  openness: open-hardware
  open_hardware: true
  license: GPL-3.0
  realization: fabricated-asic
  repo_url: https://github.com/sfmth/OpenSpike
product_name: OpenSpike
software_tags:
  - snntorch
summary: >-
  OpenSpike is a reprogrammable spiking neural network accelerator from UC Santa
  Cruz taped out in the 130 nm SkyWater CMOS process using fully open-source EDA
  tools and OpenRAM memory macros, integrating over 1 million synaptic weights with
  Schmitt-trigger adaptive thresholds.
title: OpenSpike by UC Santa Cruz
---

## Overview

**OpenSpike** is a digital spiking neural network (SNN) accelerator designed at UC Santa Cruz and taped out in the open-source **SkyWater 130 nm CMOS** process (`33.3 mm²` die area) using an entirely open-source EDA flow (OpenLane) alongside [OpenRAM](https://openram.org/) memory macros and a PicoRV32 RISC-V control core.[^modaresi2023]

## Architecture & Measured Metrics

- **Open-Silicon & OpenRAM Design:** Integrates over **1 million synaptic weights** in synthesized OpenRAM macros without proprietary foundry IP, orchestrated by a programmable PicoRV32 control processor.
- **Adaptive Hysteresis Neurons:** Spiking neuron circuits incorporate Schmitt-trigger hysteresis to implement adaptive firing thresholds that mitigate state instability during multi-timestep inference.
- **Clocking & Performance:** Operates at **40 MHz** under a **1.8 V** supply, achieving **48,262 images/s** (`20.72 µs` wall-clock latency) and **56.8 GOPS/W** energy efficiency on vision benchmarks while remaining reprogrammable across network configurations.

## Availability & Ecosystem

All RTL sources, OpenRAM configurations, and OpenLane physical-design scripts are published on GitHub under **GPL-3.0** (`sfmth/OpenSpike`), with hardware documentation and figures under **CC-BY-4.0**. Models can be trained using **snnTorch** from the same UC Santa Cruz research group prior to deployment.

## Selected References

[^modaresi2023]: Modaresi, F., Guthaus, M. R., & Eshraghian, J. K. "OpenSpike: An OpenRAM SNN Accelerator." *2023 IEEE International Symposium on Circuits and Systems (ISCAS)* (2023). [doi:10.1109/iscas46773.2023.10182182](https://doi.org/10.1109/iscas46773.2023.10182182) · [arXiv:2302.01015](https://doi.org/10.48550/arXiv.2302.01015)
