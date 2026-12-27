---
title: "Neuromorphic Computing"
meta_title: "Neuromorphic Computing: Guide to Architectures, Hardware & Software"
description: "Open guide to neuromorphic computing: how event-driven systems work, CPU/GPU comparisons, hardware specs, open-source software, glossary, and research."
date: 2024-01-15
lastmod: 2026-12-27
draft: false
maintainers:
  - "justin-riddiough"
executive_summary: "Neuromorphic computing is a non-von Neumann computing paradigm inspired by the structure and event-driven dynamics of biological nervous systems. By co-locating memory and computation across massively parallel, sparsely communicating processing units, neuromorphic architectures process temporal sensory streams at milliwatt to microwatt power budgets with microsecond latency."
featured_hardware:
  - "loihi-2-intel"
  - "brainscales-2-universitat-heidelberg"
  - "spinnaker-2-university-of-dresden"
  - "akida-brainchip"
  - "speck-synsense"
  - "pulsar-by-innatera"
  - "northpole-ibm"
  - "dynap-se2-institute-of-neuroinformatics"
learning_paths:
  - role: "Students & Beginners"
    icon: "solid graduation-cap"
    summary: "Build a mental model of brain-inspired computation, core terminology, and the wider interdisciplinary research landscape."
    links:
      - label: "Map the Research Landscape"
        url: "/blog/research-landscape-neuromorphic-science/"
      - label: "Browse Community Resources"
        url: "/neuromorphic-computing/community-resources/"
      - label: "Watch Student Talks"
        url: "/neuromorphic-computing/student-talks/"
  - role: "ML & Software Engineers"
    icon: "solid code"
    summary: "Train and evaluate spiking and event-based models using PyTorch, JAX, open simulators, compilers, and shared benchmarks."
    links:
      - label: "Explore SNN Frameworks"
        url: "/neuromorphic-computing/software/snn-frameworks/"
      - label: "Event-Based Data Tools"
        url: "/neuromorphic-computing/software/data-tools/"
      - label: "Watch Hacking Hours"
        url: "/neuromorphic-computing/hacking-hours/"
  - role: "Hardware & Circuit Engineers"
    icon: "solid microchip"
    summary: "Compare analog, mixed-signal, and asynchronous digital chips, FPGA implementations, and device-level specifications."
    links:
      - label: "Compare Neuromorphic Hardware"
        url: "/neuromorphic-computing/hardware/"
      - label: "FPGA Implementations"
        url: "/neuromorphic-computing/software/fpga-implementations/"
      - label: "Compiler Toolchains"
        url: "/neuromorphic-computing/software/compilers/"
  - role: "Researchers & Academic Labs"
    icon: "solid globe"
    summary: "Engage with community peer review through Open Neuromorphic Research (ONR), shared benchmarks, and working groups."
    links:
      - label: "Open Neuromorphic Research (ONR)"
        url: "/neuromorphic-computing/research/"
      - label: "Key Challenges Mission Board"
        url: "/getting-involved/solving-neuromorphic-computings-key-challenges/"
      - label: "Explore ONM Initiatives"
        url: "/neuromorphic-computing/initiatives/"
