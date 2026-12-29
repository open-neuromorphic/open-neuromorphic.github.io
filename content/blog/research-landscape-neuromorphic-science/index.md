---
title: "The Research Landscape of Neuromorphic Science"
date: 2026-12-23
description: "Neuromorphic science spans independent disciplines, from spintronics and event-based sensing to predictive processing and biohybrid computing. Here's a map of the research landscape and the connections between its communities."
tags: []
image: fields-of-neuromorphics.png
draft: false
author:
  - "justin-riddiough"
showTableOfContents: true
---

Ask ten people in the neuromorphic community what field they work in, and you may get ten different answers, from computational neuroscience and analog VLSI design to condensed matter physics, dynamical systems theory, and robotics. All of them are correct. The range comes from how [neuromorphic computing](/neuromorphic-computing/) formed. Disciplines that developed independently, and still keep their own research questions, methodologies, and technical traditions, each found their way to brain-inspired computing along a different path.[^christensen2022]

> Neuromorphic research is not a single discipline that gradually expanded. It is a meeting point between disciplines that arrived at related questions from different directions. Understanding the field means understanding those different starting points, and the connections that have emerged between them.

A condensed-matter physicist studying skyrmions for computation, a cognitive scientist developing predictive-processing models, and a circuit designer building event-based vision sensors may all contribute to the broader neuromorphic research landscape, even though their day-to-day research barely overlaps.

Understanding why means separating two layers. The **Primary Fields** are the broad foundational knowledge domains that neuromorphic research draws its methods and concepts from. The second layer maps the **research areas, computational paradigms, technological approaches, and emerging communities** that develop where those domains meet. These are not all the same kind of category: some describe ways of computing, others describe physical implementations, and still others describe specialized research communities. The distinction is useful for organizing the landscape, not for imposing a single academic hierarchy.

> **Put this landscape into practice with Open Neuromorphic:** Explore how these seven pillars and convergences feed into shared ontology work, open FPGA and hardware showcases, and daily open-license paper discovery at **[Open Neuromorphic Research (ONR)](/neuromorphic-computing/research/)**, see active standards and open tickets in **[Active Workstreams](/neuromorphic-computing/research/#active-workstreams)**, pitch a cross-disciplinary idea at **[Collaborate & Pitch](/neuromorphic-computing/research/collaborate/)**, or browse our **[Neuromorphic Computing Hub](/neuromorphic-computing/)**.

## Part 1: Primary Fields (The Foundational Pillars)

These are the foundational knowledge domains that neuromorphic research draws upon. Most predate neuromorphic engineering by decades or centuries and continue to exist independently, with their own research communities, methodologies, and open questions.

- **Neuroscience & Biology** (Neurobiology, Computational Neuroscience, Systems & Sensory Neuroscience). Supplies the biological blueprints: spiking dynamics, synaptic plasticity, cortical hierarchy, and the structure of sensory organs.

- **Electrical & Computer Engineering** (Analog/Mixed-Signal VLSI, Asynchronous Digital Architecture, In-Memory Computing). Supplies circuit topologies, non-von Neumann architectures, hardware design, and the engineering principles needed to translate neural computation into physical systems.

- **Computing & Artificial Intelligence** (Machine Learning, Computer Architecture, Compilers/EDA, NeuroAI). Supplies algorithms, software toolchains, hardware-software co-design, and learning theory.[^zador2023]

- **Physics & Materials Science** (Condensed Matter, Device Physics, Nanotechnology, Optics, Mechanics & Metamaterials). Supplies the physical phenomena (resistance switching, magnetism, ionic transport, light interference, superconductivity, elastic waves, and nonlinear material dynamics) used to emulate or implement neural computation natively in matter.[^jaeger2023][^ji2025][^schneider2022]

- **Mathematics, Statistics & Control Theory** (Dynamical Systems, Information Theory, Bayesian Probability, Statistical Learning, Signal Processing). Supplies the formal language for continuous-time systems, noise, optimization, inference, uncertainty, and closed-loop feedback.

- **Cognitive Science & Psychology** (Computational Cognition, Perception, Embodied Cognition). Supplies higher-level theories of how intelligence, attention, memory, perception, and action emerge in biological agents.

- **Sensing & Sensor Systems** (Sensor Physics, Transduction, Information-Theoretic Encoding). Supplies the theory of what a sensor should encode and why, and the physics of how physical signals are transduced into measurable outputs, often electrical.

> **A note on these seven pillars.**
>
> They are not cleanly separable or intended to represent seven equivalent academic disciplines. Neuroscience and Cognitive Science overlap heavily, because the line between "how the brain implements X" and "what computation X performs" is a matter of level of description, not a hard boundary.
>
> Sensing & Sensor Systems is included as a distinct pillar because neuromorphic sensing combines sensor physics, transduction, and information-theoretic encoding with biological sensory principles across vision, audition, and touch. It overlaps with Electrical Engineering (transduction circuitry), Physics (device-level sensing phenomena), and Mathematics (signal processing) without reducing to any one of them.
>
> Other disciplines, including chemistry and robotics, contribute significantly as well. The seven pillars are a practical way to organize the foundational knowledge domains, not an exhaustive list of every discipline involved.
>
> That overlap reflects how research fields actually interbreed. Forcing these relationships into artificial separations would obscure them.

{{< image
src="two-layer-neuromorphic-landscape.png"
alt="Diagram showing seven overlapping foundational primary fields on the left converging into four specialized neuromorphic research areas on the right: theoretical and algorithmic, engineered systems and sensing, alternative physical substrates, and bio-interface and wetware."
caption="Rather than branching out from a single parent discipline, neuromorphic research areas form where independent foundational domains intersect—and individual projects often span multiple Layer 2 groups."
position="center"
size="1024x"
zoomable="true"
>}}

## Part 2: Research Areas and Specialized Convergences

This section maps the research areas, computational paradigms, technological approaches, and emerging communities where those foundational domains meet. Individual projects frequently span several groupings, and for most of these fields, the neuromorphic overlap is only a subset of the broader work being done. What is mapped here is specifically the part of each area that engages with neural systems—whether through computational principles, architectures, or physical mechanisms.

### A. Theoretical & Algorithmic Convergences

How computation and learning should work mathematically, often independent of any specific hardware.

- **Predictive Coding / Predictive Processing:** Frameworks in which hierarchical systems use predictions and prediction errors to guide perception and learning. Many formulations explore how these processes can emerge through local, decentralized computations rather than relying exclusively on globally coordinated error backpropagation. This makes them particularly interesting for neuromorphic architectures, where local computation and communication are important design principles.[^ndri2026]

- **The Free Energy Principle and Active Inference:** The Free Energy Principle provides a broader theoretical framework for understanding perception, learning, and action in terms of inference. Active inference is commonly formulated as a process theory within this framework, applying it to decision-making and motor control.[^lageman2026]

  > The Free Energy Principle is a broader and more contested framework than predictive coding, not a settled consensus theory of the cortex. Within the FEP literature, predictive coding is often treated as one process theory, and not all predictive-coding researchers accept the framework's stronger claims. Treating the two as synonymous understates real disagreement within computational neuroscience.[^gershman2019]

- **Spiking Neural Networks (SNNs) & Temporal Coding:** Computational models built around discrete neuronal events, spike timing, and the dynamics of interacting neurons. SNNs represent a class of neural-inspired computational models, while temporal coding describes how information is encoded through the timing and relationships between events. The two are closely related, but not synonymous: not every SNN relies on precise spike timing as its primary representational mechanism.

  SNNs are rooted in models of spiking neurons, but implementations need not reproduce biological mechanisms faithfully.[^pfeiffer2018] Their temporal and event-driven properties make them a natural fit for neuromorphic hardware.

- **Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC):** A computing framework built on high-dimensional distributed representations, originating at the intersection of symbolic AI and connectionism rather than from biological spiking models directly.

  VSA/HDC can be implemented on neuromorphic hardware, but also on in-memory computing architectures or FPGAs.[^kleyko2022] It is a computational framework that can target neuromorphic hardware, not a field originating specifically in neuromorphic engineering or spiking biology.

  > VSA/HDC is different from SNNs, despite a surface similarity: both work with distributed, high-dimensional representations. Mainstream HDC commonly uses dense binary, bipolar, or other high-dimensional vectors, while sparsity and event-driven communication are defining characteristics of many spiking systems. Sparse VSA variants exist and fit spiking hardware well, but they are not representative of all HDC approaches.

