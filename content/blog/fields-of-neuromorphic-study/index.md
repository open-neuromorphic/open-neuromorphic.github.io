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
  - "Justin Riddiough"
showTableOfContents: true
---

Ask ten people in the neuromorphic community what field they work in, and you may get ten different answers: computational neuroscience, analog VLSI design, condensed matter physics, dynamical systems theory, robotics. All ten are correct. That isn't a sign that the term "neuromorphic" is vague or poorly defined. It reflects something more interesting: neuromorphic research is a meeting point between disciplines that developed independently, and which retain their own research questions, methodologies, and technical traditions.

> "Neuromorphic" was never really the name of a single field to begin with. It's an umbrella term over a wide set of disciplines, each of which independently arrived at questions about brain-inspired or brain-adjacent computation from its own direction, with its own tools, math, and conferences.

A condensed-matter physicist studying magnetic skyrmions, a cognitive scientist building predictive-processing models, and a circuit designer building event-based vision sensors may all describe their work as "neuromorphic," even though their day-to-day research barely overlaps.

Understanding why means separating two layers. The **Primary Fields** are the broad foundational knowledge domains that neuromorphic research draws its methods and concepts from. The **Secondary Fields** are the more specialized frameworks, substrates, and theoretical niches where those domains converge into recognizable neuromorphic research communities.

## Part 1: Primary Fields (The Foundational Pillars)

These are the foundational knowledge domains that neuromorphic research draws upon. Most predate neuromorphic engineering by decades or centuries and continue to exist independently, with their own research communities, methodologies, and open questions.

1. **Neuroscience & Biology** *(Neurobiology, Computational Neuroscience, Systems & Sensory Neuroscience)*. Supplies the biological blueprints: spiking dynamics, synaptic plasticity, cortical hierarchy, and the structure of sensory organs.

2. **Electrical & Computer Engineering** *(Analog/Mixed-Signal VLSI, Asynchronous Digital Architecture, In-Memory Computing)*. Supplies circuit topologies, non-von Neumann architectures, hardware design, and the engineering principles needed to translate neural computation into physical systems.

3. **Computer Science & AI** *(Machine Learning, Compilers/EDA, NeuroAI)*. Supplies algorithms, software toolchains, hardware-software co-design, and learning theory.

4. **Physics & Materials Science** *(Condensed Matter, Device Physics, Nanotechnology, Optics)*. Supplies the physical phenomena (resistance switching, magnetism, light interference, and nonlinear material dynamics) used to emulate or implement neural computation natively in matter.

5. **Mathematics & Control Theory** *(Dynamical Systems, Information Theory, Bayesian Probability, Signal Processing)*. Supplies the formal language for continuous-time systems, noise, optimization, inference, and closed-loop feedback.

6. **Cognitive Science & Psychology** *(Computational Cognition, Perception, Embodied Cognition)*. Supplies higher-level theories of how intelligence, attention, memory, perception, and action emerge in biological agents.

7. **Sensing & Signal Processing** *(Sensor Physics, Transduction, Information-Theoretic Encoding)*. Supplies the theory of what a sensor should encode and why, and the physics of how a physical signal becomes an electrical one.

> **Why sensing gets its own pillar.** This field has its own departments, institutes, and literatures, entirely independent of neuromorphics. The study of how to efficiently encode and process a signal from a physical transducer is decades older than the neuromorphic label and belongs to electrical engineering and applied physics broadly. It becomes "neuromorphic" specifically when its encoding schemes are structured to resemble biological sensory coding (events, spikes, sparsity). That convergence is worth calling its own because it recurs across event cameras, silicon cochleas, and tactile sensing alike.

> **A note on these seven.** They are not cleanly separable or intended to represent seven equivalent academic disciplines. Neuroscience and Cognitive Science overlap heavily, because the line between "how the brain implements X" and "what computation X performs" is a matter of level of description, not a hard boundary. Sensing & Signal Processing similarly overlaps with Electrical Engineering (transduction circuitry), Physics (device-level sensing phenomena), and Cognitive Science (perceptual theory) without reducing to any one of them. Other disciplines, including chemistry, robotics, and applied mathematics, contribute significantly as well. The seven pillars are a practical way to organize the foundational knowledge domains, not an exhaustive list of every discipline involved. That overlap isn't a flaw in the taxonomy. It reflects how research fields actually interbreed, and it's worth naming rather than forcing into artificial separation.

## Part 2: Secondary Fields (The Specialized Convergences)

