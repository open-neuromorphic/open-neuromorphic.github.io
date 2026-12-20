---
active_product: true
title: M+SDC Memristor - Knowm
product_name: M+SDC Memristor
description: >-
  Explore Knowm's M+SDC Self-Directed Channel discrete memristors in 16-DIP and
  crossbar packages, commercially available physical building blocks for analog
  neuromorphic hardware research.
type: neuromorphic-hardware
organization:
  group_name: null
  org_logo: null
  org_name: Knowm Inc.
  org_website: 'https://knowm.com/'
  product_page_link: 'https://knowm.com/products/m-sdc-memristor-8-discrete-16-dip'
  social_media_links:
    linkedin: 'https://www.linkedin.com/company/knowm-inc/'
    twitter: null
    wikipedia: null
product:
  announced_date: '2017-01-01'
  applications: >-
    Neuromorphic circuit prototyping, Memristive synapse research, Analog
    learning hardware, Academic labs
  chip_type: Analog (Memristive)
  interfaces: '16-DIP / 32-DIP discrete pins, 8x8 crossbar array, bare die'
  neurons: null
  synapses: '8 discrete (16-DIP), 16 discrete (32-DIP), or 64 (8x8 crossbar)'
  weight_bits: Continuous analog resistance states
  activation_bits: Analog current / voltage
  on_chip_learning: Plastic memristive conductance (non-volatile state modulation)
  power: Device-level nanosecond switching (circuit-dependent)
  release_year: 2017
  release_date: '2017-01-01'
  software: Custom test setups / Knowm Memristor Discovery ecosystem
  status:
    announced: true
    released: true
    retired: false
summary: >-
  Knowm's M+SDC (Self-Directed Channel) devices are among the only commercially
  purchasable discrete memristors available without an NDA. Packaged in standard
  breadboard-friendly 16-DIP, 32-DIP, and 8x8 crossbar formats, they let
  researchers and students build and characterize physical memristive circuits
  directly on the bench.
draft: false
development_note: "AI-supported draft prepared with Gemini Neon (research synthesis, citation verification, and editorial drafting)."
---

## Overview

While memristors are frequently discussed as the ideal physical substrate for co-localized synaptic weights in neuromorphic computing, most academic memristive devices never leave the cleanroom of the lab that fabricated them. **Knowm's M+SDC (Self-Directed Channel) memristor** fills that gap by offering commercially packaged, discrete chalcogenide memristors that universities, independent researchers, and hardware engineers can order online and test on standard laboratory equipment.

The underlying Self-Directed Channel device physics was pioneered by Dr. Kristy A. Campbell and commercialized through Knowm Inc.[^campbell2017] Rather than shipping a closed, full-stack neuromorphic processor, the M+SDC line provides fundamental analog two-terminal memory elements, either as discrete individually addressable devices in dual in-line packages (DIP) or as compact crossbar arrays, making them a practical entry point for hands-on memristive circuit design and characterization.

## Architecture and Device Physics

Unlike filamentary metal-oxide memristors that often suffer from stochastic electroforming variability, the M+SDC architecture uses a multi-layer metal-ion-conducting chalcogenide glass stack (Ge₂Se₃ / SnSe / Ag) engineered to create reproducible ion conduction channels.[^campbell2017][^campbell2019]

- **Selectable Dopants (`M+SDC`):** The `M` prefix denotes the specific metal or chalcogenide dopant incorporated into the active layer (commonly Tungsten (`W+SDC`), Carbon (`C+SDC`), Chromium (`Cr+SDC`), or Tin (`Sn+SDC`)), allowing researchers to tune switching thresholds, retention, and analog state behavior.[^campbell2019]
- **Switching and Thermal Tolerance:** Published characterization reports nanosecond-range switching capability and continuous operation at elevated temperatures above 150 °C,[^campbell2017] as well as electrical characterization comparing Cu- and Ag-ion-conducting SDC devices from 6 K to 300 K.[^drake2019]
- **Packaging Formats:**
  - **8 Discrete Memristors (16-DIP):** Individually accessible two-terminal devices mounted in a standard breadboard-compatible 16-pin DIP package with an optically clear glob-top encapsulation suitable for microscopic inspection.
  - **16 Discrete Memristors (32-DIP):** Higher-count discrete package for larger benchtop experiments.
  - **8×8 W+SDC Crossbar (16-DIP):** A 64-device crossbar array for matrix-vector multiplication and small-scale crossbar learning experiments.
  - **Bare Dies:** Available for custom wire-bonding and probe-station characterization.

## Software and Integration

Because M+SDC devices are passive two-terminal circuit elements rather than self-contained digital chips, they do not enforce a single proprietary compiler or closed runtime. Researchers typically drive and characterize them using standard benchtop source-measure units (SMUs), arbitrary waveform generators, custom microcontroller/FPGA boards, or Knowm's Memristor Discovery test hardware and open characterization models.

## Openness and Availability

- **Openness:** **Proprietary manufacturing / device fabrication** (commercial hardware component); device physics and electrical characterization are extensively documented in peer-reviewed open literature.
- **Commercial & Academic Access:** **Commercially purchasable without an NDA** directly through the [Knowm webstore](https://knowm.com/products/m-sdc-memristor-8-discrete-16-dip). Typical list pricing starts around $300 for the 8-discrete 16-DIP package, ~$400 for the 16-discrete 32-DIP package, and ~$900 for the 8×8 crossbar array (bare die packs range higher). Because devices are fabricated in research batches, individual dopant variants periodically go in and out of stock.

## Selected References

[^campbell2017]: Campbell, K. A. "Self-Directed Channel Memristor for High Temperature Operation." *Microelectronics Journal* 59, 10–14 (2017). [doi:10.1016/j.mejo.2016.11.006](https://doi.org/10.1016/j.mejo.2016.11.006) (open preprint: [arXiv:1608.05357](https://arxiv.org/abs/1608.05357))

[^campbell2019]: Campbell, K. A. "The Self-directed Channel Memristor: Operational Dependence on the Metal-Chalcogenide Layer." In *Handbook of Memristor Networks* (eds. Chua, L., Sirakoulis, G. C. & Adamatzky, A.), 815–842 (Springer, 2019). [doi:10.1007/978-3-319-76375-0_29](https://doi.org/10.1007/978-3-319-76375-0_29)

[^drake2019]: Drake, K., Lu, T., Majumdar, K. H. & Campbell, K. A. "Comparison of the Electrical Response of Cu and Ag Ion-Conducting SDC Memristors Over the Temperature Range 6 K to 300 K." *Micromachines* 10(10), 663 (2019). [doi:10.3390/mi10100663](https://doi.org/10.3390/mi10100663) (open access, CC BY 4.0)
