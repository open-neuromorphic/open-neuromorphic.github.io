---
title: "The Fields of Study That Constitute Neuromorphics"
date: 2026-02-22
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

Ask ten people in the neuromorphic community what field they work in, and you may get ten different answers: computational neuroscience, analog VLSI design, condensed matter physics, dynamical systems theory, robotics. All ten are correct. This is not a sign that the term "neuromorphic" is vague or poorly defined — it's a sign that "neuromorphic" was never really the name of a single field to begin with. It's an umbrella term that sits above a wide set of disciplines, each of which independently arrived at questions about brain-inspired or brain-adjacent computation from its own direction, using its own tools, math, and conferences.

A condensed-matter physicist studying magnetic skyrmions, a cognitive scientist building predictive-processing models, and a circuit designer building event-based vision sensors may all describe their work as "neuromorphic." Their day-to-day research may barely overlap. Understanding why requires separating two layers: the **Primary Fields** — the broad parent disciplines neuromorphic research draws its foundational methods from — and the **Secondary Fields** — the more specialized frameworks, substrates, and theoretical niches where those parent disciplines actually converge into recognizable neuromorphic sub-communities.

## Part 1: Primary Fields (The Foundational Pillars)

These are the parent disciplines that predate and exist independently of neuromorphic computing, but which supply its core concepts, hardware, and open questions.

1. **Neuroscience & Biology** *(Neurobiology, Computational Neuroscience, Systems & Sensory Neuroscience)* — Supplies the biological blueprints: spiking dynamics, synaptic plasticity, cortical hierarchy, and the structure of sensory organs.

2. **Electrical & Computer Engineering** *(Analog/Mixed-Signal VLSI, Asynchronous Digital Architecture, In-Memory Computing)* — Supplies circuit topologies, non-von Neumann architectures, and hardware packaging.

3. **Computer Science & AI** *(Machine Learning, Compilers/EDA, NeuroAI)* — Supplies algorithms, software toolchains, hardware-software co-design, and learning theory.

4. **Physics & Materials Science** *(Condensed Matter, Device Physics, Nanotechnology, Optics)* — Supplies the physical phenomena — resistance switching, magnetism, light interference — used to emulate neural dynamics natively in matter.

5. **Mathematics & Control Theory** *(Dynamical Systems, Information Theory, Bayesian Probability, Signal Processing)* — Supplies the formal language for continuous-time systems, noise, and closed-loop feedback.

6. **Cognitive Science & Psychology** *(Computational Cognition, Perception, Embodied Cognition)* — Supplies higher-level theories of how intelligence, attention, memory, and action emerge in biological agents.

7. **Sensing & Signal Processing** *(Sensor Physics, Transduction, Information-Theoretic Encoding)* — Supplies the theory of what a sensor should encode and why, and the physics of how a physical signal becomes an electrical one. This field has its own departments, institutes, and literatures entirely independent of neuromorphics — the study of how to efficiently encode and process a signal from a physical transducer is decades older than the neuromorphic label and belongs to electrical engineering and applied physics broadly. It becomes "neuromorphic" specifically when its encoding schemes are structured to resemble biological sensory coding (events, spikes, sparsity) — a convergence worth calling its own because it recurs across event cameras, silicon cochleas, and tactile sensing alike.

A note on these seven: they are not cleanly separable. Neuroscience and Cognitive Science overlap heavily — the line between "how the brain implements X" and "what computation X performs" is a matter of level of description, not a hard boundary. Sensing & Signal Processing similarly overlaps with Electrical Engineering (transduction circuitry), Physics (device-level sensing phenomena), and Cognitive Science (perceptual theory) without reducing to any one of them. This overlap isn't a flaw in the taxonomy — it's a reflection of how research fields actually interbreed, and it's worth naming rather than forcing into artificial separation.

## Part 2: Secondary Fields (The Specialized Convergences)

These are the specific sub-fields and theoretical or material niches where the primary pillars actually combine into something recognizable as a neuromorphic sub-community. Grouping them this way reveals where the field's distinct, often disconnected communities actually live.

### A. Theoretical & Algorithmic Convergences
*How computation and learning should work mathematically, often independent of any specific hardware.*

- **Predictive Coding / Predictive Processing:** Frameworks where hierarchical networks minimize local prediction errors rather than relying on global backpropagation, mapping neatly onto local, decentralized neuromorphic architectures. The **Free Energy Principle and Active Inference** extend this into action and decision-making, treating perception, learning, and motor control as a unified inference loop — but this is one specific, actively debated formalization of the broader predictive-processing idea, not a settled consensus theory of cortex. Researchers who work on predictive coding do not uniformly subscribe to the Free Energy Principle's stronger claims, and treating the two as synonymous understates real disagreement within computational neuroscience.

- **Spiking Neural Networks (SNNs) & Temporal Coding:** Algorithms built explicitly around discrete event timing, sparse communication, and continual or lifelong learning. SNNs are distinguished from the next entry by originating directly out of modeling spiking biology, rather than being adapted to neuromorphic hardware after the fact.

