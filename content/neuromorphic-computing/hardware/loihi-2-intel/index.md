---
description: 'Intel Loihi 2 neuromorphic chip specs: 1M neurons, 120M synapses, ~1 W on Intel 4, programmable
  microcode, graded spikes, and INRC research access.'
org_slug: intel
image: loihi2.png
organization:
  org_logo: intel.png
  product_page_link: https://www.intel.com/content/www/us/en/research/neuromorphic-computing.html
product:
  announced_date: '2021-10-01T00:00:00Z'
  applications: Research
  chip_type: Digital
  neurons: 1 million
  synapses: 120 million max
  weight_bits: <= 32-bit
  activation_bits: null
  on_chip_learning: true
  power: ~1 W
  release_year: 2021
  release_date: '2021-10-01T00:00:00Z'
  software: Lava (archived)
  status:
    announced: true
    released: true
    retired: false
  availability: research-access
  availability_note: Gated research access via Intel Neuromorphic Research Community (INRC) application
  openness: proprietary
  open_hardware: false
  license: Proprietary
  realization: fabricated-asic
product_name: Loihi 2
summary: Loihi 2 is Intel's latest neuromorphic research chip, implementing spiking neural networks with
  programmable dynamics, modular connectivity, and optimizations for scale, speed, and efficiency. Early
  research demonstrates promise for low-latency intelligent signal processing.
title: Loihi 2 - Intel
lastmod: '2026-12-30'
software_tags:
- lava
---

The Loihi 2 chip by Intel consists of 6 embedded microprocessor cores (Lakemont x86) and 128 fully asynchronous neuron cores (NCs) connected by a network-on-chip, fabricated on the Intel 4 process in a 31 mm2 die.[^orchard2021][^intel_research] The NCs are optimized for neuromorphic workloads by implementing a group of spiking neurons and including all synapses connected to such neurons. All the communication between NCs is in the form of spike messages. Microprocessor cores are optimized for spike-based communication and execute standard C code to assist with data I/O as well as network configuration, management, and monitoring. New capabilities introduced with Loihi 2 include custom neuron models implemented via microcode instructions, graded spikes (up to 32-bit integer payloads), generalized three-factor learning rules, and Sigma-Delta Neural Networks (SDNNs) for bridging deep learning with event-driven spiking computation.[^orchard2021][^shrestha2023] A single Loihi 2 chip supports up to 1 million neurons and 120 million synapses.[^intel_loihi2_brief]

## Availability, Systems & Pricing

