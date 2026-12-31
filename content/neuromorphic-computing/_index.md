---
title: "Neuromorphic Computing"
meta_title: "What Is Neuromorphic Computing? Chips, SNNs & Software"
description: "Open guide to neuromorphic computing: what it is, how event-driven chips compare to CPUs, GPUs & NPUs, spiking neural networks, hardware, software & use cases."
date: 2024-01-15
lastmod: 2026-12-27
draft: false
author:
  - "justin-riddiough"
maintainers:
  - "justin-riddiough"
executive_summary: "Neuromorphic computing is a non-von Neumann computing paradigm inspired by the structure and dynamics of biological nervous systems. By combining distributed computation, co-located memory, sparse event communication, and temporal dynamics across specialized silicon, sensors, and algorithms, neuromorphic systems span microwatt-to-milliwatt edge intelligence, large-scale brain-inspired research clusters, and emerging non-silicon and biohybrid computing substrates."
featured_hardware:
  - "loihi-2-intel"
  - "brainscales-2-universitat-heidelberg"
  - "spinnaker-2-university-of-dresden"
  - "reckon-frenkel"
  - "dynap-se2-institute-of-neuroinformatics"
  - "texel"
  - "akida-brainchip"
  - "speck-synsense"
  - "northpole-ibm"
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
    summary: "Compare analog, mixed-signal, and digital neuromorphic chips, FPGA implementations, and device-level specifications."
    links:
      - label: "Compare Neuromorphic Hardware"
        url: "/neuromorphic-computing/hardware/"
      - label: "FPGA Implementations"
        url: "/neuromorphic-computing/software/fpga-implementations/"
      - label: "Compiler Toolchains"
        url: "/neuromorphic-computing/software/compilers/"
  - role: "Researchers & Academic Labs"
    icon: "solid globe"
    summary: "Engage with community peer review through Open Neuromorphic Research (ONR), expert-led workshops, and shared technical challenges."
    links:
      - label: "Companies & Research Labs Directory"
        url: "/neuromorphic-computing/organizations/"
      - label: "Open Neuromorphic Research (ONR)"
        url: "/neuromorphic-computing/research/"
      - label: "Key Challenges Mission Board"
        url: "/getting-involved/solving-neuromorphic-computings-key-challenges/"
      - label: "Watch Expert Workshops"
        url: "/workshops/"
glossary:
  - id: "aer"
    term: "Address-Event Representation (AER)"
    aliases: ["Address-Event Representation", "AER"]
    category: "Sensing & Routing"
    definition: "An asynchronous digital protocol that multiplexes sparse spikes onto shared interconnects by transmitting the address of each firing neuron or sensor pixel the instant an event occurs."
  - id: "bptt"
    term: "Backpropagation Through Time (BPTT)"
    aliases: ["Backpropagation Through Time", "BPTT"]
    category: "Models & Learning"
    definition: "A gradient-based training algorithm that unrolls a recurrent or spiking network across discrete timesteps, storing activation history in memory to assign credit backward in time."
  - id: "cmos"
    term: "Complementary Metal-Oxide-Semiconductor (CMOS)"
    aliases: ["Complementary Metal-Oxide-Semiconductor", "CMOS"]
    category: "Devices & Substrates"
    definition: "The standard silicon manufacturing technology used to build modern integrated circuits, supporting both clocked digital logic and low-power analog neuromorphic circuits."
  - id: "dvs"
    term: "Dynamic Vision Sensor (DVS)"
    aliases: ["Dynamic Vision Sensors", "Dynamic Vision Sensor", "DVS", "event cameras", "event camera"]
    category: "Sensing & Routing"
    definition: "An event-based camera whose pixels independently emit microsecond-timestamped polarity events (+1 or -1) whenever local log-intensity changes cross a threshold, avoiding redundant frames."
  - id: "e-prop"
    term: "Eligibility Propagation (e-prop)"
    aliases: ["Eligibility Propagation", "e-prop"]
    category: "Models & Learning"
    definition: "An online learning algorithm for recurrent spiking neural networks that pairs local forward-in-time synaptic eligibility traces with broadcast error signals, avoiding BPTT's growing temporal memory overhead."
  - id: "event-driven-computation"
    term: "Event-Driven Computation"
    aliases: ["event-driven"]
    category: "Architecture & Silicon"
    definition: "An execution model in which circuits or algorithms perform active work only when an input change or spike arrives, scaling dynamic energy with signal sparsity."
  - id: "hdc-vsa"
    term: "Hyperdimensional Computing (HDC / VSA)"
    aliases: ["Hyperdimensional Computing", "Vector Symbolic Architectures", "HDC/VSA", "HDC", "VSA"]
    category: "Models & Learning"
    definition: "A brain-inspired paradigm that represents symbols and structures as wide, noise-resilient high-dimensional vectors manipulated via lightweight bundling, binding, and permutation operations."
  - id: "in-memory-computing"
    term: "In-Memory Computing (IMC)"
    aliases: ["analog in-memory computing", "in-memory computing", "AIMC", "IMC"]
    category: "Architecture & Silicon"
    definition: "Performing arithmetic such as weighted synaptic summation directly inside memory arrays (SRAM, Flash, RRAM, PCM, or FeFETs) using analog charge/conductance physics or in-array digital logic to minimize data movement."
  - id: "intermediate-representation"
    term: "Intermediate Representations & Exchange Formats"
    aliases: ["intermediate representations", "exchange formats", "interchange layers"]
    category: "Software & Toolchains"
    definition: "Vendor-neutral model formats, APIs, and compiler dialects (such as PyNN, NeuroML, the Neuromorphic Intermediate Representation (NIR), and MLIR-based dialects) that enable optional model portability across heterogeneous simulators and silicon targets without mandating a single hardware abstraction."
  - id: "lif-neuron"
    term: "Leaky Integrate-and-Fire (LIF) Neuron"
    aliases: ["Leaky Integrate-and-Fire", "LIF"]
    category: "Models & Learning"
    definition: "A foundational spiking neuron model that integrates weighted incoming spikes into a decaying membrane potential, emitting an output spike and resetting once potential crosses a threshold."
  - id: "membrane-potential"
    term: "Membrane Potential"
    aliases: ["membrane potential"]
    category: "Models & Learning"
    definition: "The internal state variable of a spiking neuron (analogous to voltage across a biological cell membrane or silicon capacitor) that integrates incoming weighted spikes and leaks over time."
  - id: "memristor"
    term: "Memristor"
    aliases: ["memristors", "memristor"]
    category: "Devices & Substrates"
    definition: "Typically a two-terminal resistive-switching device (often implemented as RRAM), alongside emerging three-terminal synaptic transistors, whose conductance changes with applied voltage or current history and persists without power to enable dense non-volatile synaptic storage."
  - id: "near-memory-computing"
    term: "Near-Memory Computing"
    aliases: ["near-memory computing", "near-memory"]
    category: "Architecture & Silicon"
    definition: "An architectural layout that distributes fast on-chip memory (typically SRAM) directly beside parallel compute cores to minimize data-movement energy while retaining conventional digital arithmetic outside the memory bitcells."
  - id: "neuromorphic-benchmarking"
    term: "Neuromorphic Benchmarking"
    aliases: ["NeuroBench"]
    category: "Software & Toolchains"
    definition: "Standardized evaluation methodology, exemplified by harnesses such as NeuroBench, that separates hardware-independent algorithm metrics (accuracy, sparsity, footprint, effective synaptic operations) from end-to-end system energy, power, and latency."
  - id: "neuromorphic-chip"
    term: "Neuromorphic Chip"
    aliases: ["neuromorphic chips", "neuromorphic processors", "neuromorphic processor", "neuromorphic chip"]
    category: "Architecture & Silicon"
    definition: "A processor inspired by neural organization or dynamics, spanning analog/mixed-signal VLSI, event-driven or many-core digital spiking ASICs, in-memory arrays, and brain-inspired near-memory silicon."
  - id: "neuromorphic-engineering"
    term: "Neuromorphic Engineering"
    aliases: ["neuromorphic engineering"]
    category: "Architecture & Silicon"
    definition: "The interdisciplinary field founded in the late 1980s uniting neuroscience, electrical engineering, computer science, and physics to build bio-inspired sensing and computing systems."
  - id: "neuromorphic-photonics"
    term: "Neuromorphic Photonics"
    aliases: ["neuromorphic photonics"]
    category: "Devices & Substrates"
    definition: "Hardware that encodes, routes, and processes neural signals using optical pulses in waveguides or resonators rather than electrical currents for ultra-high bandwidth and low latency."
  - id: "non-volatile-synaptic-memory"
    term: "Non-Volatile Synaptic Memory (RRAM, PCM, FeFET)"
    aliases: ["resistive random-access memory", "phase-change memory", "ferroelectric FETs", "RRAM", "PCM", "FeFETs", "FeFET"]
    category: "Devices & Substrates"
    definition: "Devices retaining programmable synaptic weights without power via insulator resistance switching (RRAM), chalcogenide phase transitions (PCM), or persistent ferroelectric gate polarization (FeFET)."
  - id: "refractory-period"
    term: "Refractory Period"
    aliases: ["refractory period"]
    category: "Models & Learning"
    definition: "A brief recovery window immediately after a neuron emits a spike during which it typically ignores or resists incoming inputs, limiting maximum firing rate and stabilizing network activity."
  - id: "stdp"
    term: "Spike-Timing-Dependent Plasticity (STDP)"
    aliases: ["Spike-Timing-Dependent Plasticity", "STDP"]
    category: "Models & Learning"
    definition: "A local learning rule that strengthens or weakens a synapse according to the relative arrival timing of presynaptic and postsynaptic spikes without global backpropagated gradients."
  - id: "snn"
    term: "Spiking Neural Network (SNN)"
    aliases: ["Spiking Neural Networks", "Spiking Neural Network", "SNNs", "SNN"]
    category: "Models & Learning"
    definition: "Neural networks communicating through discrete spike events over continuous time or clocked digital timesteps, encoding temporal structure in firing rates, spike order, or exact spike timing."
  - id: "sram"
    term: "Static Random-Access Memory (SRAM)"
    aliases: ["SRAM"]
    category: "Devices & Substrates"
    definition: "Fast, volatile on-chip memory built from standard CMOS transistors that stores synaptic weights and neuron state close to compute cores, requiring standby power to retain data."
  - id: "subthreshold-operation"
    term: "Subthreshold Operation"
    aliases: ["subthreshold"]
    category: "Devices & Substrates"
    definition: "Biasing CMOS transistors below their switching threshold where tiny diffusion currents follow exponential current–voltage physics analogous to biological ion channels for microwatt analog dynamics."
  - id: "surrogate-gradient-learning"
    term: "Surrogate Gradient Learning"
    aliases: ["surrogate gradients", "surrogate-gradient", "surrogate derivatives"]
    category: "Models & Learning"
    definition: "A training method enabling backpropagation through time in SNNs by substituting a smooth differentiable curve for the discontinuous spike threshold during the backward pass."
  - id: "synapse"
    term: "Synapse"
    aliases: ["synapses", "synapse"]
    category: "Models & Learning"
    definition: "The weighted connection between neurons determining the strength and sign (excitatory or inhibitory) of transmitted spikes, stored locally in SRAM, capacitors, or non-volatile devices."
  - id: "synaptic-plasticity"
    term: "Synaptic Plasticity"
    aliases: ["synaptic plasticity", "local plasticity"]
    category: "Models & Learning"
    definition: "The capacity of synaptic connections to strengthen, weaken, or rewire in response to activity, enabling continual on-device adaptation to sensor drift or new environments."
  - id: "von-neumann-bottleneck"
    term: "Von Neumann Bottleneck"
    aliases: ["von Neumann bottleneck"]
    category: "Architecture & Silicon"
    definition: "The throughput and energy penalty caused by separating memory from compute across shared interconnects, forcing continuous data shuttling between DRAM, caches, and processors."