- **Reservoir Computing (Echo State Networks & Liquid State Machines):** A computational paradigm that exploits the nonlinear dynamics of a recurrent system to transform temporal inputs into useful representations. In conventional reservoir computing, the internal dynamics are typically fixed or untrained, while a readout layer is trained to extract task-relevant information. Implementations range from software and digital circuits to photonic, spintronic, and other physical reservoirs.[^christensen2022]

- **Neural Dynamics & Oscillatory Computing:** Studies how neural-like computation can emerge from the dynamics of interacting units, including oscillation, synchronization, phase relationships, and coupled nonlinear systems. Oscillatory neural networks can use phase and collective dynamics for tasks such as pattern retrieval, classification, and optimization. This area connects theoretical neuroscience and dynamical-systems theory with circuit design and physical substrates, including CMOS and spintronic oscillators.[^todri2024]

- **Neuromorphic Memory & Associative Computing:** Explores memory as a distributed, dynamic process rather than only as passive storage separated from computation. Relevant approaches include attractor networks, associative memory, recurrent neural dynamics, and device-level implementations in which physical states store and transform information. This area overlaps with reservoir computing, local learning, and emerging non-volatile memory devices.[^mehonic2020]

- **Neuro-Inspired Learning & Local Learning Rules:** Learning mechanisms inspired by biological plasticity, including spike-timing-dependent plasticity (STDP), Hebbian learning, homeostatic plasticity, and other local adaptation rules. These approaches are particularly relevant to neuromorphic systems because they can reduce reliance on globally coordinated training procedures and support online adaptation. Related research also explores alternative credit-assignment mechanisms inspired by cortical learning, such as prospective configuration.[^song2024]

- **Continual & Lifelong Learning:** Approaches that allow systems to acquire new information and adapt over time without catastrophically forgetting previously learned information. This is a broad machine-learning research area, and its neuromorphic relevance comes from its intersection with synaptic plasticity, local learning, adaptive hardware, and the broader challenge of building systems that learn continuously rather than through isolated training cycles.

- **Neural Cellular Automata (NCA) & Morphogenetic Computing:** Grid-based, strictly local neighbor-to-neighbor update rules inspired by cellular self-organization and developmental biology. These systems explore how complex patterns and behaviors can emerge from simple local interactions.[^mordvintsev2020] Their relationship to neuromorphic computing is adjacent rather than direct: their relevance lies in local, distributed updating and self-organization, not necessarily in modeling biological neural systems.

