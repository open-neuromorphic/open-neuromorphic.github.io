---
active_product: true
title: CogniGr1 - University of Groningen
product_name: CogniGr1
description: >-
  Explore CogniGr1, a 180 nm subthreshold analog/mixed-signal neuromorphic ASIC
  from the University of Groningen's BICS Lab / CogniGron implementing scalable
  event-driven spatiotemporal feature extraction circuits.
type: neuromorphic-hardware
organization:
  group_name: Bio-Inspired Circuits and Systems Lab / CogniGron
  org_logo: university-of-groningen.png
  org_name: University of Groningen
  org_website: 'https://www.rug.nl/research/zernike/bio-inspired-circuits-and-systems/'
  product_page_link: 'https://www.rug.nl/research/zernike/news/newsitems/202402-chicca-tinybrain?lang=en'
  social_media_links:
    linkedin: null
    twitter: null
    wikipedia: 'https://en.wikipedia.org/wiki/University_of_Groningen'
product:
  announced_date: '2024-02-01'
  applications: >-
    Event-based optical flow, Spatiotemporal feature extraction, Subthreshold
    analog neuromorphic research
  chip_type: Mixed-signal (Subthreshold Analog)
  interfaces: Asynchronous Address Event Representation (AER)
  neurons: Analog silicon neurons with TDE / SoDPI / hWTA sub-circuits
  synapses: Up to 520 programmable synaptic branches across sub-circuits
  weight_bits: Analog subthreshold bias currents
  activation_bits: 1-bit asynchronous spikes, continuous analog state
  on_chip_learning: false
  power: Subthreshold picoampere-regime operation (sub-nJ/event scale)
  release_year: 2024
  release_date: '2024-02-01'
  software: Custom academic testbench and AER host tools
  status:
    announced: true
    released: true
    retired: false
summary: >-
  CogniGr1 is a fabricated X-FAB 180 nm subthreshold analog/mixed-signal ASIC
  developed by Prof. Elisabetta Chicca's Bio-Inspired Circuits and Systems
  (BICS) Lab and CogniGron at the University of Groningen. It implements compact
  Time Difference Encoder (TDE) and spatiotemporal feature extraction circuits
  demonstrated on event-based optical flow.
draft: false
development_note: "AI-supported draft prepared with Gemini Neon (research synthesis, citation verification, and editorial drafting)."
---

## Overview

Processing asynchronous spike streams from event-based sensors directly in analog silicon requires compact circuits that can measure precise timing relationships between events without burning milliwatts on digital clocks or frame buffers. **CogniGr1** is an Application-Specific Integrated Circuit (ASIC) prototype fabricated in **X-FAB 180 nm CMOS** by Prof. Elisabetta Chicca's **Bio-Inspired Circuits and Systems (BICS) Lab** and the **Groningen Cognitive Systems and Materials Center (CogniGron)** at the **University of Groningen**, in collaboration with researchers at TU Ilmenau and the Istituto Italiano di Tecnologia (IIT Genova).[^greatorex2025]

Part of the same Groningen mixed-signal neuromorphic lineage that later produced [TEXEL](/neuromorphic-computing/hardware/texel/), CogniGr1 focuses on bio-inspired **spatiotemporal feature extraction**, operating transistors in the subthreshold (weak-inversion) regime with picoampere currents so that temporal dynamics emerge directly from CMOS device physics at biological timescales.

## Architecture and Circuit Blocks

Rather than functioning as a general-purpose programmable digital SNN accelerator, CogniGr1 integrates specialized subthreshold analog building blocks designed for compact, scalable event-driven sensing:[^greatorex2025]

- **Improved Time Difference Encoder (TDE):** Translates the time interval between two incoming events (such as adjacent pixels firing on a motion edge) into a burst of output spikes whose firing rate inversely encodes the inter-event time difference. The full silicon TDE circuit occupies **19 μm × 56 μm** (~1,064 μm²) including guard rings.
- **Second-Order DPI (SoDPI) & Competitive Neurons:** Combines second-order Differential Pair Integrator (SoDPI) synaptic circuits with hard Winner-Take-All (hWTA) competitive neuron structures and parallel configurations scaling up to 520 programmable synaptic branches (with individual integration blocks spanning ~740 μm² unoptimized, reducible to ~275 μm²).
- **Subthreshold Efficiency:** Operating in weak inversion with picoampere bias currents keeps individual event-processing operations in the picojoule to sub-nanojoule regime, communicating off-chip via asynchronous Address Event Representation (AER).

## Demonstrations

In silicon characterization and Monte Carlo mismatch analysis, CogniGr1's TDE circuits were validated on an **event-based optical flow estimation task**, demonstrating that compact analog timing circuits can extract motion velocity directly from sparse event streams without frame reconstruction.[^greatorex2025]

## Openness and Availability

- **Openness:** **Closed academic research prototype.** While the circuit schematics, layout footprints, and silicon measurement data are openly published in the CC-BY 4.0 arXiv preprint, full GDSII layouts, PDK-bound design files, and firmware are not publicly released as open hardware.
- **Commercial & Academic Access:** CogniGr1 is **not commercially available** for purchase. Access to fabricated test chips or collaboration on measurements is only available through direct academic research collaboration with the [BICS Lab / CogniGron](https://www.rug.nl/research/zernike/bio-inspired-circuits-and-systems/) at the University of Groningen.

## Selected References

[^greatorex2025]: Greatorex, H., Mastella, M., Richter, O., Cotteret, M., Soares Girão, W., Janotte, E. & Chicca, E. "A scalable event-driven spatiotemporal feature extraction circuit." *arXiv preprint* (2025). [doi:10.48550/arXiv.2501.10155](https://doi.org/10.48550/arXiv.2501.10155) (open access, CC BY 4.0: [arXiv:2501.10155](https://arxiv.org/abs/2501.10155))