faqs:
  - question: "Will neuromorphic chips replace GPUs for Large Language Models (LLMs)?"
    answer: "Not in the near term. Training and serving dense, multi-billion-parameter Transformers rely on massive off-chip HBM capacity and dense matrix throughput where GPUs and tensor accelerators excel. Neuromorphic hardware targets a complementary regime of continuous, sparse, real-time sensory processing, closed-loop control, and low-power on-device adaptation. However, sparse event-driven sequence models, temporal-kernel architectures (such as BrainChip's TENNs), and MatMul-free ternary recurrent language models (demonstrating roughly 10× lower energy per token than edge-GPU Transformer baselines at the 370M-parameter scale on multi-chip Loihi 2 hardware in preprint evaluations) represent an active research bridge."
  - question: "Are neuromorphic computers the same as quantum computers?"
    answer: "No. Gate-model quantum computers exploit qubit superposition and entanglement to tackle specialized algebraic, cryptographic, or quantum-simulation problems, whereas mainstream neuromorphic systems are room-temperature CMOS or emerging-device processors inspired by biological neural circuits for adaptive, low-power sensory intelligence and control. While a small frontier niche explores cryogenic superconducting spiking circuits and quantum reservoir computing, the two fields address largely distinct computational regimes."
  - question: "Is neuromorphic computing only about Spiking Neural Networks (SNNs)?"
    answer: "No. While Spiking Neural Networks are the most widely deployed model on event-driven chips, the broader field spans event-based vision and audio sensing, subthreshold analog VLSI, in-memory and brain-inspired near-memory architectures, predictive coding, Hyperdimensional Computing (HDC/VSA), physical reservoir computing, oscillatory networks, and biohybrid interfaces."
  - question: "How much energy does neuromorphic hardware actually save in practice?"
    answer: "Savings depend heavily on signal sparsity and whether you measure core silicon alone or the full system. On sparse streaming tasks such as always-on keyword spotting, radar gesture detection, or event-camera tracking, neuromorphic edge processors can cut active inference power by an order of magnitude or more compared with duty-cycled microcontrollers. However, on dense frame-based workloads, or whenever sensor I/O, host wake-ups, and static SRAM leakage dominate, system-level gains shrink dramatically, which is why standardized full-system benchmarks such as NeuroBench are essential."
  - question: "What is the difference between neuromorphic computing, in-memory computing (IMC), and near-memory computing?"
    answer: "Neuromorphic computing is the broader architectural paradigm drawing on biological locality, sparsity, and temporal dynamics. Near-memory computing keeps digital SRAM directly beside parallel neural cores (spanning asynchronous spiking cores like Loihi 2, event-based neural processors like Akida, and deterministic non-spiking inference arrays like NorthPole) to cut data-movement distance while preserving exact digital arithmetic. In-memory computing (IMC) goes a step further by computing inside the memory array itself: analog IMC (AIMC) executes weighted summations physically inside SRAM or non-volatile crossbar arrays (RRAM, PCM, FeFET) via charge- or conductance-based analog physics (such as Ohm's and Kirchhoff's laws), trading deterministic precision for higher synaptic density, while digital IMC executes logic directly inside SRAM bitcells."
  - question: "Do I need specialized hardware or a neuroscience background to get started?"
    answer: "No. Anyone comfortable with Python and standard deep learning libraries such as PyTorch or JAX can experiment with spiking and brain-inspired models on a regular laptop or GPU using open tools like snnTorch, Norse, SpikingJelly, NGC-Learn, AEStream, and NeuroBench. Neuroscience intuition is helpful for exploring local plasticity or analog circuits, but it is not a prerequisite to get started."
  - question: "Can I access or prototype on neuromorphic hardware today?"
    answer: "Yes, across three complementary paths. First, open-source Register-Transfer Level (RTL), FPGA, and open-silicon flows (such as ODIN, ReckOn, TENNLab FPGA, RANC, ModNEF, and open-PDK shuttles like Tiny Tapeout) run on inexpensive off-the-shelf FPGA boards or shared silicon. Second, academic hubs, vendor clouds, and research programs provide remote access to platforms including BrainScaleS-2 (via EBRAINS), SpiNNaker2, BrainChip's Akida Cloud, and Intel Loihi 2 (via INRC, though Lava's May 2026 archival means Loihi tooling is transitioning toward Intel's next-generation SDK). Third, commercial edge developer kits (from vendors such as BrainChip, SynSense, and Innatera) and event cameras are available off the shelf."