- **Stochastic & Noise-Driven Computing:** Treats thermal, electrical, or quantum noise not simply as an error to suppress but as a potential computational resource for probabilistic sampling, optimization, and escaping local minima. This connects naturally to biological neural systems, where stochastic behavior can play a functional role, and to physical devices whose inherent randomness can be incorporated into computation.[^misra2023]

- **Neuromorphic Control Systems:** Applies neural dynamics, adaptive learning, and event-driven computation to control problems. This includes biologically inspired motor control, nonlinear dynamical systems, and real-time feedback mechanisms that connect perception and action.

{{< image
src="theoretical-algorithmic-paradigms.png"
alt="Six-panel schematic comparing theoretical and algorithmic motifs: predictive coding nested inside the Free Energy Principle and active inference, sparse temporal spike trains in spiking neural networks, high-dimensional distributed vectors in VSA and HDC, reservoir computing, oscillatory synchronization and local STDP plasticity, and cellular automata with noise-driven stochastic search."
caption="These paradigms share biological or dynamical inspiration, yet rely on distinct representations and update rules—from sparse spike timing and local plasticity to high-dimensional distributed vectors and noise-assisted search."
position="center"
size="1024x"
zoomable="true"
>}}

### B. Engineered Systems, Event-Based Sensing & Embodied Architectures

Research traditions centered on engineered neuromorphic systems, including silicon implementations, event-driven sensing, software infrastructure, and embodied architectures. These areas frequently intersect, although none is restricted to a single hardware substrate.

- **Analog & Mixed-Signal Neuromorphic VLSI:** Circuits that exploit transistor behavior to implement neuron and synapse dynamics in continuous time, often operating in the subthreshold regime to achieve low-power computation. This is the lineage Carver Mead started in the 1980s, and the one the term "neuromorphic" was originally coined for.[^christensen2022]

- **Digital & Event-Driven Spiking Processors:** Digital neuromorphic processors and many-core platforms that implement spiking neurons numerically in logic and typically communicate spikes as event-driven packets.[^kudithipudi2025] Some use asynchronous communication, while others use clocked or time-multiplexed execution. They carry on the event-driven, non-von Neumann spirit of Mead's program more than its analog physics.

- **Neuromorphic Software, Toolchains & Benchmarking:** Software frameworks, simulators, and hardware-software co-design approaches support the development, training, simulation, and deployment of spiking and event-driven models across programmable neuromorphic platforms.[^farsa2026] Standardized benchmarking frameworks provide shared methods for evaluating algorithms and systems consistently across platforms.[^yik2025]

- **Event-Based Sensing:** Dynamic vision sensors, silicon cochleas, and tactile sensors that report changes in their environment as sparse events rather than dense frames or fixed-rate samples.[^gallego2022][^bartolozzi2022] These systems draw on biological sensory coding, particularly the way biological systems respond to changes and relevant information rather than continuously transmitting complete measurements. The resulting systems are inspired by biological sensory mechanisms without necessarily reproducing them exactly.

- **Embodied Neuromorphic Systems & Robotics:** Embodied systems combining event-driven sensing, neural computation, and closed-loop control to interact with their environments.[^bartolozzi2022] While event cameras and silicon processors are prominent here, embodied approaches also bridge cognitive and control theory as well as emerging soft or biohybrid substrates, and need not take the form of conventional robots.

{{< image
src="event-sensing-to-embodied-action.png"
alt="Systems diagram contrasting a conventional frame- and clock-driven pipeline against a closed-loop neuromorphic stack: sparse event-based sensing feeding into parallel analog mixed-signal VLSI and digital spiking processors supported by software toolchains and NeuroBench, driving embodied motor control in the physical environment."
caption="Instead of sampling fixed-rate frames for batch processing, an embodied neuromorphic loop couples change-driven sensing directly to continuous-time or event-packet hardware and closed-loop motor control."
position="center"
size="1024x"
zoomable="true"
>}}

### C. Alternative Physical Substrates and Unconventional Computing

Grouped together here are physical substrates, device technologies, and physics-driven computational approaches that use material properties and physical processes to implement or support neural-like computation, learning, memory, and information processing.

- **Photonic Neural Networks & Neuromorphic Photonics:** Photonic neural networks use lasers, waveguides, and integrated photonic circuits to implement neural-network operations, offering high bandwidth, parallelism, and potentially lower energy costs for particular computational operations.[^huang2022] Neuromorphic photonics, as one recent review frames it, begins where the hardware itself supplies neural-like behavior, such as nonlinear activation, temporal dynamics, memory, or adaptive connectivity, instead of leaving all of it to an external digital controller. The boundary is graded rather than sharp, and both sit within the broader field of optical computing, which uses light to speed up operations such as matrix multiplication or Fourier transforms with no requirement that the hardware behave like neurons.[^bile2026] Practical considerations include optical-to-electrical conversion, laser sources, and control electronics. The strongest connections to neuromorphic research are found in systems that use neural-inspired network architectures, dynamical reservoirs, or event-driven processing.

- **Neuromorphic Spintronics & Nanomagnetism:** Harnesses electron spin, magnetic tunnel junctions, and nonlinear magnetic dynamics, including skyrmions and hysteresis, for non-volatile, stochastic, and in-memory computing. Spintronic devices can implement artificial synapses, neurons, and neural networks, and are particularly interesting for physical reservoir computing.[^marrows2024]

- **Neuromemristive & Emerging NVM Devices:** Uses memristors, phase-change memory, and ferroelectric FETs to store synaptic weights in tunable physical states, including conductance, resistance, and polarization states.[^mehonic2020] Volatile threshold-switching materials such as Mott insulators are also being explored for neuron-like functions, generating spikes and oscillations from their own device dynamics.

