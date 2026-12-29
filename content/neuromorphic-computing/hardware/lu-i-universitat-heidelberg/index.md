---
title: Lu.i - Heidelberg University
product_name: Lu.i
description: >-
  Explore Lu.i, a low-cost, CERN-OHL-S-2.0 open-hardware analog Leaky
  Integrate-and-Fire neuron PCB developed at Heidelberg University for hands-on
  neuromorphic education and outreach.
image: lu-i.jpg
org_slug: "heidelberg-university"
organization:
  group_name: Electronic Visions / Giant Axon
  org_logo: heidelberg.jpg
  product_page_link: 'https://github.com/giant-axon/lu.i-neuron-pcb'
product:
  announced_date: '2023-04-01'
  applications: >-
    Neuromorphic education, Classroom demonstrations, Hands-on analog SNN
    prototyping, Science outreach
  availability: open-rtl
  availability_note: Open KiCad PCB and SPICE files on GitHub (CERN-OHL-S-2.0); ~€3/board to fabricate
  chip_type: Analog (Discrete PCB)
  interfaces: >-
    3 tunable synaptic inputs, 3 spike output terminals, jumper-wire
    interconnect, 5V-tolerant Arduino-compatible I/O
  license: CERN-OHL-S-2.0
  neurons: '1 per PCB (composable into multi-neuron networks)'
  open_hardware: true
  openness: open-hardware
  realization: discrete-pcb
  repo_url: 'https://github.com/giant-axon/lu.i-neuron-pcb'
  synapses: '3 per neuron (tunable excitatory or inhibitory)'
  weight_bits: Continuous analog (potentiometer-tunable)
  activation_bits: Continuous analog membrane potential + discrete voltage spikes
  on_chip_learning: false
  power: CR2032 3V coin cell battery
  release_year: 2023
  release_date: '2023-04-01'
  software: KiCad PCB files, SPICE circuit models, Arduino-compatible I/O
  status:
    announced: true
    released: true
    retired: false
summary: >-
  Lu.i is a fully open-hardware (~€3/board) analog Leaky Integrate-and-Fire
  neuron PCB developed by Heidelberg University researchers to make spiking
  neural dynamics physically graspable. Powered by a coin cell with a VU-meter
  LED display of membrane potential, multiple boards wire together with jumpers
  to form real analog spiking networks.
draft: false
development_note: "AI-supported draft prepared with Gemini Neon (research synthesis, citation verification, and editorial drafting)."
---

## Overview

Most neuromorphic silicon operates either behind closed lab doors or at accelerated microseconds that are invisible to human perception. **Lu.i**, created by researchers from the Electronic Visions group at Heidelberg University (part of the BrainScaleS / EBRAINS ecosystem) under the [Giant Axon](https://github.com/giant-axon/lu.i-neuron-pcb) open-hardware initiative, takes the opposite approach: it turns a single biological neuron into a tactile, coin-cell-powered printed circuit board costing roughly €3 to fabricate.[^stradmann2025]

Rather than simulating spikes in software on a microcontroller, Lu.i implements a **fully analog Leaky Integrate-and-Fire (LIF) circuit** running at slowed-down, human-visible timescales. Students and researchers can watch the neuron's membrane potential rise and decay along a VU-meter-style chain of LEDs, twist physical knobs to adjust time constants and synaptic weights, and wire multiple Lu.i boards together with standard jumper cables to build working analog spiking neural networks, including classic demonstrations such as a hierarchical XOR network.[^stradmann2025]

## Architecture and Circuit Features

Lu.i faithfully realizes continuous-time LIF dynamics directly in discrete analog electronics (`τ_mem · dV_mem/dt = −(V_mem − V_leak) + I_syn / g_leak`) while remaining accessible to classrooms and hobbyists:

- **Configurable Membrane Dynamics:** Dedicated controls allow tuning the leak potential (`V_leak`) and membrane time constant (`τ_mem`) directly on the board.
- **Excitatory and Inhibitory Synapses:** Each board provides three synaptic input channels with individually tunable synaptic weights and sign (excitatory or inhibitory) plus a shared synaptic time constant.
- **Spike Generation and Networking:** When the membrane potential crosses threshold, the board emits a voltage pulse through three axonal output terminals and flashes a dedicated spike LED, allowing fan-out across multiple connected Lu.i boards.
- **Visual State Feedback:** An LED bar displays the real-time analog membrane potential without needing an oscilloscope.
- **Low-Cost Power and Interfacing:** Runs on a single CR2032 coin battery and features 5V-tolerant spike I/O for straightforward interfacing with Arduino or other microcontrollers.

## Design Files and Simulation

Because the entire design is maintained as open hardware on GitHub ([giant-axon/lu.i-neuron-pcb](https://github.com/giant-axon/lu.i-neuron-pcb)), the repository ships everything needed for both circuit simulation and board manufacturing:

- **KiCad Project Files:** Full schematic (`neuron.kicad_sch`), PCB layout (`neuron.kicad_pcb`), and fabrication-ready release packages (latest tag `03/2025`, published June 2025).
- **SPICE Models:** Circuit simulation models (`models/`) enabling students and circuit designers to study the analog neuron dynamics in SPICE before ordering hardware.
- **Curriculum Examples:** Documented multi-neuron wiring diagrams (including hierarchical XOR) and outreach materials in the repository documentation and accompanying 2025 manuscript.

## Openness and Availability

- **Openness:** **True Open Hardware**, licensed under the **CERN Open Hardware Licence Version 2 – Strongly Reciprocal (`CERN-OHL-S-2.0`)**.
- **Academic & DIY Access:** Freely reproducible by any university lab, classroom, or independent builder. Standard PCB fabrication and assembly services can manufacture boards directly from the released KiCad files at ~€3 per neuron in small batch quantities, with no NDA, licensing fees, or proprietary toolchain required.

## Selected References

[^stradmann2025]: Stradmann, Y., Göltz, J., Petrovici, M. A., Schemmel, J. & Billaudelle, S. "Lu.i – A low-cost electronic neuron for education and outreach." *Trends in Neuroscience and Education* 38, 100248 (2025). [doi:10.1016/j.tine.2025.100248](https://doi.org/10.1016/j.tine.2025.100248)
