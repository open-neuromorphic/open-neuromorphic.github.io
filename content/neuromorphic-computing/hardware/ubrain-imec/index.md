---
active_product: false
title: μBrain by imec
product_name: μBrain
description: >-
  Explore imec's μBrain, a retired 40 nm clockless, event-driven digital
  spiking neural network IC achieving sub-100 μW always-on edge inference with
  co-localized memory and compute.
type: neuromorphic-hardware
organization:
  group_name: null
  org_logo: imec.png
  org_name: imec
  org_website: 'https://www.imec-int.com/en/the-netherlands'
  product_page_link: >-
    https://www.imec-int.com/en/articles/imecs-snn-chip-combines-low-latency-energy-consumption-high-inference-accuracy
  social_media_links:
    linkedin: 'https://www.linkedin.com/company/imec-the-netherlands'
    twitter: 'https://twitter.com/imec_int'
    wikipedia: 'https://en.wikipedia.org/wiki/IMEC'
product:
  announced_date: '2021-05-19'
  applications: >-
    Always-on edge IoT, Radar gesture recognition, Ultra-low-power sensory
    classification
  chip_type: Digital (Asynchronous / Clockless)
  interfaces: Event-driven digital I/O
  neurons: 336
  synapses: '37,366 (4-bit weights, 18.2 kB)'
  weight_bits: 4-bit
  activation_bits: 1-bit spikes
  on_chip_learning: false
  power: '<100 μW (~70 μW / 340 nJ per inference on radar gesture classification)'
  release_year: 2021
  release_date: '2021-05-19'
  software: Proprietary internal imec toolchain
  status:
    announced: true
    released: true
    retired: true
summary: >-
  μBrain is a retired 40 nm digital, clockless spiking neural network IC
  developed at imec for always-on sub-100 μW edge sensing. By pairing
  asynchronous local oscillators with co-localized memory and compute, it
  demonstrates 340 nJ radar gesture classification—though the RTL and silicon
  remain proprietary imec IP rather than open hardware.
draft: false
---

## Overview

Always-on IoT sensors spend most of their lives waiting for rare, meaningful events, yet conventional clocked digital processors continuously burn dynamic power distributing a global clock and shuttling weights between SRAM and arithmetic units. **μBrain**, developed by researchers at **imec** (Jan Stuijt, Manolis Sifalakis, Amirreza Yousefzadeh, and Federico Corradi), tackled both bottlenecks in standard **40 nm digital CMOS** by building a fully synthesizable, **clock-free** spiking neural network integrated circuit ([Stuijt et al., 2021](https://doi.org/10.3389/fnins.2021.664208)).

Rather than pursuing massive neuron counts, μBrain demonstrated how tightly integrating a compact network (336 neurons and 37,366 4-bit synapses) directly with local memory and asynchronous handshaking can bring continuous inference into the sub-100 μW power regime—serving as an influential digital stepping stone prior to imec's later programmable RISC-V neuromorphic processor, [SENeCA](/neuromorphic-computing/hardware/seneca-imec/).

## Architecture

μBrain is implemented in standard **40 nm CMOS** with a total die area of **2.82 mm²** including I/O pads (**1.42 mm²** core area excluding pads) and relies on three defining architectural choices ([Stuijt et al., 2021](https://doi.org/10.3389/fnins.2021.664208)):

- **Clockless, Event-Driven Operation:** Eliminates the global clock tree entirely. Local on-demand oscillators and custom delay cells activate computation only when incoming spike events arrive.
- **Leakage-Only Idle State:** When no input events are present, dynamic switching drops to zero while synaptic weights, network state, and membrane potentials remain retained in local digital storage.
- **Co-Localized Memory and Compute:** Weight storage (18.2 kB across 37,366 4-bit synapses) is distributed directly alongside the 336 integrate-and-fire neuron units, removing the Von Neumann memory bottleneck without requiring analog subthreshold circuits.
- **Measured Edge Benchmarks:** On real-time radar-based gesture recognition, μBrain achieved **~70 μW** average power and **340 nJ per classification**, alongside evaluation on standard MNIST digit classification benchmarks ([Stuijt et al., 2021](https://doi.org/10.3389/fnins.2021.664208)).

## Openness and Availability

> **Closed / Proprietary IP & Retired:** Although μBrain's architectural principles are thoroughly described in an open-access *Frontiers in Neuroscience* paper, the design itself is **not open hardware** and is now **retired / end-of-life**.

- **Openness:** **Proprietary imec IP.** As confirmed by co-author Federico Corradi during Open Neuromorphic's directory review, no Verilog/VHDL RTL or delay-cell standard libraries are publicly released, and reproducing the architecture on an FPGA is non-trivial due to its asynchronous delay-cell implementation.
- **Commercial & Academic Access:** There is **no public evaluation kit, SDK download, or off-the-shelf purchase path**; any IP licensing or hardware access requires direct institutional engagement and NDA/contract terms with imec.
- **Open Alternatives:** Researchers and engineers seeking inspectable, reproducible digital SNN RTL that can be simulated or synthesized on FPGAs today may prefer open-RTL architectures such as [ODIN](/neuromorphic-computing/hardware/odin-frenkel/) or [ReckOn](/neuromorphic-computing/hardware/reckon-frenkel/).

## Related publications

| Date | Title | Authors | Venue/Source |
|------|-------|---------|--------------|
| May 2021 | [μBrain: An Event-Driven and Fully Synthesizable Architecture for Spiking Neural Networks](https://doi.org/10.3389/fnins.2021.664208) | Jan Stuijt, Manolis Sifalakis, Amirreza Yousefzadeh, Federico Corradi | Frontiers in Neuroscience (Vol. 15, 664208) |
