---
title: PyNN
secondary_categories:
  - data-tools
description: >-
  Simulator-independent Python API for specifying spiking neural network models
  once and executing them across NEST, NEURON, Brian 2, Arbor, and neuromorphic
  hardware platforms.
website: 'https://neuralensemble.org/PyNN/'
dependencies: 'Python (>=3.10), lazyarray, neo'
field_of_application: >-
  Interoperability, Computational Neuroscience, Spiking Neural Networks,
  Neuromorphic Hardware
source_code: 'https://github.com/NeuralEnsemble/PyNN'
pypi_id: PyNN
license: CECILL-2.1
supports_hardware: true
supports_NIR: false
language: Python
maintainer: The PyNN Team (NeuralEnsemble)
draft: false
development_note: "AI-supported draft prepared with Gemini Helium (metadata verification, citation checking, and editorial drafting)."
software_tags:
  - brian
  - nest
  - pynn-brainscales2
hardware_tags:
  - brainscales-1-universitat-heidelberg
  - brainscales-2-universitat-heidelberg
  - spinnaker-2-university-of-dresden
---

## Overview

**PyNN** (pronounced *"pine"*) is an open-source, simulator-independent Python package and API for building neuronal network models, developed by the [NeuralEnsemble](https://neuralensemble.org/PyNN/) community.[^davison2008] It allows researchers to specify a spiking neural network once using high-level Python abstractions (populations, projections, standard neuron and synapse models, and connectivity rules) and execute the same model across multiple software simulators and neuromorphic hardware backends without rewriting the network description.

## Core Capabilities

- **Write-once, run-anywhere modeling:** Standard neuron, synapse, and synaptic plasticity models are verified for consistency across supported backends, while still allowing direct access to backend-native models when needed.
- **High-level network specification:** Provides abstractions for populations, layers, columns, and projections alongside built-in connectivity algorithms (all-to-all, random, distance-dependent, small-world) and hooks for custom simulator-independent connectivity.
- **Standardized data handling:** Builds on `neo` and `lazyarray` for recording, storing, and manipulating neural simulation outputs across backends.
- **Interoperability:** Pairs naturally with complementary model-exchange standards and intermediate representations such as NeuroML, [NIR](/neuromorphic-computing/software/data-tools/neuromorphic-intermediate-representation/), and [NESTML](/neuromorphic-computing/software/data-tools/nestml/) within multi-platform research workflows.

## Supported Backends

- **Software simulators:** [NEST](/neuromorphic-computing/software/snn-frameworks/nest/), [Brian 2](/neuromorphic-computing/software/snn-frameworks/brian/), NEURON, and Arbor (optional backend extra with `libNeuroML` support).
- **Neuromorphic hardware:** Includes hardware backends such as [PyNN.brainscales2](/neuromorphic-computing/software/snn-frameworks/pynn-brainscales2/) for [BrainScaleS-2](/neuromorphic-computing/hardware/brainscales-2-universitat-heidelberg/), [BrainScaleS-1](/neuromorphic-computing/hardware/brainscales-1-universitat-heidelberg/), and [SpiNNaker 2](/neuromorphic-computing/hardware/spinnaker-2-university-of-dresden/) / SpiNNaker ecosystems.

## Getting Started and Documentation

PyNN is available on PyPI (`pip install PyNN`) and requires Python 3.10 or newer (latest release `0.14.1`). Full API guides, backend setup instructions, and tutorials are hosted at the [PyNN Documentation](https://neuralensemble.org/docs/PyNN/).

## License

PyNN is distributed under the **CeCILL v2.1** free software license (`CECILL-2.1`), which is GPL-compatible.

## Selected References

[^davison2008]: Davison, A. P., Brüderle, D., Eppler, J. M., Kremkow, J., Muller, E., Pecevski, D. A., Perrinet, L., & Yger, P. (2008). "PyNN: a common interface for neuronal network simulators." *Frontiers in Neuroinformatics*, 2. [doi:10.3389/neuro.11.011.2008](https://doi.org/10.3389/neuro.11.011.2008)