glossary:
  - term: "Spiking Neural Network (SNN)"
    definition: "A class of neural network models in which units communicate through discrete, asynchronous events called spikes rather than continuous floating-point activations, allowing temporal information to be encoded in firing rates or precise spike timing."
  - term: "Event-Driven Computation"
    definition: "An execution model in which circuits and algorithms perform work only when a meaningful input change or spike arrives, eliminating global clock synchronization overhead and cutting dynamic power consumption during sparse activity."
  - term: "Von Neumann Bottleneck"
    definition: "The throughput and energy penalty in conventional computers caused by separating memory from processing units across a shared bus, forcing continuous data movement between DRAM, caches, and arithmetic units."
  - term: "Synapse"
    definition: "The functional connection between two neurons that weights, delays, or filters transmitted signals. In neuromorphic hardware, synapses are stored locally beside neuron circuits using SRAM, analog capacitors, or non-volatile memory devices."
  - term: "Synaptic Plasticity"
    definition: "The ability of synaptic connections to strengthen, weaken, or rewire over time in response to activity. Hardware plasticity enables on-device adaptation and continual learning without offline cloud retraining."
  - term: "Spike-Timing-Dependent Plasticity (STDP)"
    definition: "A biologically inspired local learning rule that adjusts a synaptic weight based on the relative arrival timing of presynaptic and postsynaptic spikes, typically strengthening causal connections and weakening acausal ones."
  - term: "Memristor"
    definition: "A two-terminal passive device whose electrical resistance changes with the history of applied voltage or current and persists without power, enabling dense, non-volatile in-memory storage of synaptic weights."
  - term: "Neuromorphic Chip"
    definition: "A specialized processor designed around brain-inspired principles such as co-located memory and compute, parallel neural cores, asynchronous event routing, and low-power continuous-time or discrete spiking dynamics."
  - term: "Neuromorphic Engineering"
    definition: "The interdisciplinary engineering and scientific field founded in the late 1980s that draws on neuroscience, electrical engineering, computer science, and physics to build bio-inspired sensing and computing systems."
  - term: "Event-Based Sensor"
    definition: "A neuromorphic sensor, such as a Dynamic Vision Sensor (event camera) or silicon cochlea, whose pixels or channels asynchronously report local signal changes instead of sampling dense, fixed-rate frames."
  - term: "Address-Event Representation (AER)"
    definition: "An asynchronous digital communication protocol that multiplexes sparse neural spikes onto shared wires by transmitting the address of each firing neuron or sensor pixel at the exact time an event occurs."
  - term: "Surrogate Gradient Learning"
    definition: "A training technique that enables backpropagation through time in spiking neural networks by substituting a smooth, differentiable approximation for the non-differentiable spike threshold function during the backward pass."
  - term: "SpiNNaker (Spiking Neural Network Architecture)"
    definition: "A massively parallel digital many-core neuromorphic computing platform originally developed at the University of Manchester and extended with TU Dresden (SpiNNaker2) for real-time neural simulation and hybrid event-based AI."
faqs:
  - question: "What is neuromorphic computing in simple terms?"
    answer: "Neuromorphic computing designs computer hardware and algorithms modeled on how biological brains process information. Instead of moving large blocks of data back and forth between separate memory and processor chips on a fixed clock cycle, neuromorphic systems keep memory next to compute and react only when sparse input events occur."
  - question: "How is neuromorphic computing different from traditional CPUs and GPUs?"
    answer: "CPUs and GPUs follow variants of the von Neumann architecture, where memory and compute are separated and clocked synchronously across dense tensors. Neuromorphic chips distribute small local memory banks beside parallel neuron circuits and compute asynchronously on sparse temporal events, trading peak dense matrix throughput for much lower power and microsecond-scale latency on streaming sensor workloads."
  - question: "Are neuromorphic computers the same as quantum computers?"
    answer: "No. Quantum computers exploit superposition and entanglement in qubits, usually at cryogenic temperatures, to accelerate specific algebraic, cryptographic, or quantum-simulation problems. Neuromorphic computers are typically room-temperature silicon or emerging-device systems inspired by biological neural circuits to deliver energy-efficient, real-time sensory processing and adaptive edge intelligence."
  - question: "Is neuromorphic computing only about Spiking Neural Networks (SNNs)?"
    answer: "No. While Spiking Neural Networks are the most widely deployed computational model on current neuromorphic chips, the broader field spans event-based sensing, analog and mixed-signal VLSI, in-memory computing, predictive coding, Vector Symbolic Architectures (VSA/HDC), physical reservoir computing, oscillatory networks, and biohybrid neural interfaces."
  - question: "What programming languages and software frameworks are used for neuromorphic computing?"
    answer: "Most practitioners work in Python using PyTorch- or JAX-based SNN libraries (such as snnTorch, Norse, SpikingJelly, Rockpool, Sinabs, and hxtorch), dedicated biological simulators (Brian2, NEST, GeNN), or hardware SDKs (Lava, Samna, MetaTF, Talamo). Interoperability efforts across the ecosystem include PyNN, NeuroML, the Neuromorphic Intermediate Representation (NIR), and compiler toolchains such as SNN-MLIR, with C++ and Rust commonly used for low-level runtime and event-camera pipelines."
  - question: "Can I buy or access neuromorphic hardware today?"
    answer: "Yes. Commercial edge processors and developer kits are available from vendors such as BrainChip (Akida), SynSense (Speck and Xylo), and Innatera (Pulsar), alongside widely available event-based cameras. Research platforms including Intel Loihi 2, Heidelberg's BrainScaleS-2, and TU Dresden's SpiNNaker2 are accessible through academic research consortia and cloud programs such as the Intel Neuromorphic Research Community (INRC) and EBRAINS, and anyone can prototype SNN hardware architectures today on standard FPGAs."
  - question: "What are the main real-world applications of neuromorphic computing?"
    answer: "Neuromorphic systems excel wherever continuous, sparse, real-time sensor streams meet strict energy or latency constraints: always-on wake-word and audio keyword spotting, wearable biosignal and neural-interface decoding, high-speed event-camera obstacle avoidance for drones and robotics, industrial vibration and anomaly monitoring, and radiation- or power-constrained aerospace sensing."