- **In-Materio / Nanowire Network Computing:** Uses self-assembled physical meshes, such as silver nanowire networks and atomic switches, as physical reservoirs where structure and computation are inseparable.[^kuncic2021] Their collective electrical dynamics can perform useful transformations on input signals without requiring every computational operation to be explicitly programmed.

- **Organic & Ionic Neuromorphics:** Uses soft conductive polymers and electrochemical ion migration to build flexible, low-voltage artificial synapses and neurons. Devices such as organic electrochemical transistors couple ionic and electronic transport, creating dynamics that can reproduce aspects of biological synaptic and neuronal behavior. Their flexibility, biocompatibility, and potential for integration with sensing and living systems make them particularly interesting for bioelectronic applications.[^ji2025]

- **Quantum & Superconducting Neuromorphics:** Two related but distinct emerging research directions. Quantum approaches explore how quantum hardware might implement neural-network computation. These include parametrized quantum circuits trained with neural-network-inspired algorithms (often in hybrid quantum-classical schemes) and analog quantum systems—such as quantum annealers and quantum reservoirs built from assemblies of coupled quantum oscillators—that compute through their physical dynamics.[^markovic2020][^dudas2023] Superconducting approaches use Josephson junctions and single-flux-quantum circuits to implement spiking neurons and synapses. They rely on superconducting phenomena and Josephson-junction physics at the device level, but generally operate as classical neuromorphic circuits rather than quantum information processors, offering ultrafast switching and potentially low switching energy, though cryogenic cooling adds substantial system-level overhead.[^schneider2022] The distinction is in the computational regime rather than the underlying material platform: superconducting circuits can also support quantum neuromorphic approaches, including quantum reservoir computing. Dudas et al. analyzed a proposed architecture based on coherently coupled quantum oscillators, while Carles et al. subsequently demonstrated a proof-of-concept quantum reservoir using a transmon coupled to a readout resonator.[^dudas2023][^carles2026]

- **Physical Ising Machines & Neuromorphic Optimization:** Physical Ising machines use collective dynamics and energy minimization to solve optimization problems. Implementations based on magnetic, optical, electronic, or other physical systems overlap with stochastic computing and neuromorphic device research. One example is the demonstration of supervised neural-network training on a quantum-annealing Ising machine using equilibrium propagation, a learning algorithm from neural-network research; the authors characterize the approach as fundamentally classical and state that their experiments do not establish a quantum or classical advantage.[^laydevant2024]

- **Mechanical & Mechanical-Wave Computing:** Explores mechanical oscillations, elastic interactions, and wave propagation as computational resources. Mechanical metamaterials and compliant structures can process information through nonlinear dynamics, elastic-wave propagation, and physical reservoir computing. Research includes mechanical logic and memory, wave-based information processing, and adaptive structures that perceive inputs and respond through their own physical dynamics.[^alu2025][^byun2024]

  This is an emerging and relatively peripheral area in the neuromorphic landscape, most relevant where mechanical systems exploit reservoir computation, neural-like dynamics, or physical mechanisms for adaptive information processing.

### D. Bio-Interface & Wetware Convergences

Bridging artificial neuromorphic engineering directly with living biological tissue.

- **Biohybrid Spiking Circuits:** Direct electrical or chemical coupling between artificial (silicon, memristive, or organic) neural components and living biological neurons. These systems explore how artificial and biological neural components can exchange signals and participate in shared computational processes.[^serb2020]

- **Neuromorphic Bioelectronics & Neural Interfaces:** Ultra-low-power, real-time neural recording, spike processing, and decoding systems designed for brain-computer interfaces, epilepsy detection, and neuroprosthetics. The neuromorphic connection lies in the use of event-driven, biologically inspired, or adaptive processing architectures.

- **Organoid Intelligence / Biological Computing:** Interfacing living cortical organoids or cell cultures with microelectrode arrays to study or harness biological neural computation. This emerging area investigates whether living neural tissue can be used as an adaptive computational substrate.[^smirnova2023]

  > Whether computing with living neurons should itself be called "neuromorphic" remains contested. Some reserve the term for non-biological systems inspired by or emulating neural principles. We include organoid intelligence because its researchers, questions, and venues overlap with the broader neuromorphic landscape, not because the terminology is settled.

{{< image
src="beyond-standard-silicon-substrates.png"
alt="Eleven-card reference atlas covering alternative physical substrates (photonics, spintronics, memristive and NVM devices, nanowire networks, organic and ionic electronics, quantum and superconducting circuits, physical Ising machines, and mechanical waves) alongside bio-interface and wetware domains (biohybrid spiking circuits, neuromorphic bioelectronics, and organoid intelligence)."
caption="Beyond CMOS, neuromorphic computation spans both engineered physical matter—where material dynamics natively implement memory, nonlinearity, or spikes (2C)—and direct interfaces with living neural tissue (2D)."
position="center"
size="1024x"
zoomable="true"
>}}

## The Three Dimensions of Neuromorphic Research

The categories above are useful for organizing the landscape, but they should not be interpreted as an exclusive classification. A research project can belong to several categories simultaneously because neuromorphic research operates across three distinct dimensions.

- **Computational Principles:** What kind of computation is being performed? Examples include spiking neural networks, predictive processing, reservoir computing, local learning, and stochastic computation.

- **Physical Substrate:** What physical system implements the computation? Examples include CMOS silicon, spintronic devices, photonic circuits, organic and ionic electronics, nanowire networks, mechanical systems, and living tissue.