- **Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC):** A computing framework built on high-dimensional distributed representations, originating at the intersection of symbolic AI and connectionism rather than from biological spiking models directly. VSA/HDC is well-suited to neuromorphic hardware implementation, but it's equally at home on in-memory computing architectures or FPGAs — it's a mathematical framework that targets neuromorphic hardware as one of several good substrates, not a field that originates from neuromorphic or biological inspiration. Worth distinguishing clearly from SNNs for exactly this reason, despite superficial similarity (both involve sparse, distributed, high-dimensional representations).

- **Neural Cellular Automata (NCA) & Morphogenetic Computing:** Grid-based, strictly local neighbor-to-neighbor update rules inspired by cellular self-organization and developmental biology.

- **Stochastic & Noise-Driven Computing:** Treats thermal, electrical, or quantum noise not as an error to suppress but as a computational resource for probabilistic sampling and escaping local minima.

### B. Alternative Physical Substrate Convergences
*Replacing or augmenting silicon CMOS by exploiting native device physics to build synapses and neurons.*

- **Neuromorphic Photonics (Optical Neural Networks):** Uses lasers, waveguides, and silicon photonics to move and process signals with light, targeting extreme bandwidth and ultra-low transmission loss.

- **Neuromorphic Spintronics & Nanomagnetism:** Harnesses electron spin, magnetic tunnel junctions, and nonlinear hysteresis for ultra-dense, non-volatile, stochastic computing-in-memory.

- **Neuromemristive & Emerging NVM Devices:** Uses memristors, phase-change memory, ferroelectric FETs, and Mott insulators to physically store synaptic weights as conductance states.

- **In-Materio / Nanowire Network Computing:** Uses self-assembled physical meshes — silver nanowire networks, atomic switches — as physical reservoirs where structure and computation are inseparable.

- **Organic & Ionic Neuromorphics:** Uses soft conductive polymers and electrochemical ion migration to build flexible, low-voltage artificial synapses that operate on ions rather than electrons.

- **Quantum Neuromorphics:** Explores 2D quantum materials, superconducting circuits, and quantum fluctuations for hybrid quantum-classical neural dynamics.

- **Reservoir Computing (Liquid State Machines):** Listed here rather than under theoretical frameworks because of how load-bearing it is for this entire category. Reservoir computing exploits the natural, fixed nonlinear dynamics of a physical medium to process temporal data without training the internal connections — and across spintronic, photonic, and nanomagnetic substrate research, it's consistently the mechanism by which "a material with interesting dynamics" becomes "a computer." It genuinely is also a general algorithmic framework (echo state networks predate most of this hardware work), which is why it's worth flagging as cross-cutting rather than settled into one category.

### C. Bio-Interface & Wetware Convergences
*Bridging artificial neuromorphic engineering directly with living biological tissue.*

- **Biohybrid Spiking Circuits:** Direct electrical or chemical coupling between artificial (often organic) neurons and living biological neurons.

- **Neuromorphic Bioelectronics & BCIs:** Ultra-low-power, real-time spike sorting and decoding chips designed for brain-computer interfaces, epilepsy detection, and neuroprosthetics.

- **Organoid Intelligence / Biological Computing:** Interfacing living cortical organoids or cell cultures with microelectrode arrays to study or harness wetware computation. Its inclusion here is itself a taxonomic judgment call worth stating plainly: some researchers in this space would argue that computing with literal biological neurons isn't "neuromorphic" in the usual sense at all — the term is generally reserved for systems *inspired by* or *emulating* neural principles in non-biological substrate, not systems built from actual neurons. Both positions are defensible. We include it because the overlap in researchers, questions, and venues is real, not because the boundary is settled.

## Why Groups Under the Same Label Don't Always Connect

Looking across this taxonomy, it becomes clear why "neuromorphic" fractures into largely independent communities rather than forming one continuous field:

- **The Bottom-Up Physics convergence** *(Materials Science + Device Physics + Condensed Matter)* cares about switching energy, endurance, and nonlinearity in memristors or spintronic junctions, and often benchmarks against standard image classification tasks without engaging deeply with spiking biology.

- **The Ultrafast Optical convergence** *(Photonics + Laser Physics + Machine Learning)* wants to break the von Neumann bottleneck in data centers using light. It borrows brain-inspired topologies like reservoir computing, but its hardware looks nothing like biological tissue.

- **The Top-Down Cognitive convergence** *(Predictive Coding + Active Inference + Computational Neuroscience)* cares about unifying perception, action, and local learning rules. Much of this work happens in software simulation on conventional GPUs, independent of any specific neuromorphic hardware.

- **The Silicon-Native convergence** *(Analog/Digital VLSI + Asynchronous Architecture)* descends directly from Carver Mead's original 1980s vision of building clockless, milliwatt-scale chips whose circuit behavior is itself an analog of neural computation — the oldest and most historically visible island, which is part of why "neuromorphic" gets mistaken for a narrow hardware niche in the first place.

When people call neuromorphics a "niche field," they are usually looking at only one of these islands — most often the silicon-native one — and missing that the label actually spans an entire archipelago of independently converging sciences, each with its own community, tools, and open questions.