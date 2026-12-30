---
title: Lava
meta_title: "Lava (Archived): Intel Neuromorphic Framework - Open Neuromorphic"
org_slug: "intel"
description: >-
  Intel's open-source Lava neuromorphic framework (archived May 2026) for prototyping
  neuro-inspired applications and mapping SNNs to Loihi 2. See active alternatives.
logo: lava.png
website: 'https://lava-nc.org/'
dependencies: null
field_of_application: Neuro-inspired Applications
source_code: 'https://github.com/lava-nc/lava'
pypi_id: lava-nc
license: custom
supports_hardware: true
supports_NIR: true
language: Python
maintainer: Intel NC team
secondary_categories:
  - simulators
lastmod: '2026-12-30'
draft: false
---



> **Archival Notice (May 2026):** Intel officially archived the [`lava-nc`](https://github.com/lava-nc/lava) repositories on GitHub on May 13, 2026, placing them in a read-only state with no active maintenance as Intel shifts toward a next-generation physical AI SDK built closer to mainstream open AI frameworks.[^lava_repo] Existing Lava codebases still run locally or in containers, and for new projects you can explore active tools in our [SNN Frameworks Guide](/neuromorphic-computing/software/snn-frameworks/) (such as [snnTorch](/neuromorphic-computing/software/snn-frameworks/snntorch/), [Rockpool](/neuromorphic-computing/software/snn-frameworks/rockpool/), [Sinabs](/neuromorphic-computing/software/snn-frameworks/sinabs/), [Norse](/neuromorphic-computing/software/snn-frameworks/norse/), or [NIR](/neuromorphic-computing/software/data-tools/neuromorphic-intermediate-representation/)).

## Overview

**Lava** is an open-source neuromorphic software framework created by the Intel Neuromorphic Computing Lab alongside [Loihi 2](/neuromorphic-computing/hardware/loihi-2-intel/) in 2021.[^intel_loihi2_brief] Before Intel's May 2026 archival, Lava played a central role in helping researchers move beyond chip-specific microcode toward modular, portable event-driven applications that could run on conventional CPUs/GPUs and map onto Loihi 2 silicon.[^orchard2021][^lava_repo]

## Design Story & Key Contributions

Lava was designed around a concurrency model inspired by Communicating Sequential Processes (CSP): developers express algorithms as independent asynchronous `Processes` exchanging messages over typed `Channels`, separated cleanly from backend-specific `ProcessModels` targeting CPU, GPU, or Loihi 2 hardware.[^intel_loihi2_brief][^orchard2021] That separation let research teams prototype spiking networks, robotics loops, and optimization pipelines locally before compiling onto neuromorphic cores.

Beyond the core runtime, the `lava-nc` organization contributed several reusable packages that shaped neuromorphic workflows across the community:[^lava_repo]

- **`lava-dl`:** Provided SLAYER backpropagation-in-time training, ANN-to-SNN conversion utilities, and the NetX exchange format for moving trained networks onto event-driven backends.
- **`lava-optimization`:** Exposed neuromorphic solvers for combinatorial and quadratic optimization problems (such as QUBO workloads) alongside benchmarking harnesses.
- **`lava-dnf`:** Supported dynamic neural fields for continuous-attractor models, embodied sensing, and robotic control experiments.

## Current Status & Transition

On May 13, 2026, Intel archived all `lava-nc` repositories on GitHub, stating its focus is moving to a next-generation SDK aligned with open-standard AI frameworks for upcoming physical AI and Loihi architectures.[^lava_repo] Existing projects and published benchmarks remain accessible as frozen snapshots, while developers starting new work can pair active Python/PyTorch/JAX frameworks with simulator backends and shared exchange formats listed in the [SNN Frameworks Guide](/neuromorphic-computing/software/snn-frameworks/).

## Selected References

[^lava_repo]: Intel Neuromorphic Computing Lab. "Lava Software Framework (`lava-nc/lava`, archived May 13, 2026)." [github.com/lava-nc/lava](https://github.com/lava-nc/lava)
[^intel_loihi2_brief]: Intel Corporation. "Taking Neuromorphic Computing to the Next Level with Loihi 2." *Intel Newsroom / Technology Brief* (September 2021). [intel.com](https://www.intel.com/content/www/us/en/newsroom/news/intel-unveils-neuromorphic-loihi-2-lava-software.html)
[^orchard2021]: Orchard, G., Frady, E. P., Rubin, D. B. D., Sanborn, S., Shrestha, S. B., Sommer, F. T., & Davies, M. "Efficient Neuromorphic Signal Processing with Loihi 2." *2021 IEEE Workshop on Signal Processing Systems (SiPS)* (2021). [doi:10.1109/SiPS52927.2021.00053](https://doi.org/10.1109/SiPS52927.2021.00053) · [arXiv:2111.03746](https://arxiv.org/abs/2111.03746)