---

## What Is Neuromorphic Computing? {#what-is-neuromorphic-computing}

Neuromorphic computing takes architectural, algorithmic, and physical inspiration from biological nervous systems to process information efficiently in real time.[^christensen2022] Carver Mead coined the term in the late 1980s to describe analog Very-Large-Scale Integration (VLSI) circuits whose transistor physics directly emulated ion channels, neurons, and synapses in silicon. Over the past four decades, the field has expanded well beyond subthreshold analog electronics into a multidisciplinary convergence spanning asynchronous digital processors, event-based sensors, emerging non-volatile memory devices, specialized software toolchains, and brain-inspired learning algorithms.[^kudithipudi2025]

At its core, neuromorphic engineering addresses a fundamental physical limitation of conventional computers: the **von Neumann bottleneck**. In standard processors, instructions and data shuttle continuously between separate memory banks and arithmetic units over energy-hungry buses synchronized to a global clock. Biological brains operate under completely different constraints. The human brain coordinates roughly 86 billion neurons and hundreds of trillions of synapses on an estimated 20 watts of power by interleaving memory directly with computation, communicating via sparse asynchronous spikes, and updating local state only when new information arrives.

Rather than a single homogeneous discipline, neuromorphic science sits at the intersection of seven foundational knowledge domains: neuroscience and biology, electrical and computer engineering, computing and artificial intelligence, physics and materials science, mathematics and control theory, cognitive science, and sensor systems. Understanding this broader convergence is essential because neuromorphic computing is not synonymous with any single chip family or neural network equation. For a detailed taxonomy of how these independent research communities connect, see our [Research Landscape of Neuromorphic Science](/blog/research-landscape-neuromorphic-science/).

## Neuromorphic vs. Von Neumann and GPU Architectures {#architecture-comparison}

Modern AI breakthroughs have been powered primarily by GPUs and tensor accelerators optimized for dense, batched linear algebra. Neuromorphic processors do not aim to replace GPUs for training trillion-parameter foundation models in data centers. Instead, they target a distinct operating regime characterized by sparse temporal data, continuous streaming inputs, tight energy budgets, and low batch-size-one latency.[^kudithipudi2025][^farsa2026]

| Dimension | Traditional CPU (Von Neumann) | GPU / Dense AI Accelerator | Neuromorphic Processor |
| :--- | :--- | :--- | :--- |
| **Memory Architecture** | Separated DRAM and multi-level cache hierarchy | High-bandwidth memory (HBM) feeding parallel vector/matrix units | Co-located memory and compute distributed across neural cores or in-memory crossbars |
| **Execution Model** | Sequential instruction stream with global clock | Synchronous SIMD/SIMT parallel execution over dense batches | Asynchronous or locally clocked event-driven execution triggered by input changes |
| **Data Representation** | Dense 32/64-bit scalars and vectors | Dense low-precision tensors (FP16, BF16, FP8, INT8) | Sparse discrete spikes (binary or graded payloads) and continuous-time state |
| **Typical Power Envelope** | Tens to hundreds of watts | Hundreds to over a thousand watts per accelerator | Microwatts to single-digit watts at the edge; scalable racks for research |
| **Latency Profile** | Low for single-threaded control; stalls on cache misses | High throughput, higher latency when waiting to fill dense batches | Microsecond to millisecond end-to-end latency on continuous event streams |
| **Learning Paradigm** | General-purpose software execution | Offline batched backpropagation and gradient descent | Surrogate-gradient deployment plus local on-chip plasticity (STDP, three-factor rules) |
| **Best-Fit Workloads** | General control flow, OS, databases, compilers | Large-scale deep learning training and high-batch inference | Always-on edge sensing, event vision, closed-loop robotics, biosignals, neural simulation |

A growing architectural consensus views neuromorphic silicon as a **heterogeneous coprocessor** rather than a standalone replacement for general-purpose computers.[^kudithipudi2025] Commercial edge platforms already combine spiking neural cores with conventional microcontrollers or convolutional accelerators on the same die, pairing ultra-low-power always-on event detection with higher-precision host processing only when an event warrants waking the broader system.

