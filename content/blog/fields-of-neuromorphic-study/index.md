---
title: "The Fields of Study That Constitute Neuromorphics"
date: 2026-12-09
description: "Neuromorphics isn't one field but an umbrella over independent disciplines, from spintronics to predictive coding. Here's a map of what actually constitutes it."
tags: ["taxonomy", "neuroscience", "hardware", "materials-science", "algorithms"]
image: "fields-of-neuromorphics.png"
# image_attribution:
#   text: "Photo by"
#   author: "Artist Name"
#   url: "https://link.to.source"
draft: false
author:
  - "justin riddiough"
showTableOfContents: true
---
# The Fields of Study That Constitute Neuromorphics

Ask ten people in the neuromorphic community what field they work in, and you may get ten different answers: computational neuroscience, analog VLSI design, condensed matter physics, dynamical systems theory, robotics. All ten are correct. That isn’t a sign that the term “neuromorphic” is vague or poorly defined.

> “Neuromorphic” was never really the name of a single field to begin with. It’s an umbrella term over a wide set of disciplines, each of which independently arrived at questions about brain-inspired or brain-adjacent computation from its own direction, with its own tools, math, and conferences.

A condensed-matter physicist studying magnetic skyrmions, a cognitive scientist building predictive-processing models, and a circuit designer building event-based vision sensors may all describe their work as “neuromorphic,” even though their day-to-day research barely overlaps. Understanding why means separating two layers. The **Primary Fields** are the broad parent disciplines that neuromorphic research draws its foundational methods from. The **Secondary Fields** are the more specialized frameworks, substrates, and theoretical niches where those parent disciplines actually converge into recognizable neuromorphic sub-communities.

## Part 1: Primary Fields (The Foundational Pillars)

These are the parent disciplines that predate and exist independently of neuromorphic computing, but which supply its core concepts, hardware, and open questions.

1. **Neuroscience & Biology** *(Neurobiology, Computational Neuroscience, Systems & Sensory Neuroscience)*. Supplies the biological blueprints: spiking dynamics, synaptic plasticity, cortical hierarchy, and the structure of sensory organs.
2. **Electrical & Computer Engineering** *(Analog/Mixed-Signal VLSI, Asynchronous Digital Architecture, In-Memory Computing)*. Supplies circuit topologies, non-von Neumann architectures, and hardware packaging.
3. **Computer Science & AI** *(Machine Learning, Compilers/EDA, NeuroAI)*. Supplies algorithms, software toolchains, hardware-software co-design, and learning theory.
4. **Physics & Materials Science** *(Condensed Matter, Device Physics, Nanotechnology, Optics)*. Supplies the physical phenomena (resistance switching, magnetism, light interference) used to emulate neural dynamics natively in matter.
5. **Mathematics & Control Theory** *(Dynamical Systems, Information Theory, Bayesian Probability, Signal Processing)*. Supplies the formal language for continuous-time systems, noise, and closed-loop feedback.
6. **Cognitive Science & Psychology** *(Computational Cognition, Perception, Embodied Cognition)*. Supplies higher-level theories of how intelligence, attention, memory, and action emerge in biological agents.
7. **Sensing & Signal Processing** *(Sensor Physics, Transduction, Information-Theoretic Encoding)*. Supplies the theory of what a sensor should encode and why, and the physics of how a physical signal becomes an electrical one.

> **Why sensing gets its own pillar.** This field has its own departments, institutes, and literatures, entirely independent of neuromorphics. The study of how to efficiently encode and process a signal from a physical transducer is decades older than the neuromorphic label and belongs to electrical engineering and applied physics broadly. It becomes “neuromorphic” specifically when its encoding schemes are structured to resemble biological sensory coding (events, spikes, sparsity). That convergence is worth calling its own because it recurs across event cameras, silicon cochleas, and tactile sensing alike.
>
> **A note on these seven.** They are not cleanly separable. Neuroscience and Cognitive Science overlap heavily, because the line between “how the brain implements X” and “what computation X performs” is a matter of level of description, not a hard boundary. Sensing & Signal Processing similarly overlaps with Electrical Engineering (transduction circuitry), Physics (device-level sensing phenomena), and Cognitive Science (perceptual theory) without reducing to any one of them. That overlap isn’t a flaw in the taxonomy. It reflects how research fields actually interbreed, and it’s worth naming rather than forcing into artificial separation.