Loihi 2 is a research processor, **not sold through retail channels**, and carries no public unit price.[^intel_research][^intel_inrc] Academic and industry partners access physical Loihi 2 hardware by applying to the [Intel Neuromorphic Research Community (INRC)](https://intel-ncl.atlassian.net/wiki/spaces/INRC/overview), which provides cloud access and partner system deployments across three main form factors:[^intel_research][^intel_inrc]

| System | Scale | Form Factor & Role | Access Model |
| :--- | :--- | :--- | :--- |
| **Oheo Gulch** | 1 Loihi 2 chip (1M neurons) | Single-chip lab evaluation board pairing a socketed Loihi 2 processor with an Intel Arria 10 FPGA for host I/O and remote Ethernet evaluation | INRC cloud evaluation[^intel_research] |
| **Kapoho Point** | 8 Loihi 2 chips (stackable) | Compact 4 x 4 inch board exposing GPIO plus synchronous/asynchronous sensor interfaces for edge and robotics prototyping | INRC partner hardware[^intel_research] |
| **Hala Point** | 1,152 Loihi 2 chips (1.15B neurons, 128B synapses) | 6U large-scale research system spanning 140,544 neuromorphic cores and 2,300 embedded x86 cores (up to 15 TOPS/W on 8-bit operations) | Partner deployments (e.g., Sandia National Laboratories)[^intel_research] |

Together with Loihi 2, Intel originally released the open-source [Lava](/neuromorphic-computing/software/snn-frameworks/lava/) framework for prototyping neuro-inspired applications on CPU and compiling custom microcode/C workflows to Loihi 2.[^intel_loihi2_brief] Intel archived the `lava-nc/lava` repositories on GitHub on May 13, 2026 as it shifts toward a next-generation physical AI SDK; the frozen repositories remain readable for existing INRC workflows and published benchmarks.[^lava_repo]


## Overview
Loihi 2 is the latest generation spiking neural network processor from Intel Labs, succeeding the Loihi chip. Neuromorphic hardware seeks to achieve scales of neural complexity approaching the brain by utilizing architectural inspiration from neuroscience. This includes spiking dynamics, sparse connectivity, and asynchronous event-driven communication. Loihi 2 enhances its predecessor to expand the computational capacities and efficiency of silicon neuromorphic systems for real-time intelligent processing.
Notable features include a programmable neuron model, graded spike events (up to 32-bits vs. 1-bit) and asynchronous networking to connect multiple Loihi 2 chips together in several form-factors.

## Architecture
The Loihi 2 architecture comprises 128 neural cores, 6 embedded processors, and an asynchronous network-on-chip that supports multi-chip scaling. The neural cores are fully programmable digital signal processors optimized for emulating biological neural dynamics with specialized memory structures for network connectivity. 

Beyond fixed leaky integrate-and-fire, the cores now support user-defined arithmetic and logic to specify arbitrary spiking behaviors. These include various resonance, adaptation, threshold, and reset functions for more complex and nonlinear temporal representations. Program length, variable allocation, and numerical precision balance model complexity, neuron capacity, and energy costs.

To communicate results, Loihi 2 neurons output graded spikes encoding integer data payloads. Optimized connectivity schemes leverage sparsity and enable convolution, procedural generation, and factorized weight sharing to radically improve synapse memory efficiency. On-chip synapse state also supports programmable spike-timing based plasticity rules.

Redesigned asynchronous digital circuits, optimized down to standard cell pipelines, yield up to 10x faster spike processing over Loihi. Together with a denser process technology, this expands the algorithms and application workloads addressable by one or more Loihi 2 chips in real time.

Loihi 2 is also the first Intel product fabricated with the Intel 4 process, offering an increased transistor count over the original Loihi at half of the die area.

## Applications
Research applying Loihi 2’s capabilities toward intelligent sensing and processing tasks has demonstrated promising directions. Spatiotemporal resonance enables efficient event-based optical flow estimation. Cascaded auditory models exploit self-organization for noise-invariant spike encoders. Broadly, the architecture facilitates spike-based solutions optimized for efficiency metrics spanning latency, throughput, and power.

One approach implements resonant and fire neurons to approximate spectrograms from audio inputs. Rather than fixed windowing, the neurons intrinsically resonate to the strongest spectral components. Their modulated sparse spike outputs encode the short-time Fourier spectrum over 47x more efficiently. Extensions integrate learned classification on top, processing directly from spike streams.

Other work explored spatiotemporal resonance for estimating optical flow from event cameras. Configured as a motion energy filter bank, resonant neural grids measure responses tuned to different local motion speeds and directions. Compared to deep neural networks, this brain-inspired approach reduces computation by over 90x while improving accuracy.

Researchers have also demonstrated training hybrid spiking networks on Loihi 2 through backpropagation with SLAYER. Initial speech recognition experiments show competitive accuracies on spike-based auditory datasets using reservoirs of resonant and leaky integrate-and-fire neurons. Extensions to layerwise trained recurrent SNNs on more complex benchmarks are ongoing.

Beyond sensing, Loihi 2 can replicate ring attractor networks modeling the auditory cortex using coupled Hopf resonators. Quantized by downstream neurons, cascaded sections adapt their tuning curves to automatically gain normalize inputs across frequencies. This achieves robust amplitude-invariant spike encodings similar to biological cochleas.

Most recently, several works investigate applying Loihi 2 hardware into on-board satellite processing tasks.

## Related Publications
Intel's Neuromorphic Research Community (INRC) maintains a [list of publications](https://intel-ncl.atlassian.net/wiki/spaces/INRC/pages/76382230/INRC+Publications) making use of both generations of Loihi hardware.
We list a select few works demonstrating results on Loihi 2 hardware, below.

| Date           | Title                                                                                                                                                                                 | Authors                                                                                                                                              | Venue/Source                               |
|----------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------|
| October 2023   | [Efficient Video and Audio processing with Loihi 2](https://arxiv.org/abs/2310.03251)                                                                                                 | Sumit Bam Shrestha, Jonathan Timcheck, Paxon Frady, Leobardo Campos-Macias, Mike Davies                                                              | arXiv Preprint                             |
| August 2023    | [Implementing and Benchmarking the Locally Competitive Algorithm on the Loihi 2 Neuromorphic Processor](https://dl.acm.org/doi/abs/10.1145/3589737.3605973)                           | Gavin Parpart, Sumedh R Risbud, Garret T Kenyon, Yijing Watkins                                                                                      | ICONS 23                                   |
| August 2023    | [Energy-Efficient On-Board Radio Resource Management for Satellite Communications via Neuromorphic Computing](https://arxiv.org/abs/2308.11152)                                       | Flor Ortiz, Nicolas Skatchkovsky, Eva Lagunas, Wallace A. Martins, Geoffrey Eappen, Saed Daoud, Osvaldo Simeone, Bipin Rajendran, Symeon Chatzinotas | arXiv Preprint                             |
| July 2023      | [Bio-realistic Neural Network Implementation on Loihi 2 with Izhikevich Neurons](https://arxiv.org/abs/2307.11844)                                                                    | Recep Buğra Uludağ, Serhat Çağdaş, Yavuz Selim İşler, Neslihan Serap Şengör, Ismail Akturk                                                           | arXiv Preprint                             |
| May 2022       | [Efficient Neuromorphic Signal Processing with Resonator Neurons](https://link.springer.com/article/10.1007/s11265-022-01772-5)                                                       | E. Paxon Frady, Sophia Sanborn, Sumit Bam Shrestha, Daniel Ben Dayan Rubin, Garrick Orchard, Friedrich T. Sommer, Mike Davies                        | Journal of Signal Processing Systems       |
| October 2021   | [Efficient Neuromorphic Signal Processing with Loihi 2](https://ieeexplore.ieee.org/abstract/document/9605018)                                                                        | Garrick Orchard, E. Paxon Frady, Daniel Ben Dayan Rubin, Sophia Sanborn, Sumit Bam Shrestha, Friedrich T. Sommer, Mike Davies                        | IEEE Workshop on Signal Processing Systems |
| September 2021 | [Taking Neuromorphic Computing to the Next Level with Loihi 2](https://www.intel.com/content/www/us/en/newsroom/news/intel-unveils-neuromorphic-loihi-2-lava-software.html#gs.4j6lg6) | No author listed (summary of Loihi 2 system)                                                                                                         | Intel Technology Brief                     |

## Selected References

[^orchard2021]: Orchard, G., Frady, E. P., Rubin, D. B. D., Sanborn, S., Shrestha, S. B., Sommer, F. T., & Davies, M. "Efficient Neuromorphic Signal Processing with Loihi 2." *2021 IEEE Workshop on Signal Processing Systems (SiPS)* (2021). [doi:10.1109/SiPS52927.2021.00053](https://doi.org/10.1109/SiPS52927.2021.00053) · [arXiv:2111.03746](https://arxiv.org/abs/2111.03746)
[^shrestha2023]: Shrestha, S. B., Timcheck, J., Frady, P., Campos-Macias, L., & Davies, M. "Efficient Video and Audio Processing with Loihi 2." *arXiv preprint* (2023). [arXiv:2310.03251](https://arxiv.org/abs/2310.03251)
[^intel_loihi2_brief]: Intel Corporation. "Taking Neuromorphic Computing to the Next Level with Loihi 2." *Intel Newsroom / Technology Brief* (September 2021). [intel.com](https://www.intel.com/content/www/us/en/newsroom/news/intel-unveils-neuromorphic-loihi-2-lava-software.html)
[^intel_research]: Intel Labs. "Neuromorphic Computing Research at Intel (Loihi 2, Kapoho Point, and Hala Point)." [intel.com/research/neuromorphic-computing](https://www.intel.com/content/www/us/en/research/neuromorphic-computing.html)
[^intel_inrc]: Intel Neuromorphic Research Community (INRC). "INRC Overview & Membership Application Portal." [intel-ncl.atlassian.net](https://intel-ncl.atlassian.net/wiki/spaces/INRC/overview)
[^lava_repo]: Intel Neuromorphic Computing Lab. "Lava Software Framework (`lava-nc/lava`, archived May 13, 2026)." [github.com/lava-nc/lava](https://github.com/lava-nc/lava)