## How Neuromorphic Computing Works: The Full Stack {#full-stack}

Building a complete neuromorphic system requires co-design across four tightly coupled layers, from device physics and sensors up through algorithms, compilers, and benchmarks.

### Physical Substrates and Devices

Neuromorphic hardware spans a wide spectrum of circuit implementations and material technologies, each making different trade-offs between biological fidelity, programmability, energy efficiency, and manufacturing maturity:

- **Analog and Mixed-Signal CMOS VLSI:** Circuits such as [BrainScaleS-2](/neuromorphic-computing/hardware/brainscales-2-universitat-heidelberg/) and [DYNAP-SE2](/neuromorphic-computing/hardware/dynap-se2-institute-of-neuroinformatics/) exploit transistor physics directly to emulate continuous-time membrane dynamics and synaptic currents, paired with digital control and asynchronous Address-Event Representation (AER) routing. Analog operation offers extreme energy efficiency and rich temporal dynamics, while requiring careful calibration against device mismatch and noise.
- **Asynchronous and Many-Core Digital ASICs:** Systems such as Intel [Loihi 2](/neuromorphic-computing/hardware/loihi-2-intel/), [SpiNNaker2](/neuromorphic-computing/hardware/spinnaker-2-university-of-dresden/), BrainChip [Akida](/neuromorphic-computing/hardware/akida-brainchip/), and IBM [NorthPole](/neuromorphic-computing/hardware/northpole-ibm/) implement neural cores and local SRAM in standard digital CMOS processes. Digital designs trade away native subthreshold analog physics in exchange for deterministic execution, flexible neuron microcode, advanced process scaling, and faster integration into mainstream chip design flows.
- **Emerging Non-Volatile Memory and Post-CMOS Substrates:** Beyond standard SRAM, researchers investigate resistive random-access memory (memristors), phase-change memory (PCM), and ferroelectric FETs (FeFETs) to store synaptic weights densely in physical conductance states.[^mehonic2020] Further on the research horizon, photonic neural networks, spintronic oscillators, organic electrochemical transistors, and superconducting circuits explore physical dynamics that operate at optical speeds, nanosecond switching regimes, or direct bio-electronic interfaces.

Explore detailed architectural specifications, neuron capacities, power profiles, and availability across documented platforms in the [Neuromorphic Hardware Guide](/neuromorphic-computing/hardware/).

### Event-Based Sensing

A neuromorphic processor achieves its full efficiency advantage when paired with sensors that produce sparse events natively instead of dense frames. Conventional cameras capture every pixel at a fixed frame rate (such as 30 or 60 Hz), transmitting redundant background data when nothing moves and suffering motion blur during rapid motion.

**Dynamic Vision Sensors (DVS)**, commonly called event cameras, operate asynchronously at the pixel level: each pixel independently emits an event containing its `(x, y)` coordinate, microsecond timestamp, and polarity (`+1` or `-1`) only when its log-intensity changes beyond a threshold.[^gallego2022] This yields microsecond temporal resolution, high dynamic range exceeding 120 dB, and minimal motion blur. Analogous bio-inspired principles drive **silicon cochleas** for sparse auditory frequency decomposition, **neuromorphic tactile skins** for robotic slip and force detection, and **event-based radar and olfactory sensors** for low-power environmental monitoring.[^bartolozzi2022]

### Algorithms, Coding, and Learning

Because neuromorphic systems maintain internal state over time, information can be represented in several distinct ways: **rate coding** (information in average firing frequency), **temporal coding** (information in exact spike arrival times or inter-spike intervals), **rank-order coding** (relative firing order across a population), and **graded spikes** (discrete events carrying multi-bit payload values).

Training and adapting these models draws on multiple complementary algorithmic families:

- **Spiking Neural Networks (SNNs) and Surrogate Gradients:** Modern SNN frameworks frequently train spiking architectures offline using backpropagation through time (BPTT) with smooth surrogate derivatives replacing the discontinuous spike step function, or convert pre-trained artificial neural networks (ANN-to-SNN conversion) before deploying quantized weights onto neuromorphic chips.[^pfeiffer2018]
- **Local Plasticity and On-Chip Learning:** Hardware that supports online adaptation relies on biologically inspired local rules such as Spike-Timing-Dependent Plasticity (STDP), Hebbian updates, and three-factor learning rules (combining presynaptic activity, postsynaptic activity, and a global modulatory error or reward signal). Local updates avoid storing full activation histories across time and allow edge devices to personalize to new sensors or users without cloud connectivity.
- **Paradigms Beyond Standard SNNs:** Neuromorphic research also embraces **predictive coding** architectures that propagate local prediction errors rather than global backpropagated gradients,[^ndri2026] **Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC)** using high-dimensional distributed representations suited to in-memory and spiking substrates,[^kleyko2022] **physical and software reservoir computing** (Echo State Networks and Liquid State Machines), and **oscillatory neural networks** computing through phase synchronization.

### Software Toolchains, Interoperability, and Benchmarks

Software usability has historically been one of the sharpest bottlenecks in neuromorphic adoption. Today, a maturing open-source ecosystem bridges mainstream machine learning workflows and specialized hardware backends across six core layers documented in the [Neuromorphic Software Guide](/neuromorphic-computing/software/):

1. **[SNN Frameworks](/neuromorphic-computing/software/snn-frameworks/):** Deep-learning-native Python libraries built on PyTorch or JAX (such as snnTorch, Norse, SpikingJelly, Rockpool, Sinabs, and hxtorch) for rapid prototyping and surrogate-gradient training.
2. **[Simulators](/neuromorphic-computing/software/simulators/):** High-performance biological and large-scale spiking simulators (including Brian2, NEST, and GeNN) prioritizing biophysical detail or GPU-accelerated population scale.
3. **[Event-Based Data Tools](/neuromorphic-computing/software/data-tools/):** Libraries such as Tonic and Metavision-compatible utilities for loading, transforming, and batching event-camera and neuromorphic audio datasets.
4. **[Compilers & Intermediate Representations](/neuromorphic-computing/software/compilers/):** Translating models cleanly across heterogeneous substrates remains an active multi-standard effort. Across the field, practitioners rely on complementary abstraction layers including **PyNN** (a long-standing simulator-independent Python API for neuroscience and platforms like SpiNNaker and BrainScaleS), **NeuroML** (an XML/Python standard for biophysically detailed models), the **Neuromorphic Intermediate Representation (NIR)** (a continuous-time dynamical graph format exchanging spiking models across frameworks and chips), compiler infrastructures such as **SNN-MLIR**, and hardware-native SDKs including Lava, Samna, MetaTF, and Talamo.
5. **[FPGA Implementations](/neuromorphic-computing/software/fpga-implementations/):** Open RTL and synthesis toolchains enabling researchers to prototype custom spiking processors without ASIC tape-out costs.
6. **[Benchmarks](/neuromorphic-computing/software/benchmarks/):** Standardized harnesses such as **NeuroBench** define reproducible algorithmic tasks and hardware-level metrics (footprint, synaptic operations, energy, and latency) so neuromorphic solutions can be compared fairly against conventional ML baselines.[^yik2025]

## Real-World Applications and Open Challenges {#applications-and-challenges}

Neuromorphic computing is transitioning from isolated laboratory prototypes into targeted edge deployments where conventional processors struggle with power, heat, or latency ceilings:

- **Always-On Edge AI and IoT:** Sub-milliwatt keyword spotting, acoustic scene classification, gesture sensing, and vibration-based predictive maintenance on battery-powered microcontrollers and wearables.
- **Autonomous Robotics and Drones:** Closed-loop vision and motor control coupling DVS event cameras with spiking processors for microsecond obstacle avoidance, optical flow estimation, and tactile manipulation under high-speed motion or harsh lighting.[^bartolozzi2022]
- **Healthcare, Biosignals, and Neural Interfaces:** Continuous, private on-device decoding of ECG, EMG, and EEG waveforms for arrhythmia detection, seizure prediction, and implantable brain-computer interfaces constrained by strict thermal dissipation limits.
- **Aerospace and Scientific Computing:** Radiation-tolerant, low-SWaP (size, weight, and power) onboard satellite vision and radio resource management, alongside sparse graph search, constraint optimization, and large-scale computational neuroscience simulation.

At the same time, candid engineering hurdles remain before neuromorphic computing achieves broad mainstream deployment.[^christensen2022][^kudithipudi2025] **Software fragmentation** still forces developers to rewrite models when moving between research frameworks and commercial silicon. **Rigorous, fair benchmarking** against heavily optimized quantized tinyML microcontrollers and mobile NPUs is essential to separate genuine efficiency wins from synthetic workloads. **On-chip memory density and emerging device variability** constrain the maximum model size that can reside entirely in local memory without hitting external DRAM. Finally, **algorithm-hardware co-design** requires closer collaboration between ML practitioners, neuroscientists, circuit designers, and end-user domain experts.