These are the specific sub-fields and theoretical or material niches where the primary pillars combine into something recognizable as a neuromorphic research community. Grouping them this way reveals where the field's distinct, often disconnected communities actually live.

### A. Theoretical & Algorithmic Convergences

*How computation and learning should work mathematically, often independent of any specific hardware.*

- **Predictive Coding / Predictive Processing:** Frameworks where hierarchical networks minimize local prediction errors rather than relying on global backpropagation, mapping naturally onto local, decentralized neuromorphic architectures.

  > The **Free Energy Principle and Active Inference** extend this into action and decision-making, treating perception, learning, and motor control as a unified inference loop. But this is one specific, actively debated formalization of the broader predictive-processing idea, not a settled consensus theory of cortex. Researchers who work on predictive coding do not uniformly subscribe to the Free Energy Principle's stronger claims, and treating the two as synonymous understates real disagreement within computational neuroscience.

- **Spiking Neural Networks (SNNs) & Temporal Coding:** Algorithms built explicitly around discrete event timing, sparse communication, and continual or lifelong learning. SNNs are rooted in models of biological spiking neurons, although their computational implementations need not reproduce biological mechanisms faithfully. Their emphasis on temporal information and event-driven computation makes them a natural fit for neuromorphic hardware.

- **Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC):** A computing framework built on high-dimensional distributed representations, originating at the intersection of symbolic AI and connectionism rather than from biological spiking models directly.

  > VSA/HDC is well suited to neuromorphic hardware, but it's equally at home on in-memory computing architectures or FPGAs. It's a mathematical framework that targets neuromorphic hardware as one of several good substrates, not a field that originates in neuromorphic engineering or spiking biology. That is worth distinguishing clearly from SNNs, despite a surface similarity: both work with distributed, high-dimensional representations. Mainstream HDC commonly uses dense binary, bipolar, or other high-dimensional vectors, while sparsity and event-driven communication are defining characteristics of many spiking systems. Sparse VSA variants exist and fit spiking hardware well, but they are not representative of all HDC approaches.

- **Reservoir Computing (Echo State Networks & Liquid State Machines):** A computational paradigm that exploits the nonlinear dynamics of a recurrent system to transform temporal inputs into useful representations. The internal dynamics are generally fixed or untrained, while a readout layer is trained to extract task-relevant information. Implementations range from software and digital circuits to photonic, spintronic, and other physical reservoirs.

- **Neuro-Inspired Learning & Local Learning Rules:** Learning mechanisms inspired by biological plasticity, including spike-timing-dependent plasticity (STDP), Hebbian learning, homeostatic plasticity, and other local adaptation rules. These approaches are particularly relevant to neuromorphic systems because they can reduce reliance on globally coordinated training procedures and support online adaptation.

- **Continual & Lifelong Learning:** Approaches that allow systems to acquire new information and adapt over time without catastrophically forgetting previously learned information. This intersects with synaptic plasticity, local learning, adaptive hardware, and the broader challenge of building systems that learn continuously rather than through isolated training cycles.

- **Neural Cellular Automata (NCA) & Morphogenetic Computing:** Grid-based, strictly local neighbor-to-neighbor update rules inspired by cellular self-organization and developmental biology. These systems explore how complex patterns and behaviors can emerge from simple local interactions.

- **Stochastic & Noise-Driven Computing:** Treats thermal, electrical, or quantum noise not as an error to suppress but as a computational resource for probabilistic sampling, optimization, and escaping local minima.

- **Neuromorphic Control Systems:** Applies neural dynamics, adaptive learning, and event-driven computation to control problems. This includes biologically inspired motor control, nonlinear dynamical systems, and real-time feedback mechanisms that connect perception and action.

### B. Silicon-Native & Event-Based Convergences

*Implementing neurons, synapses, and sensors directly in conventional CMOS silicon, or using silicon-based systems to reproduce event-driven neural computation.*

- **Analog & Mixed-Signal Neuromorphic VLSI:** Circuits, often run in the subthreshold regime, whose transistor physics directly mimics neuron and synapse dynamics in continuous time. This is the lineage Carver Mead started in the 1980s, and the one the term "neuromorphic" was originally coined for.

- **Digital & Asynchronous Spiking Processors:** Chips such as Intel's Loihi, IBM's TrueNorth, and SpiNNaker, which emulate spiking neurons numerically in digital logic and typically route spikes as event-driven packets. Some use asynchronous communication, while others use clocked or time-multiplexed execution. They carry on the event-driven, non-von Neumann spirit of Mead's program more than its analog physics.