---

## What Is Neuromorphic Computing? {#what-is-neuromorphic-computing}

**Neuromorphic computing** is a brain-inspired approach to computing that designs hardware, sensors, and algorithms around co-located memory, parallel processing, and sparse, event-driven communication.[^christensen2022] Rather than shuttling dense blocks of data back and forth between separate memory and processor chips on a fixed clock, neuromorphic systems process information locally and continuously as changes occur, spanning microwatt-to-milliwatt edge devices, large-scale brain-inspired research clusters, and emerging non-silicon and biohybrid physical substrates.[^christensen2022][^mehonic2024]

> **Neuromorphic Computing in 60 Seconds**
>
> 1. **Compute lives beside memory:** Instead of burning energy moving data between separate memory and processor chips, neuromorphic systems distribute memory directly inside parallel neural units or physical device states.
> 2. **Events replace redundant frames:** Neuromorphic sensors and processors act only when meaningful changes or spikes arrive, staying quiet when an input stream is static.
> 3. **Co-design spans the full stack:** Real efficiency gains come from pairing specialized substrates, event-based sensors, temporal algorithms, and open compiler toolchains rather than copying biology blindly.

Carver Mead coined the term in the late 1980s, working alongside pioneers such as Misha Mahowald, to describe subthreshold analog Very-Large-Scale Integration (VLSI) circuits whose transistor physics directly emulated ion channels, silicon retinas, neurons, and synapses. From those analog foundations, the field progressed through asynchronous Address-Event Representation (AER) routing and Dynamic Vision Sensors (event cameras) in the 1990s and 2000s, scaled to million-neuron digital and mixed-signal research platforms such as SpiNNaker, BrainScaleS, TrueNorth, and Loihi in the 2010s, and expanded in the 2020s into commercial edge processors, standardized open benchmarks, and billion-neuron multi-chip clusters.[^christensen2022][^mehonic2024] Today, neuromorphic computing encompasses event-driven and hybrid digital silicon, brain-inspired near-memory accelerators, event-based sensors, emerging non-volatile, photonic, spintronic, and biohybrid substrates, open compiler toolchains, and brain-inspired learning algorithms.[^christensen2022][^mehonic2024]

At its core, neuromorphic engineering addresses a fundamental physical limitation of conventional computers: the **von Neumann bottleneck**. In standard processors, instructions and data shuttle continuously between separate memory banks and arithmetic units over energy-hungry interconnects. Biological brains operate under completely different physical constraints. The human brain coordinates roughly 86 billion neurons and hundreds of trillions of synapses within an estimated 20-watt metabolic budget by interleaving memory directly with computation, communicating via sparse asynchronous spikes, and updating local state only when new information arrives.[^christensen2022] While wet electrochemistry is not directly comparable to gigahertz silicon switching, those organizational principles of locality, sparsity, and continuous-time dynamics serve as powerful architectural blueprints.

Today, neuromorphic systems address two complementary operational frontiers: **ultra-low-power edge intelligence** handling continuous sensory streams within microwatt-to-milliwatt budgets and sub-millisecond latency, and **large-scale neuromorphic computing** networking hundreds or thousands of chips for brain-scale neural simulation, sparse graph search, and combinatorial optimization. Alongside these silicon frontiers, longer-horizon physical and biohybrid substrates compute natively in optics, magnetism, ionic matter, and living neural interfaces.[^mehonic2024][^aimone2022]

Rather than a single homogeneous discipline, neuromorphic science sits at the intersection of seven foundational knowledge domains: **Neuroscience & Biology**, **Electrical & Computer Engineering**, **Computing & Artificial Intelligence**, **Physics & Materials Science**, **Mathematics, Statistics & Control Theory**, **Cognitive Science & Psychology**, and **Sensing & Sensor Systems**. Across these domains, projects combine independent choices of *computational principle*, *physical substrate*, and *relationship to biology*. While this guide focuses on the practical computing stack you can compare, simulate, and build with today, you can explore the full interdisciplinary archipelago in our [Research Landscape of Neuromorphic Science](/blog/research-landscape-neuromorphic-science/).

## Neuromorphic Computing vs. CPUs, GPUs, and Edge NPUs {#architecture-comparison}

Modern AI breakthroughs have been powered primarily by GPUs and tensor accelerators built for dense, batched linear algebra. Neuromorphic processors do not aim to replace GPUs for training trillion-parameter foundation models in data centers. Instead, they excel in a distinct operating regime defined by sparse temporal signals, continuous real-time streams, tight power ceilings, and fast single-event response, where their closest practical competitors at the edge are ultra-low-power microcontrollers and tinyML NPUs.[^ivanov2022][^zamanfarsa2026]

{{< image src="fig-1.jpg" alt="Architecture comparison showing data movement across separated off-chip memory buses in a traditional CPU and dense GPU/datacenter NPU accelerator versus co-located local memory and sparse packet routing across a 2D AER neural mesh in an event-driven neuromorphic processor." caption="Where data moves versus where it stays put: CPUs and GPUs shuttle weights across separated memory buses; neuromorphic cores keep weights local and route only sparse events. Christensen et al. (2022); Mehonic et al. (2024)." position="center" size="1024x" zoomable="true" >}}

The core difference comes down to **where data lives** and **when circuits wake up**. Traditional CPUs and datacenter GPUs move large arrays of numbers across shared off-chip buses on every synchronized clock cycle, even when most of an input scene has barely changed. Event-driven neuromorphic chips flip both habits: weights and neural state sit right inside distributed cores, and those cores perform work only when a new spike arrives.