## Part 2: Secondary Fields (The Specialized Convergences)

These are the specific sub-fields and theoretical or material niches where the primary pillars actually combine into something recognizable as a neuromorphic sub-community. Grouping them this way reveals where the field’s distinct, often disconnected communities actually live.

### A. Theoretical & Algorithmic Convergences

*How computation and learning should work mathematically, often independent of any specific hardware.*

- **Predictive Coding / Predictive Processing:** Frameworks where hierarchical networks minimize local prediction errors rather than relying on global backpropagation, mapping neatly onto local, decentralized neuromorphic architectures.

> The **Free Energy Principle and Active Inference** extend this into action and decision-making, treating perception, learning, and motor control as a unified inference loop. But this is one specific, actively debated formalization of the broader predictive-processing idea, not a settled consensus theory of cortex. Researchers who work on predictive coding do not uniformly subscribe to the Free Energy Principle’s stronger claims, and treating the two as synonymous understates real disagreement within computational neuroscience.

- **Spiking Neural Networks (SNNs) & Temporal Coding:** Algorithms built explicitly around discrete event timing, sparse communication, and continual or lifelong learning. SNNs are distinguished from the next entry by originating directly out of modeling spiking biology, rather than being adapted to neuromorphic hardware after the fact.
- **Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC):** A computing framework built on high-dimensional distributed representations, originating at the intersection of symbolic AI and connectionism rather than from biological spiking models directly.

> VSA/HDC is well suited to neuromorphic hardware, but it’s equally at home on in-memory computing architectures or FPGAs. It’s a mathematical framework that targets neuromorphic hardware as one of several good substrates, not a field that originates in neuromorphic engineering or spiking biology. That is worth distinguishing clearly from SNNs, despite a surface similarity: both work with distributed, high-dimensional representations. The difference shows up in density. Mainstream HDC uses dense hypervectors, while sparsity is a hallmark of spiking systems. Sparse VSA variants exist and fit spiking hardware well, but they are the exception rather than the default.

- **Neural Cellular Automata (NCA) & Morphogenetic Computing:** Grid-based, strictly local neighbor-to-neighbor update rules inspired by cellular self-organization and developmental biology.
- **Stochastic & Noise-Driven Computing:** Treats thermal, electrical, or quantum noise not as an error to suppress but as a computational resource for probabilistic sampling and escaping local minima.

### B. Silicon-Native & Event-Based Convergences

*Implementing neurons, synapses, and sensors directly in conventional CMOS silicon.*

- **Analog & Mixed-Signal Neuromorphic VLSI:** Circuits, often run in the subthreshold regime, whose transistor physics directly mimics neuron and synapse dynamics in continuous time. This is the lineage Carver Mead started in the 1980s, and the one the term “neuromorphic” was originally coined for.
- **Digital & Asynchronous Spiking Processors:** Chips such as Intel’s Loihi, IBM’s TrueNorth, and SpiNNaker, which emulate spiking neurons numerically in digital logic and typically route spikes as event-driven packets, often asynchronously. They carry on the event-driven, non-von Neumann spirit of Mead’s program more than its analog physics.
- **Event-Based Sensing & Neurorobotics:** Dynamic vision sensors, silicon cochleas, and tactile sensors that report sparse events instead of dense frames or fixed-rate samples, often wired to spiking processors in robots that sense and act in a closed loop.

### C. Alternative Physical Substrate Convergences

*Replacing or augmenting silicon CMOS by exploiting native device physics to build synapses and neurons.*

