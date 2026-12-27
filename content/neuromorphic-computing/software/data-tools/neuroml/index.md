---
title: NeuroML
description: >-
  Open, international standard and declarative XML/LEMS model description
  language for defining, validating, and exchanging biophysically detailed and
  abstract neuronal network models.
website: 'https://docs.neuroml.org/'
dependencies: 'Python (for pyNeuroML / libNeuroML), Java / jLEMS (optional for simulation)'
field_of_application: >-
  Interoperability, Model Exchange, Computational Neuroscience, Multi-Scale
  Modeling
source_code: 'https://github.com/NeuroML/NeuroML2'
pypi_id: pyNeuroML
license: LGPL-3.0
supports_hardware: false
supports_NIR: false
language: 'XML, LEMS, Python, Java'
maintainer: The NeuroML Editorial Board and Community
draft: false
development_note: "AI-supported draft prepared with Gemini Helium (metadata verification, citation checking, and editorial drafting)."
software_tags:
  - brian
  - nest
---

## Overview

**NeuroML** (Neural Open Markup Language) is an international, community-governed standard and declarative model description language for defining and exchanging computational models of neurons, ion channels, synapses, and neuronal networks.[^gleeson2010][^sinha2025] Built on top of the **LEMS** (Low Entropy Model Specification) language in NeuroML 2, it separates mathematical model definitions from simulator-specific implementation code so that validated models remain reproducible and portable across tools.[^cannon2014]

## Core Ecosystem Components

- **NeuroML 2 Schema & LEMS Definitions (`NeuroML/NeuroML2`):** Defines the official XML schemas, core LEMS `ComponentType` definitions, and reference examples for biophysically detailed multi-compartment neurons, point neurons, and network connectivity.
- **`pyNeuroML` (`NeuroML/pyNeuroML`, PyPI: `pyNeuroML`):** The unified Python package and command-line tool (`pynml`) for reading, validating, simulating, analyzing, and converting NeuroML 2 and LEMS models (latest release `1.3.25`, `LGPL-3.0`).
- **`libNeuroML` (`NeuralEnsemble/libNeuroML`):** Core Python object model mapped directly to the NeuroML schema for programmatically creating and editing NeuroML documents (`BSD-3-Clause`).[^vella2014]
- **Interoperability:** Complements procedural APIs and intermediate representations such as PyNN, [NIR](/neuromorphic-computing/software/data-tools/neuromorphic-intermediate-representation/), and [NESTML](/neuromorphic-computing/software/data-tools/nestml/) by providing a declarative, schema-validated interchange format for reproducible neuroscience modeling.

## Simulator and Tool Support

NeuroML 2 models can be validated and executed or exported across multiple computational neuroscience environments through `pyNeuroML`, `jNeuroML`, and community converters, including NEURON, [NEST](/neuromorphic-computing/software/snn-frameworks/nest/), [Brian 2](/neuromorphic-computing/software/snn-frameworks/brian/), NetPyNE, EDEN, and Arbor. See the [official NeuroML documentation](https://docs.neuroml.org/) and the [pyNeuroML user guide](https://docs.neuroml.org/Userdocs/Software/pyNeuroML.html) for the current compatibility matrix.

## Getting Started and Documentation

Install the unified Python toolchain with `pip install pyNeuroML`. Comprehensive guides, schema references, and interactive tutorials are hosted at [docs.neuroml.org](https://docs.neuroml.org/) and [neuroml.org](https://neuroml.org/).

## License

The core NeuroML 2 schema repository (`NeuroML/NeuroML2`) and `pyNeuroML` are released under the **GNU Lesser General Public License v3.0 (`LGPL-3.0`)**. Supporting packages in the ecosystem may use permissive licenses (for example, `libNeuroML` uses `BSD-3-Clause`).

## Selected References

[^sinha2025]: Sinha, A., Gleeson, P., Silver, R. A., et al. (2025). "The NeuroML ecosystem for standardized multi-scale modeling in neuroscience." *eLife*, 13. [doi:10.7554/eLife.95135](https://doi.org/10.7554/eLife.95135)
[^cannon2014]: Cannon, R. C., Gleeson, P., Crook, S., Ganapathy, G., Marin, B., Piasini, E., & Silver, R. A. (2014). "LEMS: a language for expressing complex biological models in concise and hierarchical form and its use in underpinning NeuroML 2." *Frontiers in Neuroinformatics*, 8. [doi:10.3389/fninf.2014.00079](https://doi.org/10.3389/fninf.2014.00079)
[^vella2014]: Vella, M., Cannon, R. C., Crook, S., Davison, A. P., Ganapathy, G., Robinson, H. P. C., Silver, R. A., & Gleeson, P. (2014). "libNeuroML and PyLEMS: using Python to combine procedural and declarative modeling approaches in computational neuroscience." *Frontiers in Neuroinformatics*, 8. [doi:10.3389/fninf.2014.00038](https://doi.org/10.3389/fninf.2014.00038)
[^gleeson2010]: Gleeson, P., Crook, S., Cannon, R. C., Hines, M. L., Billings, G. O., Farinella, M., et al. (2010). "NeuroML: A Language for Describing Data Driven Models of Neurons and Networks with a High Degree of Biological Detail." *PLoS Computational Biology*, 6(6), e1000815. [doi:10.1371/journal.pcbi.1000815](https://doi.org/10.1371/journal.pcbi.1000815)