Open Neuromorphic coordinates community working groups, open benchmarks, shared standards, and peer-reviewed publications directly targeting these gaps. Explore active technical priorities on our [Key Challenges Mission Board](/getting-involved/solving-neuromorphic-computings-key-challenges/), browse community-led [ONM Initiatives](/neuromorphic-computing/initiatives/), or review open technical submissions through [Open Neuromorphic Research (ONR)](/neuromorphic-computing/research/).

## Selected References {#references}

[^christensen2022]: Christensen, D. V. et al. "2022 roadmap on neuromorphic computing and engineering." *Neuromorphic Computing and Engineering* 2, 022501 (2022). [doi:10.1088/2634-4386/ac4a83](https://doi.org/10.1088/2634-4386/ac4a83)

[^kudithipudi2025]: Kudithipudi, D. et al. "Neuromorphic computing at scale." *Nature* 637, 801–812 (2025). [doi:10.1038/s41586-024-08253-8](https://doi.org/10.1038/s41586-024-08253-8) (open accepted manuscript: [NSF PAR](https://par.nsf.gov/biblio/10585263-neuromorphic-computing-scale))

[^gallego2022]: Gallego, G. et al. "Event-based vision: a survey." *IEEE Transactions on Pattern Analysis and Machine Intelligence* 44(1), 154–180 (2022). [doi:10.1109/TPAMI.2020.3008413](https://doi.org/10.1109/TPAMI.2020.3008413) (open preprint: [arXiv:1904.08405](https://arxiv.org/abs/1904.08405))

[^bartolozzi2022]: Bartolozzi, C., Indiveri, G. & Donati, E. "Embodied neuromorphic intelligence." *Nature Communications* 13, 1024 (2022). [doi:10.1038/s41467-022-28487-2](https://doi.org/10.1038/s41467-022-28487-2)

[^yik2025]: Yik, J. et al. "The NeuroBench framework for benchmarking neuromorphic computing algorithms and systems." *Nature Communications* 16, 1545 (2025). [doi:10.1038/s41467-025-56739-4](https://doi.org/10.1038/s41467-025-56739-4) (open access, CC BY 4.0)

[^mehonic2020]: Mehonic, A. et al. "Memristors: From In-Memory Computing, Deep Learning Acceleration, and Spiking Neural Networks to the Future of Neuromorphic and Bio-Inspired Computing." *Advanced Intelligent Systems* 2(11), 2000085 (2020). [doi:10.1002/aisy.202000085](https://doi.org/10.1002/aisy.202000085)

[^pfeiffer2018]: Pfeiffer, M. & Pfeil, T. "Deep learning with spiking neurons: opportunities and challenges." *Frontiers in Neuroscience* 12, 774 (2018). [doi:10.3389/fnins.2018.00774](https://doi.org/10.3389/fnins.2018.00774)

[^kleyko2022]: Kleyko, D. et al. "Vector symbolic architectures as a computing framework for emerging hardware." *Proceedings of the IEEE* 110(10), 1538–1571 (2022). [doi:10.1109/JPROC.2022.3209104](https://doi.org/10.1109/JPROC.2022.3209104) (open preprint: [arXiv:2106.05268](https://arxiv.org/abs/2106.05268))

[^ndri2026]: N'dri, A. W., Gebhardt, W., Teulière, C., Zeldenrust, F., Rao, R. P. N., Triesch, J. & Ororbia, A. "Predictive coding with spiking neural networks: A survey." *Neural Networks* 196, 108371 (2026). [doi:10.1016/j.neunet.2025.108371](https://doi.org/10.1016/j.neunet.2025.108371)

[^farsa2026]: Farsa, E. Z., Ilkhani, A., Reichenbach, M., Yousefzadeh, A., Ahmadi, A., Serb, A. & Harkin, J. "GPU and RISC-V acceleration for neuromorphic computing based on spiking neural networks: taxonomy, comparison, and open challenges." *Neuromorphic Computing and Engineering* 6(3), 032003 (2026). [doi:10.1088/2634-4386/aea4eb](https://doi.org/10.1088/2634-4386/aea4eb) (open access, CC BY 4.0)
