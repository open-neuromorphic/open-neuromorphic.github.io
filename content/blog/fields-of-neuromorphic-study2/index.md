---
title: "The Fields of Study That Constitute Neuromorphics"
date: 2026-12-09
lastmod: 2026-12-10
description: "Neuromorphics isn't one field but an umbrella over independent disciplines, from spintronics to predictive coding. Here's a map of what actually constitutes it."
tags: []
taxonomy:
  - neuroscience
  - hardware
  - materials-science
  - algorithms
pillars:
  - neuroscience-biology
  - electrical-computer-engineering
  - computing-ai
  - physics-materials-science
  - mathematics-statistics-control
  - cognitive-science-psychology
  - sensing-sensor-systems
keywords:
  - neuromorphic computing
  - neuromorphic engineering
  - neuromorphic taxonomy
  - fields of study
  - spiking neural networks
  - event-based sensing
  - in-memory computing
  - memristors
  - spintronics
  - neuromorphic photonics
  - reservoir computing
  - biohybrid computing
series: "The Open Neuromorphic Taxonomy"
series_part: 1
version: "1.0"
canonical_issue: "https://github.com/open-neuromorphic/communications/issues/154"
image: fields-of-neuromorphics.png
draft: false
author:
  - "Justin Riddiough"
showTableOfContents: true
---

Ask ten people in the neuromorphic community what field they work in, and you may get ten different answers: computational neuroscience, analog VLSI design, condensed matter physics, dynamical systems theory, robotics. All ten are correct. That isn't a sign that the term "neuromorphic" is vague or poorly defined. It reflects something more interesting: neuromorphic research is a meeting point between disciplines that developed independently, and which retain their own research questions, methodologies, and technical traditions.[^christensen2022]

A condensed-matter physicist studying magnetic skyrmions, a cognitive scientist building predictive-processing models, and a circuit designer building event-based vision sensors may all describe their work as "neuromorphic," even though their day-to-day research barely overlaps.

Understanding why means separating layers. The **Primary Fields** are the broad foundational knowledge domains that neuromorphic research draws its methods and concepts from. The second layer maps the **research areas, computational paradigms, technological approaches, and emerging communities** that develop where those domains meet. These are not all the same kind of category: some describe ways of computing, others describe physical implementations, and still others describe specialized research communities. The distinction is useful for organizing the landscape, not for imposing a single academic hierarchy. Two further layers, **facets** and **community convergences**, are introduced below.

## Definition and Scope {#definition-and-scope}

### Working Description {#working-description}

**Neuromorphic research investigates computational principles, architectures, and physical mechanisms informed by, derived from, or functionally related to neural systems.**

This is an organizing description of the landscape mapped in this article, not a universally accepted formal definition. It leaves room to distinguish core neuromorphic work from adjacent unconventional-computing research where the neural connection is weak or incidental.

### Terminology {#terminology}

The term *neuromorphic* was introduced by Carver Mead in the late 1980s for analog VLSI circuits that use the physics of silicon to emulate neural computation.[^mead1990][^indiveri2011] Its usage has since broadened to include digital and mixed-signal implementations of neural processing and spike-based sensory systems.[^indiveri2011] It has also become an umbrella term over a wide set of disciplines, each of which has independently arrived at questions about brain-inspired or brain-adjacent computation from its own direction, with its own tools, mathematics, and research traditions.[^christensen2022]

