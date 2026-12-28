---
title: "Programming Scalable Neuromorphic Algorithms with Fugu"
author:
  - "brad-aimone"
date: 2023-12-19
video: UDM9Mbd0Vaw
description: "Discover how the Fugu framework provides a hardware-agnostic intermediate representation for programming scalable, non-deep-learning neuromorphic algorithms."
image: fugu-neuromorphic-algorithyms.png
speaker_code: https://github.com/sandialabs/Fugu
speaker_slides: Fugu_Aimone.pdf
experience_tags:
  - researcher
  - advanced
expertise_tags:
  - snn
  - software
  - algorithms-learning
  - neuroscience
production_credits:
  - name: "gregor-lenz"
    role: "Host"
  - name: "justin-riddiough"
    role: "Media Operations"
stack_layers:
  - "layer-02"
  - "layer-03"
software_tags:
  - "fugu"
hardware_tags:
  - "loihi-intel"
  - "spinnaker-2-university-of-dresden"
---

Fugu is a high-level, open-source framework developed by Sandia National Laboratories, specifically designed for developing spiking circuits in terms of computation graphs. With a base leaky-integrate-and-fire (LIF) neuron model at its core, neural circuits are built as "bricks." These foundational computations are then combined and composed as "scaffolds" to construct larger computations. This allows researchers to describe spiking circuits in terms of neural features common to most neuromorphic architectures, rather than platform-specific hardware designs.

## Key Takeaways
- **Hardware-agnostic representation:** Fugu acts as a crucial intermediate layer between high-level algorithm design and changing physical hardware, allowing the same spiking graph to compile down to Loihi, SpiNNaker, or other custom backends.
- **Compositional circuit building:** Fugu introduces "bricks" (pre-defined neural circuits for tasks like addition or multiplication) and "scaffolds" (directed acyclic graphs dictating how bricks interact).
- **Beyond deep learning:** While it can support artificial neural networks, the framework is optimized for "Artisan algorithms" and biologically-inspired computing, including graph optimization, streaming arithmetic, and Markov chain Monte Carlo processes.
- **Integration with evolutionary search:** Fugu can be paired with evolutionary algorithms like NEAT to automatically discover highly efficient, specialized neural topologies for specific tasks.

## Workshop Format & Takeaways
The session outlined the conceptual gap between neuroscience, algorithm design, and device physics, positioning Fugu as the necessary bridge. The presentation detailed the underlying Python and NetworkX architecture that powers Fugu's graph generation, walking through a concrete example of streaming binary arithmetic (building an adder and a multiplier entirely out of spiking neurons). Finally, the workshop showcased advanced use-cases, illustrating how coupling Fugu with evolutionary algorithms on high-performance computing (HPC) clusters can automate the discovery of novel spiking topologies.

### Slide Deck Overview

The Fugu workshop slides outline Sandia National Laboratories' graph-based approach to programming non-deep-learning spiking algorithms:
- **Bricks & Scaffolds:** Composing reusable leaky integrate-and-fire (`LIF`) circuit primitives (`Brick` nodes) into directed acyclic computation graphs (`Scaffold`) backed by Python and NetworkX.
- **Artisan Neuromorphic Algorithms:** Implementing streaming binary arithmetic (spiking adders and multipliers), graph shortest-path search, and Markov chain Monte Carlo (MCMC) sampling natively with spikes.
- **Backend Portability & Neuroevolution:** Compiling the same Fugu intermediate graph to software simulators, Intel Loihi, and SpiNNaker backends, and coupling circuits with NEAT evolutionary search on HPC clusters.

## What This Means for Neuromorphic Computing
As the neuromorphic hardware landscape fragments—with diverse chips offering differing constraints on fan-in, time scales, and precision—algorithm designers face a steep barrier to entry. Fugu abstracts away hardware-specific register routing and timing constraints. By standardizing the description of spiking algorithms into a generic, mathematically sound representation, the framework ensures that algorithmic breakthroughs are not lost when hardware generations inevitably turn over.

Furthermore, Fugu challenges the field to look beyond porting traditional Deep Learning models (like CNNs) to spiking substrates. By providing the tools to build scalable, dynamically complex, and temporally rich architectures, it accelerates the exploration of genuinely brain-inspired computing paradigms.

## Resources
- **Speaker Code:** [https://github.com/sandialabs/Fugu](https://github.com/sandialabs/Fugu)
- **Speaker Slides:** [Fugu_Aimone.pdf](Fugu_Aimone.pdf)