- **Event-Based Sensing:** Dynamic vision sensors, silicon cochleas, and tactile sensors that report changes in their environment as sparse events rather than dense frames or fixed-rate samples. These systems draw on biological sensory coding, particularly the way biological systems respond to changes and relevant information rather than continuously transmitting complete measurements.

- **Neuromorphic Robotics:** Embodied systems combining event-driven sensing, neural computation, and closed-loop control to interact with their environments. This research connects neuromorphic hardware and algorithms with robotics, motor control, and embodied cognition.

### C. Alternative Physical Substrate Convergences

*Research that exploits the intrinsic physical dynamics of materials and devices to implement neural computation, learning, memory, or information processing.*

- **Neuromorphic Photonics (Optical Neural Networks):** Uses lasers, waveguides, and integrated photonic circuits to process information with light, offering high bandwidth, parallelism, and potentially lower energy costs for particular computational operations. Optical-to-electrical conversion, laser sources, and control electronics remain important practical considerations.

- **Neuromorphic Spintronics & Nanomagnetism:** Harnesses electron spin, magnetic tunnel junctions, and nonlinear magnetic dynamics, including skyrmions and hysteresis, for non-volatile, stochastic, and in-memory computing.

- **Neuromemristive & Emerging NVM Devices:** Uses memristors, phase-change memory, and ferroelectric FETs to store synaptic weights physically as conductance states. Volatile threshold-switching materials such as Mott insulators are also being explored for neuron-like functions, generating spikes and oscillations from their own device dynamics.

- **In-Materio / Nanowire Network Computing:** Uses self-assembled physical meshes, such as silver nanowire networks and atomic switches, as physical reservoirs where structure and computation are inseparable. Their collective electrical dynamics can perform useful transformations on input signals without requiring every computational operation to be explicitly programmed.

- **Organic & Ionic Neuromorphics:** Uses soft conductive polymers and electrochemical ion migration to build flexible, low-voltage artificial synapses. Devices such as organic electrochemical transistors couple ionic and electronic transport, echoing aspects of how biological synapses work.

- **Quantum & Superconducting Neuromorphics:** Two related but distinct emerging research directions. Quantum approaches explore quantum materials, quantum fluctuations, and quantum reservoirs or memristors for hybrid quantum-classical neural dynamics. Superconducting approaches, built on Josephson junctions and single-flux-quantum circuits, exploit quantum effects at the device level but generally compute classically, offering ultrafast, potentially energy-efficient switching at the cost of cryogenic cooling. Neither quantum behavior nor superconductivity alone makes a system neuromorphic; the relevant connection is the implementation of neural-like dynamics, learning, or computation.

- **Physical Ising Machines & Neuromorphic Optimization:** Exploits physical systems to solve optimization problems through collective dynamics and energy minimization. Implementations based on magnetic, optical, electronic, or other physical systems overlap with stochastic computing and neuromorphic device research, although not every Ising machine is neuromorphic.

- **Mechanical & Mechanical-Wave Computing:** Explores mechanical oscillations, elastic interactions, and wave propagation as computational resources. Mechanical networks can implement nonlinear transformations and reservoir-like dynamics, providing another route to physical computation beyond conventional electronic circuits.

### D. Bio-Interface & Wetware Convergences

*Bridging artificial neuromorphic engineering directly with living biological tissue.*

- **Biohybrid Spiking Circuits:** Direct electrical or chemical coupling between artificial (often organic) neurons and living biological neurons. These systems explore how artificial and biological neural components can exchange signals and participate in shared computational processes.

- **Neuromorphic Bioelectronics & Neural Interfaces:** Ultra-low-power, real-time neural recording, spike processing, and decoding systems designed for brain-computer interfaces, epilepsy detection, and neuroprosthetics. The neuromorphic connection lies in the use of event-driven, biologically inspired, or adaptive processing architectures rather than simply the fact that the system interfaces with the brain. Not every BCI is neuromorphic.

- **Organoid Intelligence / Biological Computing:** Interfacing living cortical organoids or cell cultures with microelectrode arrays to study or harness biological neural computation. This emerging area investigates whether living neural tissue can be used as an adaptive computational substrate.

  > Including this one is itself a taxonomic judgment call worth stating plainly. Some researchers in this space would argue that computing with literal biological neurons isn't "neuromorphic" in the usual sense at all. The term is generally reserved for systems *inspired by* or *emulating* neural principles in a non-biological substrate, not systems built from actual neurons. Both positions are defensible. We include it because the overlap in researchers, questions, and venues is real, not because the boundary is settled.

## The Three Dimensions of Neuromorphic Research