- **Neuromorphic Photonics (Optical Neural Networks):** Uses lasers, waveguides, and silicon photonics to move and process signals with light, targeting extreme bandwidth and ultra-low transmission loss.
- **Neuromorphic Spintronics & Nanomagnetism:** Harnesses electron spin, magnetic tunnel junctions, and nonlinear hysteresis for ultra-dense, non-volatile, stochastic computing-in-memory.
- **Neuromemristive & Emerging NVM Devices:** Uses memristors, phase-change memory, and ferroelectric FETs to store synaptic weights physically as conductance states. Volatile threshold-switching materials such as Mott insulators more often play the role of the neuron, generating spikes and oscillations from their own dynamics.
- **In-Materio / Nanowire Network Computing:** Uses self-assembled physical meshes, such as silver nanowire networks and atomic switches, as physical reservoirs where structure and computation are inseparable.
- **Organic & Ionic Neuromorphics:** Uses soft conductive polymers and electrochemical ion migration to build flexible, low-voltage artificial synapses. Devices such as organic electrochemical transistors couple ionic and electronic transport, which echoes how biological synapses work.
- **Quantum & Superconducting Neuromorphics:** Two related but distinct efforts. Quantum approaches explore 2D quantum materials, quantum fluctuations, and quantum reservoirs or memristors for hybrid quantum-classical neural dynamics. Superconducting approaches, built on Josephson junctions and single-flux-quantum circuits, use quantum effects at the device level but compute classically, offering ultrafast, ultra-low-energy switching at the cost of cryogenic cooling.
- **Reservoir Computing (Echo State Networks & Liquid State Machines):** Exploits the natural, fixed nonlinear dynamics of a physical medium to process temporal data without training the internal connections. Across spintronic, photonic, and nanomagnetic substrate research, it’s consistently the mechanism by which “a material with interesting dynamics” becomes “a computer.”

> Listed here rather than under theoretical frameworks because of how load-bearing it is for this entire category. Reservoir computing genuinely is also a general algorithmic framework (echo state networks predate most of this hardware work), which is why it’s worth flagging as cross-cutting rather than settled into one category.

### D. Bio-Interface & Wetware Convergences

*Bridging artificial neuromorphic engineering directly with living biological tissue.*

- **Biohybrid Spiking Circuits:** Direct electrical or chemical coupling between artificial (often organic) neurons and living biological neurons.
- **Neuromorphic Bioelectronics & BCIs:** Ultra-low-power, real-time spike sorting and decoding chips designed for brain-computer interfaces, epilepsy detection, and neuroprosthetics.
- **Organoid Intelligence / Biological Computing:** Interfacing living cortical organoids or cell cultures with microelectrode arrays to study or harness wetware computation.

> Including this one is itself a taxonomic judgment call worth stating plainly. Some researchers in this space would argue that computing with literal biological neurons isn’t “neuromorphic” in the usual sense at all. The term is generally reserved for systems *inspired by* or *emulating* neural principles in a non-biological substrate, not systems built from actual neurons. Both positions are defensible. We include it because the overlap in researchers, questions, and venues is real, not because the boundary is settled.

## Why Groups Under the Same Label Don’t Always Connect

Looking across this taxonomy, it becomes clear why “neuromorphic” fractures into largely independent communities rather than forming one continuous field:

- **The Bottom-Up Physics convergence** *(Materials Science + Device Physics + Condensed Matter)* cares about switching energy, endurance, and nonlinearity in memristors or spintronic junctions, and often benchmarks against standard image classification tasks without engaging deeply with spiking biology.
- **The Ultrafast Optical convergence** *(Photonics + Laser Physics + Machine Learning)* wants to break the von Neumann bottleneck in data centers using light. It borrows brain-inspired topologies like reservoir computing, but its hardware looks nothing like biological tissue.
- **The Top-Down Cognitive convergence** *(Predictive Coding + Active Inference + Computational Neuroscience)* cares about unifying perception, action, and local learning rules. Much of this work happens in software simulation on conventional GPUs, independent of any specific neuromorphic hardware.
- **The Silicon-Native convergence** *(Analog/Digital VLSI + Asynchronous Architecture)* descends from Carver Mead’s 1980s vision of building clockless, milliwatt-scale chips whose circuit behavior is itself an analog of neural computation, and it now includes digital spiking processors that keep that event-driven spirit. It’s the oldest and most historically visible island, which is part of why “neuromorphic” gets mistaken for a narrow hardware niche in the first place.

> When people call neuromorphics a “niche field,” they are usually looking at only one of these islands, most often the silicon-native one, and missing that the label actually spans an entire archipelago of independently converging sciences, each with its own community, tools, and open questions.