### How the Architectures Differ

| Architecture | Memory Layout | Execution Style | Signal Format | Learning & Adaptation |
| :--- | :--- | :--- | :--- | :--- |
| **Traditional CPU** | Separate DRAM + caches | Clocked sequential threads | Dense 32/64-bit numbers | General software & classical ML |
| **GPU / Datacenter AI** | Off-chip HBM + central buffers | Synchronous dense batches | Primarily dense tensors (BF16 / FP16–FP4 / INT8) | Batched backpropagation |
| **Edge MCU / TinyML NPU** | On-chip SRAM/Flash + MAC array | Periodic frame wake/sleep | Quantized frames (INT8/INT4) | Offline training, static inference |
| **Event-Driven Neuromorphic** | Co-located inside neural cores | Event-triggered (asynchronous or clocked-sparse) | Sparse binary or graded spikes | Offline training + local on-chip plasticity (supported chips) |

A practical engineering nuance separates **core efficiency** from **full-system energy**. Fetching data from off-chip DRAM consumes orders of magnitude more energy than performing local arithmetic next to on-chip memory, which is why memory-compute co-location delivers dramatic picojoule-scale gains per synaptic operation. In deployed products, however, **total system power includes active (dynamic) power, standby (static leakage) power, sensor I/O, and host wake-ups**. Event-driven chips slash dynamic power when signals are sparse, but designers must still manage static retention leakage in volatile on-chip SRAM, or adopt non-volatile in-memory devices, to sustain microwatt standby budgets.[^mehonic2024]

For that reason, a growing architectural consensus treats neuromorphic silicon as a **heterogeneous coprocessor** rather than a standalone replacement for general-purpose computers.[^mehonic2024][^ivanov2022] Both commercial edge chips and open-source RISC-V or FPGA designs increasingly pair spiking cores with conventional microcontrollers on the same die, combining always-on event filtering with conventional host processing only when an event warrants waking the wider system.

### Where Each Architecture Wins

| Architecture | Typical Power | Response Latency | Best-Fit Workloads |
| :--- | :--- | :--- | :--- |
| **Traditional CPU** | Single-digit–100s W (desktop/server typically 10s–100s W) | Low control latency (cache-bound) | Operating systems, databases, branching logic, compilers |
| **GPU / Datacenter AI** | 100s–1,000+ W | High throughput; batch-oriented | LLM & foundation-model training, dense batched serving |
| **Edge MCU / TinyML NPU** | mW–100s mW active (µW–<1 mW sleep) | Milliseconds per frame window | Periodic frame-based audio, vision, and quantized tinyML |
| **Event-Driven Neuromorphic** | µW–single-digit W (edge); W–kW (clusters) | Microseconds to milliseconds (sub-ms for single-event response) | Always-on sparse sensing, event vision, robotics, biosignals, large-scale neural & graph simulation[^aimone2022] |

## How Neuromorphic Computing Works: The Full Stack {#full-stack}

Building a complete neuromorphic system requires co-design across four tightly coupled layers, from physical substrates and sensors up through algorithms, compilers, and benchmarks.[^christensen2022][^mehonic2024]

> **500 µs From Photon to Action: Tracing One Event in Real Time (Illustrative Loop)**
>
> 1. **t = 0 µs (Sensing):** A moving obstacle crosses pixel `(142, 88)` on a Dynamic Vision Sensor. That single pixel detects a brightness change and fires an address-event packet `(x=142, y=88, p=+1)`. Static background pixels stay silent.
> 2. **t = 15 µs (Readout & Routing):** The sensor readout interface and internal mesh deliver that packet exclusively to neural cores watching that patch of vision; most cores on the die remain idle.
> 3. **t = 25 µs (Silicon & Neuron Dynamics):** The receiving core reads its local synaptic weight from on-core memory, nudges a decaying internal voltage past threshold, and fires a spike.
> 4. **t = 250–500 µs (Action):** After propagating through subsequent layers and readout, output spikes issue an electronic avoidance command to a flight controller or actuator driver **before a standard 30 fps frame camera has even finished capturing its next 33 ms frame** (mechanical motor response takes longer).

### Hardware: Physical Substrates and Neuromorphic Chips

Neuromorphic and brain-inspired hardware spans a wide spectrum of circuit implementations and physical substrates, each making different trade-offs between biological fidelity, operating speed, programmability, energy efficiency, and manufacturing maturity:[^christensen2022][^mehonic2024]

