---
description: >
  Explore Spikeling, an open-hardware MIT-licensed PCB and microcontroller
  implementation of an Izhikevich spiking neuron developed at the University of Sussex
  Baden Lab for neuromorphic education and outreach.
image: spikeling.png
org_slug: university-of-sussex
organization:
  org_logo: null
  product_page_link: https://github.com/BadenLab/Spikeling
product:
  applications: >-
    Neuroscience education, Classroom electrophysiology labs, Hands-on spiking
    network prototyping, Public outreach
  chip_type: Digital (Microcontroller PCB)
  neurons: 1 per PCB (Izhikevich model)
  synapses: 2 synaptic inputs + photodiode sensory input
  on_chip_learning: false
  power: 9 V battery or USB 5 V
  release_year: 2018
  release_date: '2018-10-26T00:00:00Z'
  software: Arduino firmware, Python analysis scripts, Serial Oscilloscope
  status:
    announced: true
    released: true
    retired: false
  availability: open-rtl
  availability_note: Open PCB layout, 1-click BOM, 3D enclosure files, and Arduino firmware on GitHub (MIT V1; GPL-3.0 V2/V3 continuation)
  openness: open-hardware
  open_hardware: true
  license: MIT
  realization: discrete-pcb
  repo_url: https://github.com/BadenLab/Spikeling
product_name: Spikeling
summary: >-
  Spikeling is an open-hardware (~£25) microcontroller PCB developed by the Baden Lab
  at the University of Sussex implementing an interactive Izhikevich spiking neuron
  with synaptic interconnects, a light-sensitive photodiode, LED/speaker spike readout,
  and live USB serial oscilloscope visualization.
title: Spikeling by University of Sussex
---

## Overview

**Spikeling** (`BadenLab/Spikeling`) is a low-cost (~£25) open-hardware electronic neuron designed at the University of Sussex to make real-time spiking neural dynamics and basic neurophysiology experiments accessible without specialized electrophysiology rigs.[^baden2018]

Running the computationally compact Izhikevich neuron model on an Arduino Nano microcontroller wired to physical BNC synaptic ports and analog controls, Spikeling pairs naturally with analog teaching boards like Heidelberg's [Lu.i](https://github.com/giant-axon/lu.i-neuron-pcb) for classroom instruction and small multi-neuron circuit demonstrations.

## Hardware & Educational Features

- **Izhikevich Neuron Dynamics:** Cycles across selectable cortical firing regimes (regular spiking, bursting, fast spiking, chattering, and related presets) via an onboard mode button and physical potentiometers for bias current, noise, and synaptic gains.
- **Sensory & Multi-Neuron Interfaces:** Includes an onboard photodiode for light-driven sensory stimulation, two BNC synaptic input ports for chaining multiple boards via excitatory/inhibitory couplings, analog/digital output ports, an LED spike indicator, and an onboard speaker for acoustic spike monitoring.
- **Live Electrophysiology Readout:** Streams membrane potential (`Vm`), synaptic currents, and spike trains over USB serial to desktop Serial Oscilloscope software and companion Python/MATLAB analysis scripts.

## Open-Hardware Files & Active Continuation

- **Original MIT Release (`BadenLab/Spikeling`):** Publishes schematics/PCB layout files, KitSpace `kitspace.yaml` and `1-click_BOM.tsv` manufacturing files, Open Know-How (`okh-spikeling.yml`) metadata, STL 3D enclosure files, and Arduino sketches under the **MIT License**.
- **Active Continuation (`OpenSourceNeuro/Spikeling`):** Subsequent ESP-based community hardware iterations (`OpenSourceNeuro/Spikeling`, V2/V3) remain actively maintained with updated GUIs under **GPL-3.0**.

## Selected References

[^baden2018]: Baden, T., James, B., Zimmermann, M. J. Y., Bartel, P., Grijseels, D., Euler, T., Lagnado, L., & Maravall, M. "Spikeling: A low-cost hardware implementation of a spiking neuron for neuroscience teaching and outreach." *PLOS Biology* 16, 10 (2018): e2006760. [doi:10.1371/journal.pbio.2006760](https://doi.org/10.1371/journal.pbio.2006760)