Related terms such as *brain-inspired* and *neuro-inspired* computing overlap in meaning with *neuromorphic* in the literature. This taxonomy treats *neuromorphic* as the umbrella label and records the relationship to biology explicitly, as a facet (see [Biological Relationship](#facet-biological-relationship)).

### The Taxonomy at a Glance {#at-a-glance}

- **7 Primary Fields:** the foundational knowledge domains (Part 1).
- **28 Research Areas** in four groups (A–D): the candidate tag vocabulary (Part 2).
- **3 Facets:** computational principle, physical substrate, and biological relationship, which describe any project regardless of area.
- **6 Community Convergences:** recognizable clusters of research activity, used for orientation rather than tagging.
- **1 inclusion test:** the [Neuromorphic Relevance Test](#relevance-test), which decides when an area counts as neuromorphic rather than adjacent.

### How This Taxonomy Is Organized {#layers}

| Layer | Question it answers | Role | Used as tags? |
|---|---|---|---|
| **Primary Fields** (Part 1) | Which knowledge domains does the work draw on? | Discipline of origin | Yes; an item usually draws on several |
| **Research Areas** (Part 2, groups A–D) | What is being studied or built? | The candidate tag vocabulary | Yes |
| **Facets** (the three dimensions) | How can any project be described, independent of its area? | Cross-cutting descriptors | Yes |
| **Community Convergences** | Which research communities cluster together, and where do they connect? | Narrative and orientation | No |

Groups A–D are navigation aids that organize the research areas on the page; each area's group is recorded in the [Vocabulary Index](#vocabulary-index). Every field, area, group, facet, and convergence has a stable identifier, used as its heading anchor and listed in the index. The rules for identifiers are in [Versioning and Stable Identifiers](#versioning).

### The Neuromorphic Relevance Test {#relevance-test}

Not every project that touches brain-inspired ideas, memory devices, or neural data is neuromorphic. Throughout this article, an area, system, or project is treated as neuromorphic, rather than adjacent, when the neural connection is part of what is being studied or built, not incidental. In practice, at least one of the following holds:

1. **Neural-like dynamics:** it implements or investigates dynamics resembling those of neurons and synapses, such as spiking, oscillation, attractors, or adaptation.
2. **Event-driven computation:** it computes or communicates through sparse, event-driven signals rather than only dense, clocked data.
3. **Local plasticity and learning:** it uses learning mechanisms inspired by biological plasticity or restricted to locally available information.
4. **Neural-inspired organization:** it organizes memory, computation, or architecture along principles drawn from nervous systems.
5. **Direct biological coupling:** it couples engineered components to living neural tissue as part of the computation. Whether this should be called neuromorphic is contested; see [Boundary Cases and Contested Terms](#boundary-cases).

Work that meets none of these (for example, memristor crossbars used only to accelerate conventional matrix multiplication) is classed as adjacent unconventional-computing or mainstream AI-hardware research, however closely related. Individual research areas below state their own specific boundary where it matters, and the [boundary table](#boundary-cases) collects them in one place.

## Part 1: Primary Fields (The Foundational Pillars) {#primary-fields}

These are the foundational knowledge domains that neuromorphic research draws upon. Most predate neuromorphic engineering by decades or centuries and continue to exist independently, with their own research communities, methodologies, and open questions.

### Neuroscience & Biology {#neuroscience-biology}

**Includes:** Neurobiology, Computational Neuroscience, Systems & Sensory Neuroscience.

Supplies the biological blueprints: spiking dynamics, synaptic plasticity, cortical hierarchy, and the structure of sensory organs.

### Electrical & Computer Engineering {#electrical-computer-engineering}

**Includes:** Analog/Mixed-Signal VLSI, Asynchronous Digital Architecture, In-Memory Computing.

Supplies circuit topologies, non-von Neumann architectures, hardware design, and the engineering principles needed to translate neural computation into physical systems.

### Computing & Artificial Intelligence {#computing-ai}

**Includes:** Machine Learning, Computer Architecture, Compilers/EDA, NeuroAI.

Supplies algorithms, software toolchains, hardware-software co-design, and learning theory.[^zador2023]

### Physics & Materials Science {#physics-materials-science}

**Includes:** Condensed Matter, Device Physics, Nanotechnology, Optics.

Supplies the physical phenomena (resistance switching, magnetism, light interference, and nonlinear material dynamics) used to emulate or implement neural computation natively in matter.[^jaeger2023]

### Mathematics, Statistics & Control Theory {#mathematics-statistics-control}

**Includes:** Dynamical Systems, Information Theory, Bayesian Probability, Statistical Learning, Signal Processing.

Supplies the formal language for continuous-time systems, noise, optimization, inference, uncertainty, and closed-loop feedback.

### Cognitive Science & Psychology {#cognitive-science-psychology}

**Includes:** Computational Cognition, Perception, Embodied Cognition.

Supplies higher-level theories of how intelligence, attention, memory, perception, and action emerge in biological agents.

### Sensing & Sensor Systems {#sensing-sensor-systems}

**Includes:** Sensor Physics, Transduction, Information-Theoretic Encoding.

Supplies the theory of what a sensor should encode and why, and the physics of how a physical signal becomes an electrical one.

> **A note on these seven pillars.**
>
> They are not cleanly separable or intended to represent seven equivalent academic disciplines. Neuroscience and Cognitive Science overlap heavily, because the line between "how the brain implements X" and "what computation X performs" is a matter of level of description, not a hard boundary.
>
> Sensing & Sensor Systems is included as a distinct pillar because neuromorphic sensing combines sensor physics, transduction, and information-theoretic encoding with biological sensory principles across vision, audition, and touch. It overlaps with Electrical Engineering (transduction circuitry), Physics (device-level sensing phenomena), and Mathematics (signal processing) without reducing to any one of them.
>
> Other disciplines, including chemistry and robotics, contribute significantly as well; applied mathematics is covered by the Mathematics pillar. The seven pillars are a practical way to organize the foundational knowledge domains, not an exhaustive list of every discipline involved. Candidate additions are tracked under [Scope, Limitations and Open Questions](#open-questions).
>
> That overlap reflects how research fields actually interbreed. Forcing these relationships into artificial separations would obscure them.

## Part 2: Research Areas {#research-areas}

This section maps the research areas, computational paradigms, technological approaches, and emerging communities that make up the wider neuromorphic landscape. Some are established research areas; others are methods or platforms that intersect with neuromorphic work without being exclusively neuromorphic themselves.

The groupings are analytical rather than formal boundaries. Individual projects and communities can span several categories, and inclusion here does not mean that every activity within an area is inherently neuromorphic. The aim is to make the landscape and its points of convergence visible, not to force unlike things into a strict hierarchy.

Each area carries a short metadata line with three draft attributes, intended for community review:

- **Type:** what kind of category the area is. The types used are *Computational paradigm* (a way of computing or learning that can be defined independently of hardware), *Hardware design tradition* (a lineage of circuit and chip design), *Physical substrate* (a material, device, or physical process used to compute), *System-level approach* (an integrated sensing, control, or embodied approach), *Tooling & methodology* (software, toolchains, and evaluation practice), and *Biological interface* (coupling to living neural tissue).
- **Facet:** which of the three [facets](#facets) describes the area best. Some areas are *cross-cutting*: they describe a system's role or layer in the stack rather than a principle, substrate, or biological relationship (see [Open Questions](#open-questions)).
- **Draws on:** the Primary Fields the area most depends on.

### A. Theoretical & Algorithmic Areas {#group-theoretical-algorithmic}

How computation and learning should work mathematically, often independent of any specific hardware.

#### Predictive Coding / Predictive Processing {#predictive-coding}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Neuroscience](#neuroscience-biology), [Cognitive Science](#cognitive-science-psychology), [Mathematics & Control](#mathematics-statistics-control)

Predictive coding and predictive processing are frameworks in which hierarchical networks minimize prediction errors between different levels of representation. These approaches explore how perception and learning can emerge through local, decentralized computations rather than relying exclusively on globally coordinated error backpropagation. This makes them particularly interesting for neuromorphic architectures, where local computation and communication are important design principles.[^song2024]

#### The Free Energy Principle and Active Inference {#free-energy-active-inference}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Cognitive Science](#cognitive-science-psychology), [Mathematics & Control](#mathematics-statistics-control), [Neuroscience](#neuroscience-biology)

The Free Energy Principle and Active Inference extend predictive processing into action and decision-making, treating perception, learning, and motor control as parts of an ongoing inference process.

> **Contested status.** The Free Energy Principle is one specific, actively debated formalization of the broader predictive-processing idea, not a settled consensus theory of the cortex. Researchers who work on predictive coding do not uniformly subscribe to its stronger claims, and treating the two as synonymous understates real disagreement within computational neuroscience.[^gershman2019]

#### Spiking Neural Networks (SNNs) & Temporal Coding {#spiking-neural-networks}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Neuroscience](#neuroscience-biology), [Computing & AI](#computing-ai), [Mathematics & Control](#mathematics-statistics-control)

Spiking neural networks and temporal coding are computational models built around discrete neuronal events, spike timing, and the dynamics of interacting neurons. SNNs represent a class of neural-inspired computational models, while temporal coding describes how information is encoded through the timing and relationships between events. The two are closely related, but not synonymous: not every SNN relies on precise spike timing as its primary representational mechanism.

SNNs are rooted in models of spiking neurons, but implementations need not reproduce biological mechanisms faithfully.[^pfeiffer2018] Their temporal and event-driven properties make them a natural fit for neuromorphic hardware. Because spikes are non-differentiable, training SNNs with gradient-based methods requires workarounds, and surrogate-gradient methods are a widely used approach.[^neftci2019]

#### Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC) {#vsa-hdc}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Computing & AI](#computing-ai), [Mathematics & Control](#mathematics-statistics-control)

Vector Symbolic Architectures, also known as Hyperdimensional Computing, form a computing framework built on high-dimensional distributed representations, originating at the intersection of symbolic AI and connectionism rather than from biological spiking models directly.

VSA/HDC can be implemented on neuromorphic hardware, but also on in-memory computing architectures or FPGAs.[^kleyko2022] It is a computational framework that can target neuromorphic hardware, not a field originating specifically in neuromorphic engineering or spiking biology.

> **Distinction from SNNs.** VSA/HDC is different from SNNs, despite a surface similarity: both work with distributed, high-dimensional representations. Mainstream HDC commonly uses dense binary, bipolar, or other high-dimensional vectors, while sparsity and event-driven communication are defining characteristics of many spiking systems. Sparse VSA variants exist and fit spiking hardware well, but they are not representative of all HDC approaches.

#### Reservoir Computing (Echo State Networks & Liquid State Machines) {#reservoir-computing}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Computing & AI](#computing-ai), [Mathematics & Control](#mathematics-statistics-control), [Physics & Materials](#physics-materials-science)

Reservoir computing is a computational paradigm that exploits the nonlinear dynamics of a recurrent system to transform temporal inputs into useful representations. The internal dynamics are generally fixed or untrained, while a readout layer is trained to extract task-relevant information. Implementations range from software and digital circuits to photonic, spintronic, and other physical reservoirs.[^christensen2022][^tanaka2019]

#### Neural Dynamics & Oscillatory Computing {#neural-dynamics-oscillatory-computing}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Mathematics & Control](#mathematics-statistics-control), [Neuroscience](#neuroscience-biology), [Engineering (ECE)](#electrical-computer-engineering), [Physics & Materials](#physics-materials-science)

Neural dynamics and oscillatory computing study how neural-like computation can emerge from the dynamics of interacting units, including oscillation, synchronization, phase relationships, and coupled nonlinear systems. Oscillatory neural networks can use phase and collective dynamics for tasks such as pattern retrieval, classification, and optimization. This area connects theoretical neuroscience and dynamical-systems theory with circuit design and physical substrates, including CMOS and spintronic oscillators.

**Boundary:** not every oscillator-based computing system is neuromorphic; the connection depends on the neural dynamics or computational principles being investigated.[^todri2024]

#### Neuromorphic Memory & Associative Computing {#neuromorphic-memory-associative-computing}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Neuroscience](#neuroscience-biology), [Engineering (ECE)](#electrical-computer-engineering), [Physics & Materials](#physics-materials-science), [Mathematics & Control](#mathematics-statistics-control)

Neuromorphic memory and associative computing explore memory as a distributed, dynamic process rather than only as passive storage separated from computation. Relevant approaches include attractor networks, associative memory, recurrent neural dynamics, and device-level implementations in which physical states store and transform information. This area overlaps with reservoir computing, local learning, and emerging non-volatile memory devices.[^mehonic2020]

**Boundary:** not all in-memory computing is neuromorphic; the relevant connection is the use of neural-inspired memory organization, dynamics, or learning mechanisms.

#### Neuro-Inspired Learning & Local Learning Rules {#local-learning-rules}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Neuroscience](#neuroscience-biology), [Computing & AI](#computing-ai)

Neuro-inspired learning draws on biological plasticity, including spike-timing-dependent plasticity (STDP), Hebbian learning, homeostatic plasticity, and other local adaptation rules. These approaches are particularly relevant to neuromorphic systems because they can reduce reliance on globally coordinated training procedures and support online adaptation. Gradient-based backpropagation is difficult to implement on non-von Neumann neuromorphic substrates, which motivates online learning rules that use only locally available information.[^zenke2021]

#### Continual & Lifelong Learning {#continual-lifelong-learning}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Computing & AI](#computing-ai), [Neuroscience](#neuroscience-biology)

Continual and lifelong learning are approaches that allow systems to acquire new information and adapt over time without catastrophically forgetting previously learned information. Biologically inspired approaches draw on neuronal and non-neuronal mechanisms identified in living organisms.[^kudithipudi2022]

**Boundary:** this is a broad machine-learning research area rather than an exclusively neuromorphic one. Its relevance comes from its intersection with synaptic plasticity, local learning, adaptive hardware, and the broader challenge of building systems that learn continuously rather than through isolated training cycles.

#### Neural Cellular Automata (NCA) & Morphogenetic Computing {#neural-cellular-automata}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Computing & AI](#computing-ai), [Neuroscience](#neuroscience-biology)

Neural cellular automata and morphogenetic computing use grid-based, strictly local neighbor-to-neighbor update rules inspired by cellular self-organization and developmental biology. These systems explore how complex patterns and behaviors can emerge from simple local interactions.[^mordvintsev2020]

#### Stochastic & Noise-Driven Computing {#stochastic-noise-driven-computing}

**Type:** Computational paradigm · **Facet:** Computational principle · **Draws on:** [Physics & Materials](#physics-materials-science), [Mathematics & Control](#mathematics-statistics-control), [Neuroscience](#neuroscience-biology)

Stochastic and noise-driven computing treats thermal, electrical, or quantum noise not simply as an error to suppress but as a potential computational resource for probabilistic sampling, optimization, and escaping local minima. This connects naturally to biological neural systems, where stochastic behavior can play a functional role, and to physical devices whose inherent randomness can be incorporated into computation.[^misra2023]

#### Neuromorphic Control Systems {#neuromorphic-control-systems}

**Type:** System-level approach · **Facet:** Cross-cutting (system layer) · **Draws on:** [Mathematics & Control](#mathematics-statistics-control), [Neuroscience](#neuroscience-biology)

Neuromorphic control systems apply neural dynamics, adaptive learning, and event-driven computation to control problems. This includes biologically inspired motor control, nonlinear dynamical systems, and real-time feedback mechanisms that connect perception and action.

### B. Silicon-Native, Event-Based & Embodied Areas {#group-silicon-event-embodied}

Research traditions centered on engineered neuromorphic systems, including silicon implementations, event-driven sensing, software infrastructure, and embodied architectures. These areas frequently intersect, although none is restricted to a single hardware substrate.

#### Analog & Mixed-Signal Neuromorphic VLSI {#analog-mixed-signal-vlsi}

**Type:** Hardware design tradition · **Facet:** Physical substrate (CMOS silicon, analog/mixed-signal) · **Draws on:** [Engineering (ECE)](#electrical-computer-engineering), [Neuroscience](#neuroscience-biology)

Analog and mixed-signal neuromorphic VLSI uses circuits that exploit transistor behavior to implement neuron and synapse dynamics in continuous time, often operating in the subthreshold regime to achieve low-power computation. This is the lineage Carver Mead started in the 1980s, and the one the term "neuromorphic" was originally coined for.[^mead1990][^christensen2022] Silicon neuron circuits in this tradition range from biophysically detailed conductance-based designs to simplified adaptive integrate-and-fire circuits.[^indiveri2011]

#### Digital & Event-Driven Spiking Processors {#digital-event-driven-processors}

**Type:** Hardware design tradition · **Facet:** Physical substrate (CMOS silicon, digital) · **Draws on:** [Engineering (ECE)](#electrical-computer-engineering), [Computing & AI](#computing-ai)

Digital event-driven spiking processors include chips such as Intel's Loihi, IBM's TrueNorth, and SpiNNaker, which implement spiking neurons numerically in digital logic and typically communicate spikes as event-driven packets.[^kudithipudi2025] Some use asynchronous communication, while others use clocked or time-multiplexed execution. They carry on the event-driven, non-von Neumann spirit of Mead's program more than its analog physics.

#### Neuromorphic Software, Compilers & Benchmarking {#software-compilers-benchmarking}

**Type:** Tooling & methodology · **Facet:** Cross-cutting (system layer) · **Draws on:** [Computing & AI](#computing-ai), [Engineering (ECE)](#electrical-computer-engineering)

Neuromorphic software, compilers, and benchmarking cover the software frameworks, intermediate representations, hardware-software co-design toolchains, and standardized benchmarks that map spiking and event-driven models onto neuromorphic processors and evaluate them consistently across platforms.[^yik2025]

#### Event-Based Sensing {#event-based-sensing}

**Type:** System-level approach · **Facet:** Cross-cutting (system layer) · **Draws on:** [Sensing](#sensing-sensor-systems), [Engineering (ECE)](#electrical-computer-engineering), [Neuroscience](#neuroscience-biology)

Event-based sensing covers dynamic vision sensors, silicon cochleas, and tactile sensors that report changes in their environment as sparse events rather than dense frames or fixed-rate samples.[^gallego2022] These systems draw on biological sensory coding, particularly the way biological systems respond to changes and relevant information rather than continuously transmitting complete measurements. The resulting systems are inspired by biological sensory mechanisms without necessarily reproducing them exactly.

#### Embodied Neuromorphic Systems & Robotics {#embodied-neuromorphic-systems}

**Type:** System-level approach · **Facet:** Cross-cutting (system layer) · **Draws on:** [Sensing](#sensing-sensor-systems), [Cognitive Science](#cognitive-science-psychology), [Mathematics & Control](#mathematics-statistics-control)

Embodied neuromorphic systems combine event-driven sensing, neural computation, and closed-loop control to interact with their environments.[^bartolozzi2022] While event cameras and silicon processors are prominent here, embodied approaches also bridge cognitive and control theory as well as emerging soft or biohybrid substrates, and need not take the form of conventional robots.

### C. Alternative Physical Substrates and Unconventional Computing {#group-physical-substrates}

These areas differ in what they describe: some are physical substrates, some are device technologies, and others are computational approaches built around physical dynamics. They are grouped together because they investigate how material properties and physical processes can implement or support neural-like computation, learning, memory, or information processing. They are not a single technological category, and not every form of unconventional computing is neuromorphic.

#### Neuromorphic Photonics (Optical Neural Networks) {#neuromorphic-photonics}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science), [Engineering (ECE)](#electrical-computer-engineering)

Neuromorphic photonics uses lasers, waveguides, and integrated photonic circuits to process information with light, offering high bandwidth, parallelism, and potentially lower energy costs for particular computational operations.[^huang2022] Optical-to-electrical conversion, laser sources, and control electronics remain important practical considerations.

#### Neuromorphic Spintronics & Nanomagnetism {#neuromorphic-spintronics}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science), [Engineering (ECE)](#electrical-computer-engineering)

Neuromorphic spintronics harnesses electron spin, magnetic tunnel junctions, and nonlinear magnetic dynamics, including skyrmions and hysteresis, for non-volatile, stochastic, and in-memory computing. Spintronic devices can implement artificial synapses, neurons, and neural networks, and are particularly interesting for physical reservoir computing.[^marrows2024]

#### Neuromemristive & Emerging NVM Devices {#neuromemristive-nvm-devices}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science), [Engineering (ECE)](#electrical-computer-engineering)

Neuromemristive and emerging non-volatile memory devices use memristors, phase-change memory, and ferroelectric FETs to store synaptic weights physically as conductance states.[^mehonic2020] Volatile threshold-switching materials such as Mott insulators are also being explored for neuron-like functions, generating spikes and oscillations from their own device dynamics.

**Boundary:** memristive or in-memory hardware is not automatically neuromorphic. Crossbar arrays used only to accelerate conventional matrix multiplication are closer to mainstream AI hardware unless they also incorporate neural dynamics, event-driven computation, or local plasticity.

#### In-Materio / Nanowire Network Computing {#in-materio-nanowire-computing}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science), [Computing & AI](#computing-ai)

In-materio and nanowire network computing uses self-assembled physical meshes, such as silver nanowire networks and atomic switches, as physical reservoirs where structure and computation are inseparable.[^kuncic2021] Their collective electrical dynamics can perform useful transformations on input signals without requiring every computational operation to be explicitly programmed.

#### Organic & Ionic Neuromorphics {#organic-ionic-neuromorphics}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science), [Neuroscience](#neuroscience-biology), [Engineering (ECE)](#electrical-computer-engineering)

Organic and ionic neuromorphics uses soft conductive polymers and electrochemical ion migration to build flexible, low-voltage artificial synapses and neurons. Devices such as organic electrochemical transistors couple ionic and electronic transport, creating dynamics that can reproduce aspects of biological synaptic and neuronal behavior. Their flexibility, biocompatibility, and potential for integration with sensing and living systems make them particularly interesting for bioelectronic applications.[^ji2025]

#### Quantum & Superconducting Neuromorphics {#quantum-superconducting-neuromorphics}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science), [Engineering (ECE)](#electrical-computer-engineering)

Quantum and superconducting neuromorphics are two related but distinct emerging research directions. Quantum approaches explore quantum materials, quantum fluctuations, and quantum reservoirs or memristors for hybrid quantum-classical neural dynamics. Superconducting approaches, built on Josephson junctions and single-flux-quantum circuits, exploit quantum effects at the device level but generally compute classically, offering ultrafast, potentially energy-efficient switching at the cost of cryogenic cooling.[^schneider2022]

**Boundary:** neither quantum behavior nor superconductivity alone makes a system neuromorphic; the relevant connection is the implementation of neural-like dynamics, learning, or computation.

#### Physical Ising Machines & Neuromorphic Optimization {#physical-ising-machines}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science), [Mathematics & Control](#mathematics-statistics-control)

Physical Ising machines exploit physical systems to solve optimization problems through collective dynamics and energy minimization. Implementations based on magnetic, optical, electronic, or other physical systems overlap with stochastic computing and neuromorphic device research.[^laydevant2024]

**Boundary:** not every Ising machine is neuromorphic. The relevant connection is the use of neural-like dynamics, biologically inspired computation, or physical mechanisms that can be integrated into neuromorphic systems. General-purpose physical optimization hardware is better understood as adjacent unconventional computing research unless that connection is established.

#### Mechanical & Mechanical-Wave Computing {#mechanical-wave-computing}

**Type:** Physical substrate · **Facet:** Physical substrate · **Draws on:** [Physics & Materials](#physics-materials-science)

Mechanical and mechanical-wave computing explore mechanical oscillations, elastic interactions, and wave propagation as computational resources. Mechanical networks can implement nonlinear transformations and reservoir-like dynamics, providing another route to physical computation beyond conventional electronic circuits. A related body of work on *physical learning* studies how mechanical and other physical systems can adapt through local learning rules.[^stern2023]

This is an emerging and relatively peripheral area in the neuromorphic landscape. Its inclusion is most relevant where mechanical systems reproduce neural-like dynamics, exploit reservoir computation, or provide physical mechanisms for adaptive and event-driven information processing.

**Boundary:** mechanical computing in general is not automatically neuromorphic.

### D. Bio-Interface & Wetware Areas {#group-bio-interface}

Bridging artificial neuromorphic engineering directly with living biological tissue.

#### Biohybrid Spiking Circuits {#biohybrid-spiking-circuits}

**Type:** Biological interface · **Facet:** Biological relationship (biologically integrated) · **Draws on:** [Neuroscience](#neuroscience-biology), [Engineering (ECE)](#electrical-computer-engineering)

Biohybrid spiking circuits involve direct electrical or chemical coupling between artificial (silicon, memristive, or organic) neural components and living biological neurons. These systems explore how artificial and biological neural components can exchange signals and participate in shared computational processes.[^serb2020]

#### Neuromorphic Bioelectronics & Neural Interfaces {#neuromorphic-bioelectronics}

**Type:** Biological interface · **Facet:** Cross-cutting (system layer) · **Draws on:** [Neuroscience](#neuroscience-biology), [Engineering (ECE)](#electrical-computer-engineering)

Neuromorphic bioelectronics covers ultra-low-power, real-time neural recording, spike processing, and decoding systems designed for brain-computer interfaces, epilepsy detection, and neuroprosthetics.

**Boundary:** the neuromorphic connection lies in the use of event-driven, biologically inspired, or adaptive processing architectures rather than simply the fact that the system interfaces with the brain. Not every BCI is neuromorphic.

#### Organoid Intelligence / Biological Computing {#organoid-intelligence}

**Type:** Biological interface · **Facet:** Biological relationship (biologically integrated) · **Draws on:** [Neuroscience](#neuroscience-biology), [Engineering (ECE)](#electrical-computer-engineering)

Organoid intelligence interfaces living cortical organoids or cell cultures with microelectrode arrays to study or harness biological neural computation. This emerging area investigates whether living neural tissue can be used as an adaptive computational substrate.[^smirnova2023]

> **Contested status.** Whether computing with living neurons should itself be called "neuromorphic" remains contested. Some reserve the term for non-biological systems inspired by or emulating neural principles. We include organoid intelligence because its researchers, questions, and venues overlap with the broader neuromorphic landscape, not because the terminology is settled.

## The Three Dimensions of Neuromorphic Research {#facets}

The categories above are useful for organizing research communities, but they should not be interpreted as an exclusive classification. A research project can belong to several categories simultaneously because neuromorphic research operates across three distinct dimensions, referred to here as **facets**.

### Computational Principles {#facet-computational-principle}

What kind of computation is being performed? Examples include spiking neural networks, predictive processing, reservoir computing, local learning, and stochastic computation.

### Physical Substrate {#facet-physical-substrate}

What physical system implements the computation? Examples include CMOS silicon, spintronic devices, photonic circuits, organic and ionic electronics, nanowire networks, mechanical systems, and living tissue.

### Biological Relationship {#facet-biological-relationship}

How does the system relate to biological neural processes? This can take several forms:

- **Biologically inspired** (`inspired`) systems borrow principles or abstractions from nervous systems.
- **Functionally emulative** (`functional-emulation`) systems reproduce neural behaviors or computational dynamics without reproducing their underlying biology.
- **Biophysically emulative** (`biophysical-emulation`) systems attempt to reproduce specific mechanisms such as ion-channel dynamics or synaptic behavior.
- **Biologically integrated** (`integrated`) systems use living neural tissue as part of the computational system.

The first three describe increasing fidelity to biological mechanism, although a single system can sit at different levels on different aspects. The fourth is a different kind of relationship: it concerns whether living neural tissue is itself part of the system, not how closely an engineered system imitates it.

> These dimensions are not the same thing. A digital system can functionally emulate neural dynamics without reproducing their underlying biophysics. Conversely, a system using actual biological neurons does not necessarily implement a particular artificial neural architecture. Living tissue is a physical substrate; biological integration describes the system's direct use of living neural components, while the other relationship types describe how an engineered system draws on or reproduces neural processes.

Working values for the first two facets are the examples listed above. Group A areas and Group C areas can serve as working value lists for computational principle and physical substrate respectively, pending dedicated controlled lists.

These dimensions can be combined in many ways. The table is illustrative, not exhaustive; the [Vocabulary Index](#vocabulary-index) records a primary facet for every area.

| Research area | Computational principle | Substrate | Biological relationship |
|---|---|---|---|
| Analog neuromorphic VLSI | Neural dynamics | CMOS | Functional or biophysical emulation, depending on circuit design |
| Spiking Neural Networks | Spike-based computation | Digital or analog | Biologically inspired, with varying degrees of functional emulation |
| Spintronic reservoirs | Nonlinear dynamics | Magnetic devices | Model-dependent; often indirect |
| Active Inference | Bayesian inference and action | General-purpose digital hardware | Biologically and cognitively motivated theory; no biological implementation required |
| Neuromorphic photonics | Neural networks / reservoirs | Optical | Varies by implementation |
| Organoid computing | Biological neural dynamics | Living tissue | Biologically integrated |

This model helps explain why the term neuromorphic can encompass research that looks so different in practice. A computational framework does not require a particular physical substrate, and a physical substrate does not necessarily imply a particular computational principle. Likewise, being biologically inspired is not the same as directly reproducing biological mechanisms.

The dimensions are not independent in practice, but separating them conceptually helps describe what a particular research project is actually trying to achieve. Taken together, they motivate the [working description](#working-description) given at the start of this article.

**Tagging note:** because living tissue is both a physical substrate and the defining case of biological integration, an item whose substrate is living tissue takes the relationship `integrated` by default. The two values should not be counted as independent evidence.

## Boundary Cases and Contested Terms {#boundary-cases}

The following cases are the ones most often raised when deciding whether something is neuromorphic. Each is judged with the [Neuromorphic Relevance Test](#relevance-test). *Conditional* means the area counts as neuromorphic only when the stated condition holds. *Adjacent* means it is a related framework or research area that overlaps with neuromorphic work without originating in it. *Contested* means the community has not settled whether, or how, the term applies.

| Case | Status | Condition or note |
|---|---|---|
| Memristive and other in-memory crossbars | Conditional | Neuromorphic when they incorporate neural dynamics, event-driven computation, or local plasticity; crossbars used only to accelerate conventional matrix multiplication are closer to mainstream AI hardware.[^mehonic2020] |
| In-memory computing in general | Conditional | The relevant connection is neural-inspired memory organization, dynamics, or learning mechanisms. |
| Physical Ising machines and optimization hardware | Conditional | Neural-like dynamics, biologically inspired computation, or physical mechanisms that can be integrated into neuromorphic systems; otherwise adjacent unconventional computing.[^laydevant2024] |
| Quantum and superconducting computing | Conditional | Neither quantum behavior nor superconductivity alone suffices; the system must implement neural-like dynamics, learning, or computation.[^schneider2022] |
| Brain-computer interfaces | Conditional | Event-driven, biologically inspired, or adaptive processing architectures; interfacing with the brain is not enough. |
| Oscillator-based computing | Conditional | Depends on the neural dynamics or computational principles being investigated.[^todri2024] |
| Mechanical and mechanical-wave computing | Conditional | Neural-like dynamics, reservoir computation, or adaptive, event-driven processing. |
| Vector Symbolic Architectures / Hyperdimensional Computing | Adjacent | A computational framework that can target neuromorphic hardware; it did not originate in neuromorphic engineering or spiking biology.[^kleyko2022] |
| Continual and lifelong learning | Adjacent | A broad machine-learning area; relevant through synaptic plasticity, local learning, and adaptive hardware. |
| Free Energy Principle | Contested | One actively debated formalization of predictive processing, not a consensus theory.[^gershman2019] |
| Organoid intelligence | Contested | Included because its researchers, questions, and venues overlap with the neuromorphic landscape, not because the terminology is settled.[^smirnova2023] |

## Why Groups Under the Same Label Don't Always Connect {#convergences}

Looking across this taxonomy, it becomes clear why "neuromorphic" encompasses partially independent communities rather than forming one continuous field. These are not formal boundaries or mutually exclusive research communities, but recognizable concentrations of research activity, each with its own technical priorities and traditions. They are called **convergences** in this article. They are orientation aids and are not used as tags.

### The Six Community Convergences {#six-convergences}

#### The Bottom-Up Physics Convergence {#convergence-bottom-up-physics}

**Typical areas:** [neuromemristive-nvm-devices](#neuromemristive-nvm-devices), [neuromorphic-spintronics](#neuromorphic-spintronics), [in-materio-nanowire-computing](#in-materio-nanowire-computing)

Materials Science, Device Physics, and Condensed Matter researchers care about switching energy, endurance, and nonlinearity in memristors or spintronic junctions, and often benchmark against standard image classification or optimization tasks without engaging deeply with spiking biology.

#### The Ultrafast Optical Convergence {#convergence-ultrafast-optical}

**Typical areas:** [neuromorphic-photonics](#neuromorphic-photonics), [reservoir-computing](#reservoir-computing)

Photonics, Laser Physics, and Machine Learning researchers want to exploit light for high-bandwidth, parallel computation and potentially break the von Neumann bottleneck in data-intensive systems. They borrow brain-inspired topologies like reservoir computing, but their hardware looks nothing like biological tissue.

#### The Spiking ML & NeuroAI Convergence {#convergence-spiking-ml-neuroai}

**Typical areas:** [spiking-neural-networks](#spiking-neural-networks), [software-compilers-benchmarking](#software-compilers-benchmarking), [event-based-sensing](#event-based-sensing), [local-learning-rules](#local-learning-rules)

Machine Learning, Surrogate-Gradient SNNs, and Software Toolchains work adapts deep-learning methods, such as surrogate-gradient training,[^neftci2019] event-based vision pipelines, and standardized benchmarks, to spiking and sparse architectures. Much of this work runs in Python on GPUs, bridging toward mainstream AI while remaining partially disconnected from analog circuit physics and materials research.

#### The Top-Down Cognitive Convergence {#convergence-top-down-cognitive}

**Typical areas:** [predictive-coding](#predictive-coding), [free-energy-active-inference](#free-energy-active-inference), [local-learning-rules](#local-learning-rules)

Predictive Coding, Active Inference, and Computational Neuroscience researchers care about unifying perception, action, and local learning rules. Like much of spiking ML, their experiments frequently run in software simulation on conventional hardware, independent of any specific neuromorphic substrate.

#### The Silicon-Native Convergence {#convergence-silicon-native}

**Typical areas:** [analog-mixed-signal-vlsi](#analog-mixed-signal-vlsi), [digital-event-driven-processors](#digital-event-driven-processors)

Analog/Digital VLSI and Asynchronous Architecture work descends from Carver Mead's 1980s vision of building clockless, low-power chips whose circuit behavior is itself an analog of neural computation. It now includes digital spiking processors that preserve much of that event-driven spirit. It's the oldest and most historically visible island, which is part of why "neuromorphic" gets mistaken for a narrow hardware niche in the first place.

#### The Biohybrid Convergence {#convergence-biohybrid}

**Typical areas:** [biohybrid-spiking-circuits](#biohybrid-spiking-circuits), [neuromorphic-bioelectronics](#neuromorphic-bioelectronics), [organoid-intelligence](#organoid-intelligence)

Neural Interfaces, Bioelectronics, and Biological Computing researchers work at the boundary between engineered systems and living neural tissue. Their questions often concern interfacing, adaptation, and biological computation rather than the conventional hardware and algorithmic benchmarks used elsewhere.

### Reading the Convergences {#reading-convergences}

These groupings are illustrative. A researcher developing an organic electrochemical neuron, for example, might simultaneously belong to materials science, bioelectronics, neuromorphic sensing, and embodied intelligence. The point is not to assign researchers to isolated categories, but to make the different research traditions and their points of intersection visible.

These communities don't necessarily disagree about the value of neuromorphic research. Often, they approach different problems with different assumptions about what computation should look like, what constitutes useful progress, and which physical or mathematical tools are appropriate.[^yik2025]

> When people call neuromorphics a "niche field," they are usually looking at only one of these islands, most often the silicon-native one, and missing that the label spans an archipelago of independently converging sciences, each with its own community, tools, and open questions.

The islands are not entirely separate. Several research areas already act as bridges between them:

- **Physical reservoir computing** connects computational paradigms such as reservoir computing with nonlinear dynamics, materials science, and unconventional hardware.[^tanaka2019]
- **Embodied neuromorphic systems** connect event-based sensing, neural computation, robotics, and control theory.
- **Biohybrid systems** bring together electronics, materials science, neuroscience, and biological computing.
- **Neuromorphic learning hardware** connects theories of synaptic plasticity and local learning with device physics, circuit design, and machine-learning algorithms.

These examples matter because the communities are partially disconnected, not isolated. There are already shared problems, methods, and collaborators; making those connections easier to discover is part of the opportunity. The separation between communities is not permanent, nor is it something that needs to be preserved. A materials researcher developing a new device may find an application through collaboration with a computational neuroscientist. A robotics researcher may benefit from event-based sensors developed by another community. Theoretical advances in learning and inference may also influence how physical neuromorphic systems are designed.[^kudithipudi2025]

This is one of the things Open Neuromorphic aims to support: creating connections between these different research communities, making their work more visible to one another, and providing opportunities for collaboration, knowledge sharing, and the exchange of ideas across disciplines. Neuromorphic research may have emerged from many different directions, but its future can benefit from bringing those directions together.

## How This Article Fits the Open Neuromorphic Taxonomy {#series-context}

This article is part 1 of a three-part series supporting the Open Neuromorphic content taxonomy initiative, tracked in [issue #154](https://github.com/open-neuromorphic/communications/issues/154):

1. **Fields of study** (this article) maps the disciplines and research areas that constitute neuromorphics.
2. **Fields of application** maps where neuromorphic systems are used and why.
3. A third article connects the two into a single taxonomy used to classify Open Neuromorphic content.

The initiative's working dimensions are Expertise, Application, and Openness & Availability. This article supplies the vocabulary for **Expertise**; the fields-of-application article supplies **Application**. **Openness & Availability** (for example open hardware, proprietary IP, commercially available, or research prototype) describes individual hardware and software entries rather than fields of study, and is outside the scope of this vocabulary.

The Expertise examples in the initiative (Digital Hardware, Analog/Mixed-Signal, Spiking Neural Networks, Compilers) correspond most closely to [digital-event-driven-processors](#digital-event-driven-processors), [analog-mixed-signal-vlsi](#analog-mixed-signal-vlsi), [spiking-neural-networks](#spiking-neural-networks), and [software-compilers-benchmarking](#software-compilers-benchmarking). They sit at different layers: two hardware design traditions, a computational paradigm, and tooling. That is why every area here carries a Type, so that tagging interfaces can group Expertise tags by type instead of presenting one flat list.

### Fields and Applications {#fields-vs-applications}

Some topics are both. Robotics, neural interfaces, and event-based sensing are research areas in this article and deployment contexts in the applications article. To avoid double-tagging, the series uses one rule: a **field or research area** is a body of knowledge or research community with its own methods and open questions, while an **application** is a context in which neuromorphic systems are deployed or evaluated. A piece of content about a new event-based vision sensor design is tagged with the area `event-based-sensing`; if it targets a drone, it also receives the relevant application tag. The two tags answer different questions.

## Scope, Limitations and Open Questions {#open-questions}

This is a living vocabulary. The following items are known gaps or unresolved design questions, listed so that contributors can respond to them directly.

- **A fourth facet.** Five areas are marked *cross-cutting* because they describe a system's role or layer in the stack rather than a principle, substrate, or biological relationship: [software-compilers-benchmarking](#software-compilers-benchmarking), [event-based-sensing](#event-based-sensing), [embodied-neuromorphic-systems](#embodied-neuromorphic-systems), [neuromorphic-control-systems](#neuromorphic-control-systems), and [neuromorphic-bioelectronics](#neuromorphic-bioelectronics). A stack-layer facet (for example device, circuit, architecture, toolchain, algorithm) is one candidate resolution.
- **Candidate Primary Fields.** Chemistry (central to organic, ionic, and memristive materials) and biomedical engineering (central to neural interfaces) both contribute substantially and currently sit inside other pillars or outside the list.
- **Candidate research area.** Large-scale neural simulation and brain emulation. Neuromorphic hardware has been built partly to model large-scale neural systems,[^indiveri2011] but the topic is currently only implicit in Group B and in computational neuroscience.
- **Facet value lists.** Controlled lists for computational principle and physical substrate have not yet been defined.
- **Biological relationship.** Whether `integrated` should remain a value of this facet or be derived from the substrate (see the tagging note above).
- **Citation coverage.** Neuromorphic control systems and neuromorphic bioelectronics have no dedicated review reference. Event-based sensing cites a vision survey only, so auditory and tactile sensing need coverage. Most Primary Fields entries carry no reference.
- **Evolving areas.** Many entries in Groups C and D are emerging research directions, and their classification may change as they mature.

### Proposing Changes {#proposing-changes}

Corrections, additions, and objections are welcome in [issue #154](https://github.com/open-neuromorphic/communications/issues/154) or in the `#onm-tech-contributors` channel on the Open Neuromorphic Discord. A useful proposal for a new area includes a label, a one-to-two sentence definition, a suggested Type, Facet, and Primary Fields, the specific condition under which it counts as neuromorphic (see the [relevance test](#relevance-test)), and at least one review or survey reference.

## Versioning and Stable Identifiers {#versioning}

### Stable Identifiers {#stable-identifiers}

Every Primary Field, Research Area, Group, Facet, and Convergence on this page has an identifier in lowercase ASCII with hyphens, used as its heading anchor (with the prefixes `group-`, `facet-`, and `convergence-` for those layers). In machine-readable exports, identifiers are qualified by layer, for example `field/neuroscience-biology`, `area/predictive-coding`, and `facet/physical-substrate`. The rules are:

- An identifier is never reused for a different concept.
- Renaming a label does not change its identifier.
- When an entry is merged or split, the old identifier is kept as a deprecated alias that points to its successor or successors. Entries are deprecated, never deleted.
- Additions and changes follow the process in [Proposing Changes](#proposing-changes) and are recorded in the change log.

### Change Log {#change-log}

| Version | Date | Changes |
|---|---|---|
| 1.0 | 2026-12-10 | First structured release. Adds stable identifiers, the layer model, the Neuromorphic Relevance Test, per-area Type, Facet, and Primary Field attributes, the boundary-case table, the vocabulary index, open questions, and seven references. Renames the Part 2 group headings from "Convergences" to "Areas" so that "convergence" refers only to community clusters. |
| unversioned | 2026-12-09 | Initial publication. |

### Citing This Document {#citing}

Riddiough, J. (2026). *The Fields of Study That Constitute Neuromorphics* (version 1.0; The Open Neuromorphic Taxonomy, part 1). Open Neuromorphic, open-neuromorphic.org.

When citing a specific term, cite the version and the layer-qualified identifier, for example "area/reservoir-computing, v1.0."

## Appendix: Vocabulary Index {#vocabulary-index}

The index below lists every identifier in version 1.0. It mirrors the metadata on each entry above.

### Primary Fields (`field/`) {#index-fields}

| ID | Label | Short name |
|---|---|---|
| `neuroscience-biology` | Neuroscience & Biology | Neuroscience |
| `electrical-computer-engineering` | Electrical & Computer Engineering | Engineering (ECE) |
| `computing-ai` | Computing & Artificial Intelligence | Computing & AI |
| `physics-materials-science` | Physics & Materials Science | Physics & Materials |
| `mathematics-statistics-control` | Mathematics, Statistics & Control Theory | Mathematics & Control |
| `cognitive-science-psychology` | Cognitive Science & Psychology | Cognitive Science |
| `sensing-sensor-systems` | Sensing & Sensor Systems | Sensing |

### Groups (`group/`) {#index-groups}

| ID | Label |
|---|---|
| `theoretical-algorithmic` | A. Theoretical & Algorithmic Areas |
| `silicon-event-embodied` | B. Silicon-Native, Event-Based & Embodied Areas |
| `physical-substrates` | C. Alternative Physical Substrates and Unconventional Computing |
| `bio-interface` | D. Bio-Interface & Wetware Areas |

### Research Areas (`area/`) {#index-areas}

| ID | Label | Group | Type | Primary facet |
|---|---|---|---|---|
| `predictive-coding` | Predictive Coding / Predictive Processing | A | Computational paradigm | Computational principle |
| `free-energy-active-inference` | The Free Energy Principle and Active Inference | A | Computational paradigm | Computational principle |
| `spiking-neural-networks` | Spiking Neural Networks (SNNs) & Temporal Coding | A | Computational paradigm | Computational principle |
| `vsa-hdc` | Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC) | A | Computational paradigm | Computational principle |
| `reservoir-computing` | Reservoir Computing (Echo State Networks & Liquid State Machines) | A | Computational paradigm | Computational principle |
| `neural-dynamics-oscillatory-computing` | Neural Dynamics & Oscillatory Computing | A | Computational paradigm | Computational principle |
| `neuromorphic-memory-associative-computing` | Neuromorphic Memory & Associative Computing | A | Computational paradigm | Computational principle |
| `local-learning-rules` | Neuro-Inspired Learning & Local Learning Rules | A | Computational paradigm | Computational principle |
| `continual-lifelong-learning` | Continual & Lifelong Learning | A | Computational paradigm | Computational principle |
| `neural-cellular-automata` | Neural Cellular Automata (NCA) & Morphogenetic Computing | A | Computational paradigm | Computational principle |
| `stochastic-noise-driven-computing` | Stochastic & Noise-Driven Computing | A | Computational paradigm | Computational principle |
| `neuromorphic-control-systems` | Neuromorphic Control Systems | A | System-level approach | Cross-cutting (system layer) |
| `analog-mixed-signal-vlsi` | Analog & Mixed-Signal Neuromorphic VLSI | B | Hardware design tradition | Physical substrate (CMOS silicon, analog/mixed-signal) |
| `digital-event-driven-processors` | Digital & Event-Driven Spiking Processors | B | Hardware design tradition | Physical substrate (CMOS silicon, digital) |
| `software-compilers-benchmarking` | Neuromorphic Software, Compilers & Benchmarking | B | Tooling & methodology | Cross-cutting (system layer) |
| `event-based-sensing` | Event-Based Sensing | B | System-level approach | Cross-cutting (system layer) |
| `embodied-neuromorphic-systems` | Embodied Neuromorphic Systems & Robotics | B | System-level approach | Cross-cutting (system layer) |
| `neuromorphic-photonics` | Neuromorphic Photonics (Optical Neural Networks) | C | Physical substrate | Physical substrate |
| `neuromorphic-spintronics` | Neuromorphic Spintronics & Nanomagnetism | C | Physical substrate | Physical substrate |
| `neuromemristive-nvm-devices` | Neuromemristive & Emerging NVM Devices | C | Physical substrate | Physical substrate |
| `in-materio-nanowire-computing` | In-Materio / Nanowire Network Computing | C | Physical substrate | Physical substrate |
| `organic-ionic-neuromorphics` | Organic & Ionic Neuromorphics | C | Physical substrate | Physical substrate |
| `quantum-superconducting-neuromorphics` | Quantum & Superconducting Neuromorphics | C | Physical substrate | Physical substrate |
| `physical-ising-machines` | Physical Ising Machines & Neuromorphic Optimization | C | Physical substrate | Physical substrate |
| `mechanical-wave-computing` | Mechanical & Mechanical-Wave Computing | C | Physical substrate | Physical substrate |
| `biohybrid-spiking-circuits` | Biohybrid Spiking Circuits | D | Biological interface | Biological relationship (biologically integrated) |
| `neuromorphic-bioelectronics` | Neuromorphic Bioelectronics & Neural Interfaces | D | Biological interface | Cross-cutting (system layer) |
| `organoid-intelligence` | Organoid Intelligence / Biological Computing | D | Biological interface | Biological relationship (biologically integrated) |

### Facets (`facet/`) {#index-facets}

| ID | Label | Values |
|---|---|---|
| `computational-principle` | Computational Principles | Open list (working values above) |
| `physical-substrate` | Physical Substrate | Open list (working values above) |
| `biological-relationship` | Biological Relationship | `inspired`, `functional-emulation`, `biophysical-emulation`, `integrated` |

### Convergences (`convergence/`) {#index-convergences}

| ID | Label |
|---|---|
| `bottom-up-physics` | The Bottom-Up Physics Convergence |
| `ultrafast-optical` | The Ultrafast Optical Convergence |
| `spiking-ml-neuroai` | The Spiking ML & NeuroAI Convergence |
| `top-down-cognitive` | The Top-Down Cognitive Convergence |
| `silicon-native` | The Silicon-Native Convergence |
| `biohybrid` | The Biohybrid Convergence |

## Development Note {#development-note}

This article was developed with support from AI tools for research organization, synthesis, and editorial refinement. Its framework draws on approximately three years (as of December 2026) of exploring neuromorphic research, developing the Open Neuromorphic community, and listening to researchers and practitioners across the field. The organizing approach is also informed by the author's background in data and information architecture.

## Selected References {#references}

[^bartolozzi2022]: Bartolozzi, C., Indiveri, G. & Donati, E. "Embodied neuromorphic intelligence." *Nature Communications* 13, 1024 (2022). [doi:10.1038/s41467-022-28487-2](https://doi.org/10.1038/s41467-022-28487-2)

[^christensen2022]: Christensen, D. V. et al. "2022 roadmap on neuromorphic computing and engineering." *Neuromorphic Computing and Engineering* 2, 022501 (2022). [doi:10.1088/2634-4386/ac4a83](https://doi.org/10.1088/2634-4386/ac4a83)

[^gallego2022]: Gallego, G. et al. "Event-based vision: a survey." *IEEE Transactions on Pattern Analysis and Machine Intelligence* 44(1), 154–180 (2022). [doi:10.1109/TPAMI.2020.3008413](https://doi.org/10.1109/TPAMI.2020.3008413) (open preprint: [arXiv:1904.08405](https://arxiv.org/abs/1904.08405))

[^gershman2019]: Gershman, S. J. "What does the free energy principle tell us about the brain?" *Neurons, Behavior, Data Analysis, and Theory* 2(3), 1–10 (2019). [doi:10.51628/001c.10839](https://doi.org/10.51628/001c.10839) (preprint: [arXiv:1901.07945](https://arxiv.org/abs/1901.07945))

[^huang2022]: Huang, C. et al. "Prospects and applications of photonic neural networks." *Advances in Physics: X* 7(1), 1981155 (2022). [doi:10.1080/23746149.2021.1981155](https://doi.org/10.1080/23746149.2021.1981155)

[^indiveri2011]: Indiveri, G. et al. "Neuromorphic silicon neuron circuits." *Frontiers in Neuroscience* 5, 73 (2011). [doi:10.3389/fnins.2011.00073](https://doi.org/10.3389/fnins.2011.00073)

[^jaeger2023]: Jaeger, H., Noheda, B. & van der Wiel, W. G. "Toward a formal theory for computing machines made out of whatever physics offers." *Nature Communications* 14, 4911 (2023). [doi:10.1038/s41467-023-40533-1](https://doi.org/10.1038/s41467-023-40533-1)

[^ji2025]: Ji, J., Gao, D., Wu, H.-Y. et al. "Single-transistor organic electrochemical neurons." *Nature Communications* 16, 4334 (2025). [doi:10.1038/s41467-025-59587-4](https://doi.org/10.1038/s41467-025-59587-4)

[^kleyko2022]: Kleyko, D. et al. "Vector symbolic architectures as a computing framework for emerging hardware." *Proceedings of the IEEE* 110(10), 1538–1571 (2022). [doi:10.1109/JPROC.2022.3209104](https://doi.org/10.1109/JPROC.2022.3209104) (open preprint: [arXiv:2106.05268](https://arxiv.org/abs/2106.05268))

[^kudithipudi2022]: Kudithipudi, D. et al. "Biological underpinnings for lifelong learning machines." *Nature Machine Intelligence* 4, 196–210 (2022). [doi:10.1038/s42256-022-00452-0](https://doi.org/10.1038/s42256-022-00452-0)

[^kudithipudi2025]: Kudithipudi, D. et al. "Neuromorphic computing at scale." *Nature* 637, 801–812 (2025). [doi:10.1038/s41586-024-08253-8](https://doi.org/10.1038/s41586-024-08253-8)

[^kuncic2021]: Kuncic, Z. & Nakayama, T. "Neuromorphic nanowire networks: principles, progress and future prospects for neuro-inspired information processing." *Advances in Physics: X* 6(1), 1894234 (2021). [doi:10.1080/23746149.2021.1894234](https://doi.org/10.1080/23746149.2021.1894234)

[^laydevant2024]: Laydevant, J., Marković, D. & Grollier, J. "Training an Ising machine with equilibrium propagation." *Nature Communications* 15, 3671 (2024). [doi:10.1038/s41467-024-46879-4](https://doi.org/10.1038/s41467-024-46879-4)

[^marrows2024]: Marrows, C. H., Barker, J., Moore, T. A. & Moorsom, T. "Neuromorphic computing with spintronics." *npj Spintronics* 2, 12 (2024). [doi:10.1038/s44306-024-00019-2](https://doi.org/10.1038/s44306-024-00019-2)

[^mead1990]: Mead, C. "Neuromorphic electronic systems." *Proceedings of the IEEE* 78(10), 1629–1636 (1990). [doi:10.1109/5.58356](https://doi.org/10.1109/5.58356)

[^mehonic2020]: Mehonic, A. et al. "Memristors—From In-Memory Computing, Deep Learning Acceleration, and Spiking Neural Networks to the Future of Neuromorphic and Bio-Inspired Computing." *Advanced Intelligent Systems* 2(11), 2000085 (2020). [doi:10.1002/aisy.202000085](https://doi.org/10.1002/aisy.202000085)

[^misra2023]: Misra, S. et al. "Probabilistic neural computing with stochastic devices." *Advanced Materials* 35(37), 2204569 (2023). [doi:10.1002/adma.202204569](https://doi.org/10.1002/adma.202204569)

[^mordvintsev2020]: Mordvintsev, A., Randazzo, E., Niklasson, E. & Levin, M. "Growing neural cellular automata." *Distill* 5(2), e23 (2020). [doi:10.23915/distill.00023](https://doi.org/10.23915/distill.00023)

[^neftci2019]: Neftci, E. O., Mostafa, H. & Zenke, F. "Surrogate gradient learning in spiking neural networks: bringing the power of gradient-based optimization to spiking neural networks." *IEEE Signal Processing Magazine* 36(6), 51–63 (2019). [doi:10.1109/MSP.2019.2931595](https://doi.org/10.1109/MSP.2019.2931595) (open preprint: [arXiv:1901.09948](https://arxiv.org/abs/1901.09948))

[^pfeiffer2018]: Pfeiffer, M. & Pfeil, T. "Deep learning with spiking neurons: opportunities and challenges." *Frontiers in Neuroscience* 12, 774 (2018). [doi:10.3389/fnins.2018.00774](https://doi.org/10.3389/fnins.2018.00774)

[^schneider2022]: Schneider, M. et al. "SuperMind: a survey of the potential of superconducting electronics for neuromorphic computing." *Superconductor Science and Technology* 35, 053001 (2022). [doi:10.1088/1361-6668/ac4cd2](https://doi.org/10.1088/1361-6668/ac4cd2)

[^serb2020]: Serb, A. et al. "Memristive synapses connect brain and silicon spiking neurons." *Scientific Reports* 10, 2590 (2020). [doi:10.1038/s41598-020-58831-9](https://doi.org/10.1038/s41598-020-58831-9)

[^smirnova2023]: Smirnova, L. et al. "Organoid intelligence (OI): the new frontier in biocomputing and intelligence-in-a-dish." *Frontiers in Science* 1, 1017235 (2023). [doi:10.3389/fsci.2023.1017235](https://doi.org/10.3389/fsci.2023.1017235)

[^song2024]: Song, Y., Millidge, B., Salvatori, T., Lukasiewicz, T., Xu, Z. & Bogacz, R. "Inferring neural activity before plasticity as a foundation for learning beyond backpropagation." *Nature Neuroscience* 27, 348–358 (2024). [doi:10.1038/s41593-023-01514-1](https://doi.org/10.1038/s41593-023-01514-1)

[^stern2023]: Stern, M. & Murugan, A. "Learning without neurons in physical systems." *Annual Review of Condensed Matter Physics* 14, 417–441 (2023). [doi:10.1146/annurev-conmatphys-040821-113439](https://doi.org/10.1146/annurev-conmatphys-040821-113439)

[^tanaka2019]: Tanaka, G. et al. "Recent advances in physical reservoir computing: a review." *Neural Networks* 115, 100–123 (2019). [doi:10.1016/j.neunet.2019.03.005](https://doi.org/10.1016/j.neunet.2019.03.005)

[^todri2024]: Todri-Sanial, A., Delacour, C., Abernot, M. & Sabo, F. "Computing with oscillators from theoretical underpinnings to applications and demonstrators." *npj Unconventional Computing* 1, 14 (2024). [doi:10.1038/s44335-024-00015-z](https://doi.org/10.1038/s44335-024-00015-z)

[^yik2025]: Yik, J. et al. "The NeuroBench framework for benchmarking neuromorphic computing algorithms and systems." *Nature Communications* 16, 1545 (2025). [doi:10.1038/s41467-025-56739-4](https://doi.org/10.1038/s41467-025-56739-4)

[^zador2023]: Zador, A. et al. "Catalyzing next-generation Artificial Intelligence through NeuroAI." *Nature Communications* 14, 1597 (2023). [doi:10.1038/s41467-023-37180-x](https://doi.org/10.1038/s41467-023-37180-x)

[^zenke2021]: Zenke, F. & Neftci, E. O. "Brain-inspired learning on neuromorphic substrates." *Proceedings of the IEEE* 109(5), 935–950 (2021). [arXiv:2010.11931](https://arxiv.org/abs/2010.11931)