- **Biological Relationship:** How does the system relate to biological neural processes? For the purposes of this framework, these relationships can be described in four ways: **biologically inspired** systems borrow principles or abstractions from nervous systems; **functionally emulative** systems reproduce neural behaviors or computational dynamics without reproducing their underlying biology; **biophysically emulative** systems attempt to reproduce specific mechanisms such as ion-channel dynamics or synaptic behavior; and **biologically integrated** systems use living neural tissue as part of the computational system. These are different relationships, not necessarily successive steps on a single scale.

> These dimensions are not the same thing. A digital system can functionally emulate neural dynamics without reproducing their underlying biophysics. Conversely, a system using actual biological neurons does not necessarily implement a particular artificial neural architecture. Living tissue is a physical substrate; biological integration describes the system's direct use of living neural components, while the other relationship types describe how an engineered system draws on or reproduces neural processes.

These dimensions can be combined in many ways:

| Research area | Computational principle | Substrate | Biological relationship |
|---|---|---|---|
| Analog neuromorphic VLSI | Neural dynamics | CMOS | Functionally or biophysically emulative, depending on circuit design |
| Spiking Neural Networks | Spike-based computation | Digital or analog | Biologically inspired, with varying degrees of functional emulation |
| Spintronic reservoirs | Nonlinear dynamics | Magnetic devices | Varies by implementation; some are biologically inspired or functionally emulative, while others are general-purpose physical reservoirs without an explicit biological relationship |
| Active Inference | Bayesian inference and action | Not substrate-specific (often simulated digitally) | Biologically inspired (cognitively and neurally motivated theory; no biological implementation required) |
| Photonic neural networks & neuromorphic photonics | Neural networks / reservoirs | Optical | Biologically inspired; functionally emulative where the hardware itself reproduces neural-like dynamics |
| Organoid computing | Biological neural dynamics | Living tissue | Biologically integrated |

{{< image
src="three-dimensions-neuromorphic-research.png"
alt="Three-column analytical diagram mapping example research areas across computational principle, physical substrate, and four distinct non-hierarchical biological relationship modes: biologically inspired, functionally emulative, biophysically emulative, and biologically integrated."
caption="Illustrative mappings from the table above: a single substrate (such as analog CMOS or magnetic devices) can span multiple biological relationship modes, while frameworks like active inference remain substrate-agnostic."
position="center"
size="1024x"
zoomable="true"
>}}

This model helps explain why the term neuromorphic can encompass research that looks so different in practice. A computational framework does not require a particular physical substrate, and a physical substrate does not necessarily imply a particular computational principle. Likewise, being biologically inspired is not the same as directly reproducing biological mechanisms.

The dimensions are not independent in practice, but separating them conceptually helps describe what a particular research project is actually trying to achieve.

Taken together, these dimensions suggest a useful working description: **neuromorphic research investigates computational principles, architectures, and physical mechanisms informed by, derived from, or functionally related to neural systems.** This is an organizing description of the landscape mapped here, not a universally accepted formal definition. It also leaves room to distinguish core neuromorphic work from adjacent unconventional-computing research where the neural connection is weak or incidental.

## Why Groups Under the Same Label Don't Always Connect

Looking across this taxonomy, it becomes clear why "neuromorphic" encompasses partially independent concentrations of research activity—each with its own technical priorities and traditions—rather than forming one continuous field.

- **The Bottom-Up Physics Convergence** (Materials Science + Device Physics + Condensed Matter) cares about switching energy, endurance, and nonlinearity in memristors or spintronic junctions. Some projects benchmark against standard image-classification or optimization tasks without engaging deeply with spiking biology.

- **The Ultrafast Optical Convergence** (Photonics + Laser Physics + Machine Learning) seeks to exploit light for high-bandwidth, parallel computation and potentially reduce data-movement bottlenecks associated with conventional computing architectures. It may borrow brain-inspired topologies like reservoir computing, even when the underlying hardware has little resemblance to biological tissue.

- **The Spiking ML & NeuroAI Convergence** (Machine Learning + Surrogate-Gradient SNNs + Software Toolchains) adapts deep-learning methods—such as surrogate-gradient training, event-based vision pipelines, and standardized benchmarks—to spiking and sparse architectures. A substantial portion of this work runs in software simulations on conventional hardware, bridging toward mainstream AI while remaining loosely coupled to analog circuit physics and materials research.

- **The Top-Down Cognitive Convergence** (Predictive Coding + Active Inference + Computational Neuroscience) cares about unifying perception, action, and local learning rules. Many experiments are conducted in software simulations on conventional hardware, without depending on any specific neuromorphic substrate.

- **The Silicon-Native Convergence** (Analog/Digital VLSI + Asynchronous Architecture) descends from Carver Mead's 1980s vision of building clockless, low-power chips whose circuit behavior is itself an analog of neural computation. It now includes digital spiking processors that preserve much of that event-driven spirit. It is the oldest and most historically visible lineage, which is part of why "neuromorphic" gets mistaken for a narrow hardware niche in the first place.

- **The Biohybrid Convergence** (Neural Interfaces + Bioelectronics + Biological Computing) works at the boundary between engineered systems and living neural tissue. Its questions often focus on interfacing, adaptation, and biological computation rather than the conventional hardware and algorithmic benchmarks used in other areas.

These groupings are illustrative. A researcher developing an organic electrochemical neuron, for example, might simultaneously belong to materials science, bioelectronics, neuromorphic sensing, and embodied intelligence. The point is not to assign researchers to isolated categories, but to make the different research traditions and their points of intersection visible.