The categories above are useful for organizing research communities, but they should not be interpreted as an exclusive classification. A research project can belong to several categories simultaneously because neuromorphic research operates across three distinct dimensions.

1. **Computational Principles:** What kind of computation is being performed? Examples include spiking neural networks, predictive processing, reservoir computing, local learning, and stochastic computation.

2. **Physical Substrate:** What physical system implements the computation? Examples include CMOS silicon, spintronic devices, photonic circuits, organic and ionic electronics, nanowire networks, and living tissue.

3. **Biological Relationship:** How closely does the system relate to biological neural processes? This ranges from loosely brain-inspired mathematical approaches to direct emulation of neural dynamics, biohybrid systems, and biological computing.

These dimensions can be combined in many ways:

| Research area | Computational principle | Substrate | Biological relationship |
|---|---|---|---|
| Analog neuromorphic VLSI | Neural dynamics | CMOS | Direct emulation |
| Spiking Neural Networks | Temporal/event computation | Digital or analog | Biologically inspired |
| Spintronic reservoirs | Nonlinear dynamics | Magnetic devices | Often indirect |
| Active Inference | Bayesian inference and action | Usually software | Theoretical neuroscience |
| Neuromorphic photonics | Neural networks / reservoirs | Optical | Varies |
| Organoid computing | Biological neural dynamics | Living tissue | Direct biological system |

This model helps explain why the term neuromorphic can encompass research that looks so different in practice. A computational framework does not require a particular physical substrate, and a physical substrate does not necessarily imply a particular computational principle. Likewise, being biologically inspired is not the same as directly reproducing biological mechanisms.

The dimensions are not independent in practice, but separating them conceptually helps describe what a particular research project is actually trying to achieve.

## Why Groups Under the Same Label Don't Always Connect

Looking across this taxonomy, it becomes clear why "neuromorphic" encompasses largely independent communities rather than forming one continuous field. Each has its own technical priorities, research traditions, and measures of success:

- **The Bottom-Up Physics convergence** *(Materials Science + Device Physics + Condensed Matter)* cares about switching energy, endurance, and nonlinearity in memristors or spintronic junctions, and often benchmarks against standard image classification or optimization tasks without engaging deeply with spiking biology.

- **The Ultrafast Optical convergence** *(Photonics + Laser Physics + Machine Learning)* wants to exploit light for high-bandwidth, parallel computation and potentially break the von Neumann bottleneck in data-intensive systems. It borrows brain-inspired topologies like reservoir computing, but its hardware looks nothing like biological tissue.

- **The Top-Down Cognitive convergence** *(Predictive Coding + Active Inference + Computational Neuroscience)* cares about unifying perception, action, and local learning rules. Much of this work happens in software simulation on conventional GPUs, independent of any specific neuromorphic hardware.

- **The Silicon-Native convergence** *(Analog/Digital VLSI + Asynchronous Architecture)* descends from Carver Mead's 1980s vision of building clockless, low-power chips whose circuit behavior is itself an analog of neural computation. It now includes digital spiking processors that preserve much of that event-driven spirit. It's the oldest and most historically visible island, which is part of why "neuromorphic" gets mistaken for a narrow hardware niche in the first place.

- **The Biohybrid convergence** *(Neural Interfaces + Bioelectronics + Biological Computing)* works at the boundary between engineered systems and living neural tissue. Its questions often concern interfacing, adaptation, and biological computation rather than the conventional hardware and algorithmic benchmarks used elsewhere.

These communities don't necessarily disagree about the value of neuromorphic research. Often, they simply approach different problems with different assumptions about what computation should look like, what constitutes useful progress, and which physical or mathematical tools are appropriate.

> When people call neuromorphics a "niche field," they are usually looking at only one of these islands, most often the silicon-native one, and missing that the label actually spans an entire archipelago of independently converging sciences, each with its own community, tools, and open questions.

The separation between these communities is not necessarily permanent, nor is it something that needs to be preserved. There are valuable opportunities for collaboration across hardware, materials science, neuroscience, algorithms, and embodied systems. A materials researcher developing a new device may find an unexpected application through collaboration with a computational neuroscientist. A robotics researcher may benefit from event-based sensors developed by an entirely different community. And theoretical advances in learning and inference may eventually influence how physical neuromorphic systems are designed.

**This is one of the things Open Neuromorphic aims to support:** creating connections between these different research communities, making their work more visible to one another, and providing opportunities for collaboration, knowledge sharing, and the exchange of ideas across disciplines. Neuromorphic research may have emerged from many different directions, but its future can benefit from bringing those directions together.
