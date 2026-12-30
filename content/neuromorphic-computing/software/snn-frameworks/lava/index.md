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
draft: false
---



> **Archival Notice (May 2026):** Intel officially archived the [`lava-nc`](https://github.com/lava-nc/lava) repositories on GitHub on May 13, 2026, placing them in a read-only state with no active maintenance as Intel shifts toward a next-generation physical AI SDK. Existing Lava codebases still run locally or in containers, while for new projects you may want to explore active tools in our [SNN Frameworks Guide](/neuromorphic-computing/software/snn-frameworks/) (such as [snnTorch](/neuromorphic-computing/software/snn-frameworks/snntorch/), [Rockpool](/neuromorphic-computing/software/snn-frameworks/rockpool/), [Sinabs](/neuromorphic-computing/software/snn-frameworks/sinabs/), or [NIR](/neuromorphic-computing/software/data-tools/neuromorphic-intermediate-representation/)).

## Overview
**Lava** is an archived open-source software framework originally designed by Intel for neuromorphic computing, aiming to develop neuro-inspired applications and map them to neuromorphic hardware.

Developed by the Intel Neuromorphic Computing Team prior to its May 2026 archival, Lava offered developers and researchers tools and abstractions to build event-driven applications on CPU/GPU and target Intel's [Loihi 2](/neuromorphic-computing/hardware/loihi-2-intel/) research silicon.

While its specific alignment with neuromorphic hardware can be a limitation for those who lack access to such resources, Lava boasts many interesting features and capabilities due to this alignment. The library offers a modular structure for integrating algorithms and supports a wide variety of neuron models, network topologies, and training tools. This makes the project highly flexible and versatile, enabling users to define individual neurons, neural networks, interfaces to third-party devices, and compatibility to other software frameworks.

Furthermore, Lava is platform-agnostic, meaning it can run on any combination of operating systems and underlying architectures. This allows for prototyping on different CPUs/GPUs and deployment on various neuromorphic chips. Lava's standout features include hyper-granular parallelism, functions and tools for building dynamic neural networks, forward connectivity  to link multiple neural network models, and a focus on high energy efficiency and speed. As a comprehensive and innovative library with a focus on advanced research, Lava is a valuable tool for exploring the intersection of neuroscience and hardware engineering.
