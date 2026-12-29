---
description: >
  Explore tinyODIN, an SHL-2.1 open-source minimal crossbar spiking neural network
  processor HDL derived from ODIN with 256 12-bit LIF neurons and 64k 4-bit synapses.
image: arch.png
org_slug: charlotte-frenkel
organization:
  org_logo: null
  product_page_link: https://github.com/ChFrenkel/tinyODIN
product:
  applications: >-
    Ultra-compact edge inference, Digital FPGA prototyping, Stripped-down crossbar
    neuromorphic baseline
  chip_type: Digital
  neurons: 256 (12-bit LIF)
  synapses: 64k (4-bit)
  weight_bits: 4 bits
  activation_bits: 12 bits (LIF membrane)
  on_chip_learning: false
  power: null
  release_year: 2023
  release_date: '2023-03-30T00:00:00Z'
  software: null
  status:
    announced: true
    released: true
    retired: false
  availability: open-rtl
  availability_note: Public Verilog HDL on GitHub (SHL-2.1) and CC-BY-4.0 docs; minimal crossbar derivative of ODIN
  openness: open-hardware
  open_hardware: true
  license: SHL-2.1
  realization: fpga-rtl
  repo_url: https://github.com/ChFrenkel/tinyODIN
product_name: tinyODIN
summary: >-
  tinyODIN is a streamlined open-source digital SNN processor derived from ODIN,
  reducing the crossbar core to 256 12-bit LIF neurons and 64k 4-bit static synapses
  without on-chip plasticity or Izhikevich overhead for minimal silicon and FPGA area.
title: tinyODIN by Charlotte Frenkel
---

## Overview

**tinyODIN** (`ChFrenkel/tinyODIN`) is an open-source digital spiking neural network (SNN) processor HDL derived directly from the [ODIN](/neuromorphic-computing/hardware/odin-frenkel/) crossbar architecture, with copyright shared across UCLouvain, University of Zürich (UZH), KU Leuven, and TU Delft.[^frenkel2019]

While the original ODIN chip includes phenomenological 20-behavior Izhikevich neurons and on-chip spike-driven synaptic plasticity (SDSP), tinyODIN strips the design down to the minimum core logic needed for lightweight inference and FPGA/ASIC prototyping.

## Architecture & Differences From ODIN

- **Minimal Crossbar Core:** Embeds **256 time-multiplexed 12-bit Leaky Integrate-and-Fire (LIF) neurons** connected across a **64k (`256 × 256`) 4-bit synaptic crossbar** stored in on-chip SRAM.
- **Reduced Area Footprint:** Omits the Izhikevich neuron logic and SDSP on-chip learning engine found in ODIN to minimize logic area and complexity.
- **AER & SPI Interfaces:** Communicates spikes asynchronously via Address-Event Representation (AER) input/output buses and configures network state and weights through an SPI slave interface (`spi_slave.v`), backed by an included SystemVerilog testbench (`tbench.sv`).

## Availability & Licensing

tinyODIN's Verilog HDL sources are published on GitHub under the **Solderpad Hardware License v2.1 (SHL-2.1)**, and its documentation and architectural figures are licensed under **CC-BY-4.0**.

## Selected References

[^frenkel2019]: Frenkel, C., Lefebvre, M., Legat, J.-D., & Bol, D. "A 0.086-mm² 12.7-pJ/SOP 64k-Synapse 256-Neuron Online-Learning Digital Spiking Neuromorphic Processor in 28-nm CMOS." *IEEE Transactions on Biomedical Circuits and Systems* 13, 1 (2019): 145–158. [doi:10.1109/TBCAS.2018.2880425](https://doi.org/10.1109/TBCAS.2018.2880425) · [arXiv:1804.07858](https://doi.org/10.48550/arXiv.1804.07858)