- **Analog and Mixed-Signal CMOS VLSI:** Circuits built in standard CMOS (Complementary Metal-Oxide-Semiconductor, the mainstream silicon chip process) use transistor physics directly to emulate continuous-time membrane dynamics and synaptic currents alongside digital control and asynchronous Address-Event Representation (AER) routing. Real-time subthreshold platforms such as [DYNAP-SE2](/neuromorphic-computing/hardware/dynap-se2-institute-of-neuroinformatics/) and [TEXEL](/neuromorphic-computing/hardware/texel/) match biological millisecond timescales natively at microwatt power, whereas [BrainScaleS-2](/neuromorphic-computing/hardware/brainscales-2-universitat-heidelberg/) runs continuous-time analog dynamics roughly 1,000× faster than biological real time alongside embedded digital plasticity processors. Analog chips offer rich native dynamics and high energy efficiency while requiring calibration and hardware-aware training to manage device mismatch and noise.
- **Digital Event-Driven and Many-Core Silicon:** Digital neuromorphic processors build neural cores and fast on-chip SRAM in standard CMOS or FPGA fabrics, trading native analog physics for deterministic execution, programmable neuron models, and mainstream foundry scaling. Prominent single-chip platforms span academic many-core architectures ([SpiNNaker2](/neuromorphic-computing/hardware/spinnaker-2-university-of-dresden/)[^scholze2026]), industrial and research digital processors ([Loihi 2](/neuromorphic-computing/hardware/loihi-2-intel/) and imec's RISC-V-based [SENeCA](/neuromorphic-computing/hardware/seneca-imec/)), and commercial event-based edge chips ([Akida](/neuromorphic-computing/hardware/akida-brainchip/), including the AKD1500 co-processor; [Xylo](/neuromorphic-computing/hardware/xylo-synsense/); and [Speck](/neuromorphic-computing/hardware/speck-synsense/), which co-integrates an on-die analog DVS pixel array directly with asynchronous digital spiking CNN cores). At the rack-scale frontier, multi-chip systems push these digital fabrics past a billion neurons, led by Intel's 1,152-chip Hala Point system (1.15 billion neurons and 128 billion synapses at Sandia National Laboratories) and Zhejiang University's Darwin Monkey ("Wukong") system (combining 960 Darwin3 chips[^ma2024] to exceed 2 billion spiking neurons and 100 billion synapses). Large multi-board SpiNNaker2[^scholze2026] clusters are similarly deployed at Sandia National Laboratories (NERL Braunfels, ~175 million neurons), UTSA (THOR, >393 million neurons), and Forschungszentrum Jülich (the 90-board, 4,320-chip, 656,640-core JUBIS system built by Sparxity, formerly SpiNNcloud).
- **Open-Source Hardware and Open Silicon:** Openly licensed designs let researchers inspect, modify, and deploy neuromorphic circuits without proprietary barriers, spanning open Verilog processors ([ODIN](/neuromorphic-computing/hardware/odin-frenkel/) and [ReckOn](/neuromorphic-computing/hardware/reckon-frenkel/)), permissively licensed spiking accelerators for RISC-V SoCs (such as ETH Zürich's PULP Sparse Neural Engine), and open FPGA stacks (covered under Software Toolchains below). Emerging open-silicon flows are extending this openness to compact neuromorphic test blocks and research prototypes, combining synchronous open Electronic Design Automation (EDA) tools and open Process Design Kits (PDKs) (OpenLane/OpenROAD on SkyWater 130 nm and IHP 130 nm, plus shared shuttles like Tiny Tapeout) with open asynchronous EDA toolchains (such as Yale's ACT toolkit for clockless circuits and event routing).
- **Hybrid, Near-Memory, and In-Memory Architectures:** Cross-paradigm chips such as [Tianjic](/neuromorphic-computing/hardware/tianjic-tsinghua-university/) unify spiking and conventional ANN execution on a shared fabric. It is also useful to distinguish **near-memory computing** from **analog in-memory computing (AIMC)**: near-memory architectures such as [NorthPole](/neuromorphic-computing/hardware/northpole-ibm/) (evolving from earlier spiking spatial designs like [TrueNorth](/neuromorphic-computing/hardware/truenorth-ibm/)) eliminate off-chip DRAM traffic by interleaving digital SRAM tightly beside parallel compute cores for deterministic, non-spiking neural inference, whereas AIMC executes weighted summation physically inside memory crossbars via Ohm's and Kirchhoff's laws, achieving extreme synaptic density while contending with analog noise, conductance drift, and ADC/DAC peripheral overhead.[^mehonic2024]
- **Emerging Non-Volatile Memory and Crossbar Devices:** Beyond volatile SRAM, researchers investigate resistive random-access memory (memristors/RRAM), phase-change memory (PCM), and ferroelectric FETs (FeFETs) to store synaptic weights densely as persistent physical conductance states for non-volatile in-memory computing, alongside volatile threshold-switching materials for compact artificial neurons.[^mehonic2024][^mehonic2020]
- **Beyond-Silicon Physical and Biohybrid Substrates:** Looking past conventional electronics, neuromorphic photonics uses optical pulses in waveguides and resonators for ultra-high-bandwidth, low-latency processing; spintronic junctions, stochastic devices, and self-assembled nanowire meshes harness intrinsic magnetism, noise, or material dynamics for physical reservoirs and optimization; cryogenic superconducting circuits explore ultrafast Josephson-junction spiking; and organic electrochemical transistors and biohybrid interfaces couple engineered neural circuits directly with living biological tissue.[^christensen2022][^mehonic2024]

Compare open-source, academic, and commercial platforms side-by-side in the [Representative Hardware Snapshot](#hardware-snapshot) below or browse the full [Neuromorphic Hardware Guide](/neuromorphic-computing/hardware/).

### Event-Based Sensing

An event-driven neuromorphic processor achieves its full efficiency advantage when paired with sensors that produce sparse events natively instead of dense frames. Conventional cameras capture every pixel at a fixed frame rate (such as 30 or 60 Hz), transmitting redundant background data when nothing moves and suffering motion blur during rapid motion.

**Dynamic Vision Sensors (DVS)**, commonly called event cameras, operate asynchronously at the pixel level: each pixel independently emits an event containing its `(x, y)` coordinate, microsecond timestamp, and polarity (`+1` or `-1`) only when its log-intensity changes beyond a threshold.[^gallego2022] This yields microsecond temporal resolution, high dynamic range exceeding 120 dB, and minimal motion blur. At the same time, event cameras introduce distinct trade-offs: rapid camera shake across heavily textured scenes can saturate readout bandwidth with millions of events per second, completely static scenes produce no texture without camera motion or hybrid frame-plus-event pixels, and pixel density still trails commodity smartphone image sensors.[^gallego2022] Analogous bio-inspired principles drive **silicon cochleas** for sparse auditory frequency decomposition, **neuromorphic tactile skins** for robotic slip and force detection, and **event-based radar and olfactory sensors** for low-power environmental monitoring.[^bartolozzi2022]

{{< image src="fig-3.jpg" alt="Comparison of a 30 fps frame camera capturing discrete full-grid snapshots of a rising bright disk and static pillar separated by 33 ms gaps versus a Dynamic Vision Sensor producing a continuous space-time ribbon of cyan ON (+1) leading-edge and orange OFF (-1) trailing-edge events with near-zero output on static background." caption="A frame camera samples every pixel on a fixed clock; a DVS sensor fires only where brightness is actually changing. Gallego et al. (2022)." position="center" size="1024x" zoomable="true" >}}

### Spiking Neural Networks and Brain-Inspired Learning

The foundational computational unit in most event-driven neuromorphic models is the **spiking neuron**, most commonly modeled as a **Leaky Integrate-and-Fire (LIF)** unit.[^eshraghian2023] Unlike an artificial neuron in a conventional deep network, which computes a stateless weighted sum and outputs a continuous number on every pass, a LIF neuron maintains an internal **membrane potential** (analogous to voltage across a cell membrane or charge stored on a capacitor) that accumulates incoming signals over time.

Under the hood, the mathematics of a LIF neuron reduces to one simple dynamical rule: each incoming spike bumps the neuron's internal potential up (excitatory) or down (inhibitory) according to its **synaptic weight**, that potential continuously leaks back toward rest between spikes, and crossing a firing threshold triggers a discrete output spike, a reset, and a brief **refractory period** during which new inputs are typically ignored.[^eshraghian2023][^pfeiffer2018] Remarkably, that same rule connects three disciplines at once: electrical engineers recognize a simple resistor-capacitor (RC) low-pass filter, neuroscientists recognize classic cell-membrane physics, and AI researchers recognize a compact recurrent state update that tracks time in constant memory.

That mathematical kinship is also bridging neuromorphic computing with modern AI sequence modeling. Much like emerging **State-Space Models (SSMs)**, temporal-kernel networks (such as BrainChip's TENNs)[^pei2024], and linear-attention architectures, leaky spiking neurons summarize temporal history inside a fixed-size recurrent state rather than growing attention caches over long sequences, while adding event-driven sparsity so chips only spend energy when neurons actually fire.

Similarly, MatMul-free ternary language models using linear gated recurrent units replace dense matrix multiplications with additions and fixed-size recurrent state; mapped onto multi-chip Intel Loihi 2 hardware, a 370M-parameter model achieved ~10× lower energy per token for autoregressive generation than edge-GPU Transformer baselines in preprint evaluations (with energy measured on multi-chip hardware and throughput derived with ~20% inter-chip overhead).[^zhu2025]

Maintaining internal state over time allows spike trains to encode information in several distinct ways: **rate coding** (average firing frequency), **temporal coding** (exact spike arrival times or time-to-first-spike), **rank-order coding** (relative firing order across a neuron population), and **graded spikes** (discrete events carrying multi-bit payload values).[^eshraghian2023]

{{< image src="fig-4.jpg" alt="Two-panel diagram showing Leaky Integrate-and-Fire (LIF) neuron membrane dynamics with excitatory and inhibitory spikes, threshold reset, and refractory period in Panel A, and four spike coding schemes (rate, time-to-first-spike, rank-order, and graded spikes) in Panel B." caption="(A) A LIF neuron's membrane potential rises with input, decays over time, and fires once it crosses threshold. (B) Four ways a spike train can carry information. Pfeiffer & Pfeil (2018); Eshraghian et al. (2023)." position="center" size="720x" zoomable="true" >}}

Training and adapting spiking models spans a three-tier spectrum trading off offline accuracy against on-chip memory and locality:

- **Offline Surrogate Gradients and ANN-to-SNN Conversion:** Most production SNNs are trained offline in standard deep learning frameworks using backpropagation through time (BPTT) with smooth surrogate derivatives replacing the sharp spike threshold, or by converting pre-trained artificial neural networks into rate-coded spiking equivalents before deploying quantized weights onto silicon.[^eshraghian2023][^pfeiffer2018] Because exact BPTT must retain full step-by-step activation history in memory, it is generally performed on GPUs rather than directly on edge chips.
- **Online Gradient Approximations (`e-prop`):** Bridging deep learning accuracy and edge hardware constraints, **Eligibility Propagation (`e-prop`)** replaces backward unrolling with local, forward-in-time synaptic memory traces paired with real-time broadcast error signals.[^bellec2020] That eliminates growing temporal history buffers and enables recurrent spiking networks to train directly on ultra-low-power silicon, as demonstrated in open hardware such as [ReckOn](/neuromorphic-computing/hardware/reckon-frenkel/).
- **Local Plasticity and On-Chip Adaptation:** Hardware designed for unsupervised or reward-modulated continual learning uses biologically inspired local rules such as Spike-Timing-Dependent Plasticity (STDP), Hebbian updates, and reward-modulated three-factor rules (combining presynaptic activity, postsynaptic activity, and a modulatory reward or error signal).[^khacef2023] Local updates allow edge devices to adapt continuously to sensor drift, hardware variation, or new environments without cloud connectivity.

> **Why so many brain-inspired approaches?**
>
> Not every brain-inspired algorithm relies on standard LIF spikes. Alternative paradigms each make a distinct bet on where to spend scarce power and numerical precision, targeting specific bottlenecks in conventional backpropagation-based deep learning.

Key brain-inspired paradigms active alongside SNNs include:

- **Predictive Coding (and Active Inference):** Infers local neural states and propagates only layer-by-layer prediction errors (*"what did I expect, and how wrong was I?"*), addressing the non-locality of global backpropagated gradients (explored in open JAX toolkits such as [NGC-Learn](/neuromorphic-computing/software/snn-frameworks/ngc-learn/)); related active-inference frameworks extend inference-driven models directly to decision-making and closed-loop action.[^song2024][^lee2024]
- **Vector Symbolic Architectures (VSA) / Hyperdimensional Computing (HDC):** Trades fine numerical precision for strong noise resilience and fast symbolic composition by computing over wide, high-dimensional random vectors well suited to stochastic and in-memory hardware.[^heddes2024]
- **Reservoir Computing:** Skips the high cost of training recurrent temporal weights altogether (as in Echo State Networks and Liquid State Machines), reading out directly from the rich natural dynamics of a fixed nonlinear network or physical substrate.[^christensen2022]
- **Oscillatory Neural Networks:** Solves pattern-matching and combinatorial optimization problems through coupled phase and frequency synchronization rather than conventional arithmetic.[^christensen2022][^delacour2023]
- **Stochastic and Probabilistic Computing:** Treats intrinsic thermal, electrical, or device-level noise as a computational resource rather than an error to suppress, supporting probabilistic sampling, uncertainty representation, and physical Ising-machine optimization.[^mehonic2024][^aimone2022]

### Software Toolchains, Interoperability, and Benchmarks

Software usability has historically been one of the sharpest bottlenecks in neuromorphic adoption. Today, a maturing open-source ecosystem bridges mainstream machine learning workflows and specialized hardware backends across six core layers (explored interactively in the [Software & Interoperability Directory](#software-stack) below and cataloged in the [Neuromorphic Software Guide](/neuromorphic-computing/software/)):

1. **[SNN Frameworks](/neuromorphic-computing/software/snn-frameworks/):** Python libraries built on PyTorch, JAX, or dedicated array backends (such as [snnTorch](/neuromorphic-computing/software/snn-frameworks/snntorch/), [Norse](/neuromorphic-computing/software/snn-frameworks/norse/), SpikingJelly, [BindsNET](/neuromorphic-computing/software/snn-frameworks/bindsnet/), [Rockpool](/neuromorphic-computing/software/snn-frameworks/rockpool/), [Sinabs](/neuromorphic-computing/software/snn-frameworks/sinabs/), [Spyx](/neuromorphic-computing/software/snn-frameworks/spyx/), [Nengo](/neuromorphic-computing/software/snn-frameworks/nengo/), and [hxtorch](/neuromorphic-computing/software/snn-frameworks/hxtorch/)) for rapid prototyping, surrogate-gradient training, and hardware deployment.[^eshraghian2023]
2. **[Simulators](/neuromorphic-computing/software/simulators/):** High-performance spiking and circuit-level simulators (including [Auryn](/neuromorphic-computing/software/simulators/auryn/), [ARCANA](/neuromorphic-computing/software/simulators/arcana/), [Brian2](/neuromorphic-computing/software/snn-frameworks/brian/), [NEST](/neuromorphic-computing/software/snn-frameworks/nest/), and [GeNN](/neuromorphic-computing/software/snn-frameworks/genn/)) prioritizing biophysical detail, analog device-mismatch modeling, or GPU-accelerated population scale,[^zamanfarsa2026] alongside open device-to-algorithm toolkits such as IBM's AIHWKIT and Sandia's CrossSim for modeling analog and non-volatile in-memory crossbars.[^mehonic2024]
3. **[Event-Based Data Tools](/neuromorphic-computing/software/data-tools/):** Open libraries and workbenches such as [AEStream](/neuromorphic-computing/software/data-tools/aestream/) and [AugurRS](/neuromorphic-computing/software/data-tools/augur-rs/) for streaming, decoding, visualizing, and transforming event-camera and neuromorphic sensor data without proprietary SDK lock-in.
4. **[Compilers & Intermediate Representations](/neuromorphic-computing/software/compilers/):** Translating models across neuromorphic platforms is an active, evolving effort.

   > **Two needs, both active right now**
   >
   > - **New hardware needs room to be different.** Custom plasticity rules, novel coding schemes, and substrate-specific physics are still what makes each new platform worth building, and direct, purpose-built toolchains are how researchers move fastest here.
   > - **Comparing and porting across platforms needs common ground.** Shared formats mean a new chip or framework doesn't need its own one-off translator for every tool it wants to talk to.
   >
   > Both are visibly in motion: direct frameworks keep shipping for new silicon, and shared formats keep gaining adopters for the workflows that need them.

   Computational neuroscience workflows use long-standing exchange interfaces and domain-specific languages including **PyNN** (a simulator-independent Python API targeting platforms such as SpiNNaker and BrainScaleS), **NeuroML** (an XML/Python format for biophysical models), and **[NESTML](/neuromorphic-computing/software/data-tools/nestml/)** (a modeling language and code-generation toolchain for custom spiking neuron and synapse dynamics).[^christensen2022] Algorithmic, ML, and deployment workflows explore complementary abstractions: composable spiking computation graphs such as Sandia's **[Fugu](/neuromorphic-computing/software/snn-frameworks/fugu/)**, continuous-time dynamical graph formats such as the **[Neuromorphic Intermediate Representation (NIR)](/neuromorphic-computing/software/data-tools/neuromorphic-intermediate-representation/)**, ONNX for hybrid pipelines, and MLIR-based compiler dialects like **[SNN-MLIR](/neuromorphic-computing/software/compilers/snn-mlir/)** (currently lowering feedforward spiking graphs toward bare-metal C and embedded targets)[^garciagener2026]. Carrying hardware-specific details through any shared format (weight quantization, axonal and synaptic delays, fan-in limits, and on-chip plasticity rules) remains an open problem.

   Downstream, models deploy through hardware runtimes and vendor SDKs such as **Samna** (paired with Sinabs/Rockpool), **Talamo**, and BrainChip's **MetaTF**. The archival of [Intel's Lava framework](/neuromorphic-computing/software/snn-frameworks/lava/) in May 2026, while next-generation Loihi tooling is developed, is a reminder of why vendor-neutral exchange layers and open compiler infrastructure matter: they reduce how much a team's work is at the mercy of any one vendor's roadmap.
5. **[FPGA Implementations](/neuromorphic-computing/software/fpga-implementations/):** Open Register-Transfer Level (RTL), architecture-exploration, and Python-to-Hardware Description Language (Python-to-HDL) synthesis stacks (such as [TENNLab FPGA](/neuromorphic-computing/hardware/tennlab-fpga/), RANC, and [ModNEF](/neuromorphic-computing/hardware/modnef/)) enabling researchers to prototype custom spiking processors and RISC-V-coupled neuromorphic accelerators without ASIC tape-out costs.[^zamanfarsa2026]
6. **[Benchmarks](/neuromorphic-computing/software/benchmarks/):** Standardized harnesses such as **[NeuroBench](/neuromorphic-computing/software/benchmarks/neurobench/)** separate hardware-independent **Algorithm Track** metrics (accuracy, footprint, sparsity, effective synaptic operations) from hardware-level **System Track** measurements (energy per inference, power, and latency) so neuromorphic solutions can be compared fairly against conventional ML baselines.[^yik2025]

{{< image src="fig-5.svg" alt="Diagram contrasting coupled M-by-N point-to-point bridges against a decoupled M-plus-N shared interchange layer, paired with a four-stage neuromorphic pipeline from authoring through PyNN, NeuroML, and NIR and compiler runtimes to silicon targets and dual-track NeuroBench evaluation." caption="Point-to-point bridges between every framework and every chip don't scale; shared formats like PyNN, NeuroML, and NIR let new platforms join without each one needing its own translator. Christensen et al. (2022); Yik et al. (2025); Zaman Farsa et al. (2026)." position="center" size="1024x768" zoomable="true" >}}

## Real-World Applications and Open Challenges {#applications-and-challenges}

### Real-World Applications {#real-world-applications}

Neuromorphic computing is transitioning from isolated laboratory prototypes into targeted edge deployments, scientific accelerators, and specialized physical interfaces where conventional processors hit power, thermal, bandwidth, or latency ceilings:

- **Always-On Edge AI and IoT:** Sub-milliwatt keyword spotting, acoustic scene classification, gesture sensing, radar presence detection, and vibration-based predictive maintenance on battery-powered microcontrollers and wearables.[^christensen2022][^mehonic2024]
- **Autonomous Robotics and Drones:** Closed-loop vision and motor control coupling DVS event cameras with spiking processors for microsecond obstacle avoidance, optical flow estimation, and tactile manipulation under high-speed motion or harsh lighting.[^gallego2022][^bartolozzi2022]
- **Healthcare, Biosignals, and Neural Interfaces:** Continuous, private on-device decoding of ECG, EMG, and EEG waveforms for arrhythmia detection, seizure prediction, adaptive neuroprosthetics, and biohybrid or implantable brain-computer interfaces constrained by strict thermal dissipation limits.[^christensen2022][^bartolozzi2022]
- **Aerospace, Optics, and Scientific Computing:** Low-SWaP (size, weight, and power) onboard satellite vision and radio resource management, high-bandwidth optical signal processing on photonic platforms, and non-cognitive scientific workloads including sparse graph search, physical combinatorial optimization, stochastic differential equations, and large-scale computational neuroscience simulation.[^aimone2022]

### Open Challenges and Limitations {#open-challenges}

Major open challenges cut across every layer of the neuromorphic landscape, from silicon engineering to learning theory, materials physics, embodiment, and community alignment:[^christensen2022][^mehonic2024]

- **Scaling Local Learning and Native Temporal Algorithms:** Bridging the accuracy gap between global backpropagation and biologically inspired local learning, predictive coding, continual lifelong adaptation, and genuinely sparse event-driven algorithms that do not merely retrofit frame-based deep learning.
- **Silicon Scaling, Static Power, and Full-System Benchmarks:** Overcoming on-chip memory density limits and volatile SRAM retention leakage while proving end-to-end system gains (including sensor I/O and host wake-up overhead) against heavily optimized quantized tinyML microcontrollers and mobile NPUs on standardized harnesses like [NeuroBench](/neuromorphic-computing/software/benchmarks/neurobench/).[^yik2025]
- **Moving Beyond-CMOS Substrates From Devices to Systems:** Translating lab-scale breakthroughs in memristors, spintronics, neuromorphic photonics, organic/ionic electronics, and superconducting circuits into reliable systems by managing device variability, endurance, optical-to-electrical conversion, or cryogenic overhead.[^mehonic2024]
- **Maturing Toolchains for Both Research and Deployment:** Research keeps innovating on substrate-specific abstractions, and product teams keep needing toolchain stability, open compiler infrastructure, and exchange layers that hold up through vendor SDK churn. Closing the gap between these two needs remains ongoing work.[^zamanfarsa2026]
- **Closed-Loop Embodiment, Bio-Integration, and Cross-Community Silos:** Advancing from static offline datasets to adaptive closed-loop robotics and long-term biocompatible neural interfaces, while connecting physicists, circuit designers, ML engineers, cognitive scientists, and neurobiologists who still work largely in siloed communities with different metrics and vocabularies.

Open Neuromorphic works across these boundaries by coordinating the [Collaboration Network](/supporters/) of open-source maintainers, shared benchmarks, open interchange tools, and peer-reviewed publications. Explore active technical priorities on our [Key Challenges Mission Board](/getting-involved/solving-neuromorphic-computings-key-challenges/), read our [Research Landscape of Neuromorphic Science](/blog/research-landscape-neuromorphic-science/) to see how these communities intersect, or review open technical submissions through [Open Neuromorphic Research (ONR)](/neuromorphic-computing/research/).

## Selected References {#references}

*Access status and verified reuse licenses are listed individually for each reference below. Note that open-access availability does not automatically cover third-party figures or excerpts within an article; verify figure-level credit lines before reusing individual illustrations.*

[^christensen2022]: Christensen, D. V. et al. "2022 roadmap on neuromorphic computing and engineering." *Neuromorphic Computing and Engineering* 2(2), 022501 (2022). [doi:10.1088/2634-4386/ac4a83](https://doi.org/10.1088/2634-4386/ac4a83) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^mehonic2024]: Mehonic, A. et al. "Roadmap to neuromorphic computing with emerging technologies." *APL Materials* 12(10), 109201 (2024). [doi:10.1063/5.0179424](https://doi.org/10.1063/5.0179424) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^ivanov2022]: Ivanov, D., Chezhegov, A., Kiselev, M., Grunin, A. & Larionov, D. "Neuromorphic artificial intelligence systems." *Frontiers in Neuroscience* 16, 959626 (2022). [doi:10.3389/fnins.2022.959626](https://doi.org/10.3389/fnins.2022.959626) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^zamanfarsa2026]: Zaman Farsa, E., Ilkhani, A., Reichenbach, M., Yousefzadeh, A., Ahmadi, A., Serb, A. & Harkin, J. "GPU and RISC-V acceleration for neuromorphic computing based on spiking neural networks: taxonomy, comparison, and open challenges." *Neuromorphic Computing and Engineering* 6(3), 032003 (2026). [doi:10.1088/2634-4386/aea4eb](https://doi.org/10.1088/2634-4386/aea4eb) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^scholze2026]: Scholze, S. et al. "The SpiNNaker2 chip: a many-core platform for flexible and scalable brain-inspired computing." *arXiv preprint arXiv:2607.24396* (2026). [doi:10.48550/arXiv.2607.24396](https://doi.org/10.48550/arXiv.2607.24396) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^ma2024]: Ma, D. et al. "Darwin3: a large-scale neuromorphic chip with a novel ISA and on-chip learning." *National Science Review* 11(5), nwae102 (2024). [doi:10.1093/nsr/nwae102](https://doi.org/10.1093/nsr/nwae102) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^mehonic2020]: Mehonic, A. et al. "Memristors: From In-Memory Computing, Deep Learning Acceleration, and Spiking Neural Networks to the Future of Neuromorphic and Bio-Inspired Computing." *Advanced Intelligent Systems* 2(11), 2000085 (2020). [doi:10.1002/aisy.202000085](https://doi.org/10.1002/aisy.202000085) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^gallego2022]: Gallego, G. et al. "Event-based vision: a survey." *IEEE Transactions on Pattern Analysis and Machine Intelligence* 44(1), 154–180 (2022). [doi:10.1109/TPAMI.2020.3008413](https://doi.org/10.1109/TPAMI.2020.3008413) (archival copy: [UZH ZORA](https://doi.org/10.5167/uzh-197707)) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^bartolozzi2022]: Bartolozzi, C., Indiveri, G. & Donati, E. "Embodied neuromorphic intelligence." *Nature Communications* 13, 1024 (2022). [doi:10.1038/s41467-022-28487-2](https://doi.org/10.1038/s41467-022-28487-2) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^pfeiffer2018]: Pfeiffer, M. & Pfeil, T. "Deep learning with spiking neurons: opportunities and challenges." *Frontiers in Neuroscience* 12, 774 (2018). [doi:10.3389/fnins.2018.00774](https://doi.org/10.3389/fnins.2018.00774) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^eshraghian2023]: Eshraghian, J. K. et al. "Training spiking neural networks using lessons from deep learning." *Proceedings of the IEEE* 111(9), 1016–1054 (2023). [doi:10.1109/JPROC.2023.3308088](https://doi.org/10.1109/JPROC.2023.3308088) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^pei2024]: Pei, Y. R. & Coenen, O. "PLEIADES: Building Temporal Kernels with Orthogonal Polynomials." *arXiv preprint arXiv:2405.12179* (v6, 2025; accepted at NeurIPS 2025). [doi:10.48550/arXiv.2405.12179](https://doi.org/10.48550/arXiv.2405.12179) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^zhu2025]: Zhu, R.-J., Zhang, Y., Abreu, S., Sifferman, E., Sheaves, T., Wang, Y., Richmond, D., Shrestha, S. B., Zhou, P. & Eshraghian, J. K. "Scalable MatMul-free Language Modeling." *arXiv preprint arXiv:2406.02528* (v7, 2025). [doi:10.48550/arXiv.2406.02528](https://doi.org/10.48550/arXiv.2406.02528) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^bellec2020]: Bellec, G., Scherr, F., Subramoney, A., Hajek, E., Salaj, D., Legenstein, R. & Maass, W. "A solution to the learning dilemma for recurrent networks of spiking neurons." *Nature Communications* 11, 3625 (2020). [doi:10.1038/s41467-020-17236-y](https://doi.org/10.1038/s41467-020-17236-y) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^khacef2023]: Khacef, L., Klein, P., Cartiglia, M., Rubino, A., Indiveri, G. & Chicca, E. "Spike-based local synaptic plasticity: a survey of computational models and neuromorphic circuits." *Neuromorphic Computing and Engineering* 3(4), 042001 (2023). [doi:10.1088/2634-4386/ad05da](https://doi.org/10.1088/2634-4386/ad05da) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^song2024]: Song, Y., Millidge, B., Salvatori, T., Lukasiewicz, T., Xu, Z. & Bogacz, R. "Inferring neural activity before plasticity as a foundation for learning beyond backpropagation." *Nature Neuroscience* 27(2), 348–358 (2024). [doi:10.1038/s41593-023-01514-1](https://doi.org/10.1038/s41593-023-01514-1) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^lee2024]: Lee, K., Dora, S., Mejias, J. F., Bohte, S. M. & Pennartz, C. M. A. "Predictive coding with spiking neurons and feedforward gist signaling." *Frontiers in Computational Neuroscience* 18, 1338280 (2024). [doi:10.3389/fncom.2024.1338280](https://doi.org/10.3389/fncom.2024.1338280) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^heddes2024]: Heddes, M., Nunes, I., Givargis, T., Nicolau, A. & Veidenbaum, A. "Hyperdimensional computing: a framework for stochastic computation and symbolic AI." *Journal of Big Data* 11(1), 145 (2024). [doi:10.1186/s40537-024-01010-8](https://doi.org/10.1186/s40537-024-01010-8) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^delacour2023]: Delacour, C., Carapezzi, S., Boschetto, G., Abernot, M., Gil, T., Azemard, N. & Todri-Sanial, A. "A mixed-signal oscillatory neural network for scalable analog computations in phase domain." *Neuromorphic Computing and Engineering* 3(3), 034004 (2023). [doi:10.1088/2634-4386/ace9f5](https://doi.org/10.1088/2634-4386/ace9f5) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^garciagener2026]: García Gener, A. & Rollón de Pinedo, Á. "SNN-MLIR: An MLIR Dialect for Compiling Neuromorphic SNNs from NIR to Bare-Metal C." *arXiv preprint arXiv:2606.09213* (2026). [doi:10.48550/arXiv.2606.09213](https://doi.org/10.48550/arXiv.2606.09213) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^yik2025]: Yik, J. et al. "The NeuroBench framework for benchmarking neuromorphic computing algorithms and systems." *Nature Communications* 16, 1545 (2025). [doi:10.1038/s41467-025-56739-4](https://doi.org/10.1038/s41467-025-56739-4) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[^aimone2022]: Aimone, J. B. et al. "A review of non-cognitive applications for neuromorphic computing." *Neuromorphic Computing and Engineering* 2(3), 032003 (2022). [doi:10.1088/2634-4386/ac889c](https://doi.org/10.1088/2634-4386/ac889c) | Access: Open Access | License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