These communities don't necessarily disagree about the value of neuromorphic research. Often, they approach different problems with different assumptions about what computation should look like, what constitutes useful progress, and which physical or mathematical tools are appropriate.

> When people call neuromorphic research a "niche field," they are usually looking at only one of these islands, most often the silicon-native one, and missing that the label spans an archipelago of independently converging sciences, each with its own community, tools, and open questions.

{{< image
src="neuromorphic-archipelago-bridges.png"
alt="Network-cartography diagram showing six partially independent research communities—Silicon-Native, Bottom-Up Physics, Ultrafast Optical, Spiking ML and NeuroAI, Top-Down Cognitive, and Biohybrid—connected by four interdisciplinary bridges: physical reservoir computing, neuromorphic learning hardware, embodied neuromorphic systems, and biohybrid systems."
caption="Researchers under the 'neuromorphic' label often work in partially separate communities with distinct priorities, yet active cross-disciplinary bridges already link physics, hardware, algorithms, and biology across them."
position="center"
size="1024x"
zoomable="true"
>}}

The islands are not entirely separate. Several research areas already act as bridges between them:

- **Physical reservoir computing** connects computational paradigms such as reservoir computing with nonlinear dynamics, materials science, and unconventional hardware.
- **Embodied neuromorphic systems** connect event-based sensing, neural computation, robotics, and control theory.
- **Biohybrid systems** bring together electronics, materials science, neuroscience, and biological computing.
- **Neuromorphic learning hardware** connects theories of synaptic plasticity and local learning with device physics, circuit design, and machine-learning algorithms.

These examples matter because the communities are partially disconnected, not isolated. There are already shared problems, methods, and collaborators; making those connections easier to discover is part of the opportunity. The separation between communities is not permanent, nor is it something that needs to be preserved. A materials researcher developing a new device may find an application through collaboration with a computational neuroscientist. A robotics researcher may benefit from event-based sensors developed by another community. Theoretical advances in learning and inference may also influence how physical neuromorphic systems are designed.[^kudithipudi2025]

This is one of the things Open Neuromorphic aims to support: creating connections between these different research communities, making their work more visible to one another, and providing opportunities for collaboration, knowledge sharing, and the exchange of ideas across disciplines. The goal isn't to make these communities work in the same way or adopt a single definition of the field, but to help them recognize where their research intersects and where collaboration can lead to new possibilities.

This map is a work in progress, and it gets better with more perspectives. If you work in one of these areas, or in one we've missed, come join us on the [Open Neuromorphic Discord](site-link:discord_invite). We welcome your ideas, corrections, and additions in our **#taxonomy-dev** channel.

## Explore Open Neuromorphic Resources

Use this landscape map alongside our community guides and active programs to go deeper into any discipline:

- **[Neuromorphic Computing Guide](/neuromorphic-computing/):** Start with our canonical overview comparing neuromorphic architectures across the full stack.
- **[Neuromorphic Hardware Guide](/neuromorphic-computing/hardware/):** Compare specifications, publications, and availability across documented commercial and academic neuromorphic chips.
- **[Neuromorphic Software Guide](/neuromorphic-computing/software/):** Browse open-source SNN frameworks, simulators, compilers, event-based data tools, benchmarks, and FPGA implementations.
- **[Open Neuromorphic Research (ONR)](/neuromorphic-computing/research/):** Explore open technical submissions and community peer review across neuromorphic disciplines.
- **[Open Neuromorphic Initiatives](/neuromorphic-computing/initiatives/):** Explore active working groups, shared benchmarks, educational series, and community-led open research infrastructure.
- **[Get Involved & Volunteer](/getting-involved/):** Find a [volunteer role](/volunteer-opportunities/), propose a workshop or talk, tackle open issues on the [Key Challenges Mission Board](/getting-involved/solving-neuromorphic-computings-key-challenges/), or connect on [Discord](site-link:discord_invite) and [GitHub](https://github.com/open-neuromorphic).

## Explore Open Neuromorphic Resources

Ready to move from the conceptual map into concrete systems, code, and active research groups?

- **[Neuromorphic Computing Guide](/neuromorphic-computing/):** Start with our canonical overview comparing von Neumann, GPU, and neuromorphic architectures across the full stack, with a core glossary and FAQs.
- **[Neuromorphic Hardware Guide](/neuromorphic-computing/hardware/):** Compare specifications, publications, and availability across documented commercial and academic neuromorphic chips.
- **[Neuromorphic Software Guide](/neuromorphic-computing/software/):** Browse open-source SNN frameworks, simulators, compilers, event-based data tools, benchmarks, and FPGA implementations.
- **[Open Neuromorphic Initiatives](/neuromorphic-computing/initiatives/):** Explore active working groups, shared benchmarks, educational series, and community-led open research infrastructure.

## Development Note

This article was developed with support from AI tools for research organization, synthesis, and editorial refinement. Its framework draws on approximately three years of exploring neuromorphic research, developing the Open Neuromorphic community, and listening to researchers and practitioners across the field. The organizing approach is also informed by the author's background in data and information architecture.

## Selected References

[^christensen2022]: Christensen, D. V. et al. "2022 roadmap on neuromorphic computing and engineering." *Neuromorphic Computing and Engineering* 2, 022501 (2022). [doi:10.1088/2634-4386/ac4a83](https://doi.org/10.1088/2634-4386/ac4a83)

[^zador2023]: Zador, A. et al. "Catalyzing next-generation Artificial Intelligence through NeuroAI." *Nature Communications* 14, 1597 (2023). [doi:10.1038/s41467-023-37180-x](https://doi.org/10.1038/s41467-023-37180-x)

[^jaeger2023]: Jaeger, H., Noheda, B. & van der Wiel, W. G. "Toward a formal theory for computing machines made out of whatever physics offers." *Nature Communications* 14, 4911 (2023). [doi:10.1038/s41467-023-40533-1](https://doi.org/10.1038/s41467-023-40533-1)

[^bartolozzi2022]: Bartolozzi, C., Indiveri, G. & Donati, E. "Embodied neuromorphic intelligence." *Nature Communications* 13, 1024 (2022). [doi:10.1038/s41467-022-28487-2](https://doi.org/10.1038/s41467-022-28487-2)

[^song2024]: Song, Y., Millidge, B., Salvatori, T., Lukasiewicz, T., Xu, Z. & Bogacz, R. "Inferring neural activity before plasticity as a foundation for learning beyond backpropagation." *Nature Neuroscience* 27, 348–358 (2024). [doi:10.1038/s41593-023-01514-1](https://doi.org/10.1038/s41593-023-01514-1) (open access, CC BY 4.0: [Europe PMC](https://europepmc.org/article/PMC/PMC7615830))

[^ndri2026]: N'dri, A. W., Gebhardt, W., Teulière, C., Zeldenrust, F., Rao, R. P. N., Triesch, J. & Ororbia, A. "Predictive coding with spiking neural networks: A survey." *Neural Networks* 196, 108371 (2026). [doi:10.1016/j.neunet.2025.108371](https://doi.org/10.1016/j.neunet.2025.108371)

[^lageman2026]: Lageman, J., Fahrenfort, J. J. & Slagter, H. A. "Prediction in action: Toward an empirical science of active inference." *Neuroscience & Biobehavioral Reviews* 188, 106817 (2026). [doi:10.1016/j.neubiorev.2026.106817](https://doi.org/10.1016/j.neubiorev.2026.106817) (open access, CC BY 4.0; preprint: [OSF](https://doi.org/10.31234/osf.io/jg372))

[^gershman2019]: Gershman, S. J. "What does the free energy principle tell us about the brain?" *Neurons, Behavior, Data Analysis, and Theory* 2(3), 1–10 (2019). [doi:10.51628/001c.10839](https://doi.org/10.51628/001c.10839) (preprint: [arXiv:1901.07945](https://arxiv.org/abs/1901.07945))

[^pfeiffer2018]: Pfeiffer, M. & Pfeil, T. "Deep learning with spiking neurons: opportunities and challenges." *Frontiers in Neuroscience* 12, 774 (2018). [doi:10.3389/fnins.2018.00774](https://doi.org/10.3389/fnins.2018.00774)

[^kleyko2022]: Kleyko, D. et al. "Vector symbolic architectures as a computing framework for emerging hardware." *Proceedings of the IEEE* 110(10), 1538–1571 (2022). [doi:10.1109/JPROC.2022.3209104](https://doi.org/10.1109/JPROC.2022.3209104) (open preprint: [arXiv:2106.05268](https://arxiv.org/abs/2106.05268))

[^mordvintsev2020]: Mordvintsev, A., Randazzo, E., Niklasson, E. & Levin, M. "Growing neural cellular automata." *Distill* 5(2), e23 (2020). [doi:10.23915/distill.00023](https://doi.org/10.23915/distill.00023)

[^kudithipudi2025]: Kudithipudi, D. et al. "Neuromorphic computing at scale." *Nature* 637, 801–812 (2025). [doi:10.1038/s41586-024-08253-8](https://doi.org/10.1038/s41586-024-08253-8) (open accepted manuscript: [NSF PAR](https://par.nsf.gov/biblio/10585263-neuromorphic-computing-scale))

[^gallego2022]: Gallego, G. et al. "Event-based vision: a survey." *IEEE Transactions on Pattern Analysis and Machine Intelligence* 44(1), 154–180 (2022). [doi:10.1109/TPAMI.2020.3008413](https://doi.org/10.1109/TPAMI.2020.3008413) (open preprint: [arXiv:1904.08405](https://arxiv.org/abs/1904.08405))

[^huang2022]: Huang, C. et al. "Prospects and applications of photonic neural networks." *Advances in Physics: X* 7(1), 1981155 (2022). [doi:10.1080/23746149.2021.1981155](https://doi.org/10.1080/23746149.2021.1981155)

[^mehonic2020]: Mehonic, A. et al. "Memristors—From In-Memory Computing, Deep Learning Acceleration, and Spiking Neural Networks to the Future of Neuromorphic and Bio-Inspired Computing." *Advanced Intelligent Systems* 2(11), 2000085 (2020). [doi:10.1002/aisy.202000085](https://doi.org/10.1002/aisy.202000085)

[^kuncic2021]: Kuncic, Z. & Nakayama, T. "Neuromorphic nanowire networks: principles, progress and future prospects for neuro-inspired information processing." *Advances in Physics: X* 6(1), 1894234 (2021). [doi:10.1080/23746149.2021.1894234](https://doi.org/10.1080/23746149.2021.1894234)

[^schneider2022]: Schneider, M. et al. "SuperMind: a survey of the potential of superconducting electronics for neuromorphic computing." *Superconductor Science and Technology* 35, 053001 (2022). [doi:10.1088/1361-6668/ac4cd2](https://doi.org/10.1088/1361-6668/ac4cd2) (open copy: [NIST](https://nist.gov/publications/supermind-survey-potential-superconducting-electronics-neuromorphic-computing))

[^markovic2020]: Marković, D. & Grollier, J. "Quantum neuromorphic computing." *Applied Physics Letters* 117, 150501 (2020). [doi:10.1063/5.0020014](https://doi.org/10.1063/5.0020014) (open preprint: [arXiv:2006.15111](https://arxiv.org/abs/2006.15111))

[^dudas2023]: Dudas, J., Carles, B., Plouet, E., Mizrahi, F. A., Grollier, J. & Marković, D. "Quantum reservoir computing implementation on coherently coupled quantum oscillators." *npj Quantum Information* 9, 64 (2023). [doi:10.1038/s41534-023-00734-4](https://doi.org/10.1038/s41534-023-00734-4) (open access, CC BY; preprint: [arXiv:2209.03221](https://arxiv.org/abs/2209.03221))

[^carles2026]: Carles, B., Dudas, J., Balembois, L., Grollier, J. & Marković, D. "Experimental quantum reservoir computing with a circuit-quantum-electrodynamics system." *Physical Review Applied* 25, 054005 (2026). [doi:10.1103/fmm7-3qm9](https://doi.org/10.1103/fmm7-3qm9) (open access, CC BY 4.0; preprint: [arXiv:2506.22016](https://arxiv.org/abs/2506.22016))

[^smirnova2023]: Smirnova, L. et al. "Organoid intelligence (OI): the new frontier in biocomputing and intelligence-in-a-dish." *Frontiers in Science* 1, 1017235 (2023). [doi:10.3389/fsci.2023.1017235](https://doi.org/10.3389/fsci.2023.1017235)

[^yik2025]: Yik, J. et al. "The NeuroBench framework for benchmarking neuromorphic computing algorithms and systems." *Nature Communications* 16, 1545 (2025). [doi:10.1038/s41467-025-56739-4](https://doi.org/10.1038/s41467-025-56739-4) (open access, CC BY 4.0)

[^marrows2024]: Marrows, C. H., Barker, J., Moore, T. A. & Moorsom, T. "Neuromorphic computing with spintronics." *npj Spintronics* 2, 12 (2024). [doi:10.1038/s44306-024-00019-2](https://doi.org/10.1038/s44306-024-00019-2)

[^misra2023]: Misra, S. et al. "Probabilistic neural computing with stochastic devices." *Advanced Materials* 35(37), 2204569 (2023). [doi:10.1002/adma.202204569](https://doi.org/10.1002/adma.202204569)

[^ji2025]: Ji, J., Gao, D., Wu, H.-Y. et al. "Single-transistor organic electrochemical neurons." *Nature Communications* 16, 4334 (2025). [doi:10.1038/s41467-025-59587-4](https://doi.org/10.1038/s41467-025-59587-4)

[^laydevant2024]: Laydevant, J., Marković, D. & Grollier, J. "Training an Ising machine with equilibrium propagation." *Nature Communications* 15, 3671 (2024). [doi:10.1038/s41467-024-46879-4](https://doi.org/10.1038/s41467-024-46879-4)

[^serb2020]: Serb, A. et al. "Memristive synapses connect brain and silicon spiking neurons." *Scientific Reports* 10, 2590 (2020). [doi:10.1038/s41598-020-58831-9](https://doi.org/10.1038/s41598-020-58831-9)

[^todri2024]: Todri-Sanial, A., Delacour, C., Abernot, M. & Sabo, F. "Computing with oscillators from theoretical underpinnings to applications and demonstrators." *npj Unconventional Computing* 1, 14 (2024). [doi:10.1038/s44335-024-00015-z](https://doi.org/10.1038/s44335-024-00015-z)

[^alu2025]: Alù, A. et al. "Roadmap on embodying mechano-intelligence and computing in functional materials and structures." *Smart Materials and Structures* 34(6), 063501 (2025). [doi:10.1088/1361-665X/adb7aa](https://doi.org/10.1088/1361-665X/adb7aa) (open access: [IOP Science](https://iopscience.iop.org/article/10.1088/1361-665X/adb7aa))

[^byun2024]: Byun, J., Pal, A., Ko, J. & Sitti, M. "Integrated mechanical computing for autonomous soft machines." *Nature Communications* 15, 2933 (2024). [doi:10.1038/s41467-024-47201-y](https://doi.org/10.1038/s41467-024-47201-y) (open access: [Nature Communications](https://www.nature.com/articles/s41467-024-47201-y))

[^bile2026]: Bile, A. "Recent advances in neuromorphic photonics: Devices, architectures, and physical learning systems (2022–2026)." *Applied Physics Reviews* 13, 031339 (2026). [doi:10.1063/5.0341175](https://doi.org/10.1063/5.0341175) (open access, CC BY: [AIP Publishing](https://pubs.aip.org/aip/apr/article/13/3/031339/3405157/Recent-advances-in-neuromorphic-photonics-Devices))

[^farsa2026]: Farsa, E. Z., Ilkhani, A., Reichenbach, M., Yousefzadeh, A., Ahmadi, A., Serb, A. & Harkin, J. "GPU and RISC-V acceleration for neuromorphic computing based on spiking neural networks: taxonomy, comparison, and open challenges." *Neuromorphic Computing and Engineering* 6(3), 032003 (2026). [doi:10.1088/2634-4386/aea4eb](https://doi.org/10.1088/2634-4386/aea4eb) (open access, CC BY 4.0)
