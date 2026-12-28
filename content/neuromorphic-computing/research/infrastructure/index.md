---
title: "Open Convergence Infrastructure"
description: "Shared neuromorphic ontology, open FPGA and simulation access, governed benchmarking and validation checklists, IR pluralism, Process as Provenance, and OSPO continuity."
---

**Status: Active Pilot & Working Groups.** Neuromorphic science spans physics, neuroscience, sensing, circuits, learning theory, and robotics. ONR builds open, vendor-neutral infrastructure that helps these communities collaborate without locking into a single proprietary chip or intermediate representation.

## 1. The 6 Research Convergences

Our taxonomy and working groups build directly on [The Research Landscape of Neuromorphic Science](/blog/research-landscape-neuromorphic-science/), which maps seven foundational pillars into specialized research convergences spanning theoretical and algorithmic paradigms, engineered systems and sensing, alternative physical substrates, and bio-hybrid computing.

## 2. Neuromorphic Ontology & Shared Vocabulary

Physicists, neuroscientists, hardware architects, and machine learning engineers often use the same words to mean different things (for example, differences in terminology around spiking dynamics, plasticity rules, or vector symbolic architectures vs. algebras).

Through our open ontology and master content taxonomy initiatives ([`communications#167`](https://github.com/open-neuromorphic/communications/issues/167) and [`#154`](https://github.com/open-neuromorphic/communications/issues/154)), contributors are developing machine-readable definitions using open standards (`RDF`, `SKOS`, and `PROV-O`) that align with existing vocabularies while powering cross-site navigation and reviewer matching.

## 3. Bridging the Silicon Divide: Open Hardware, FPGAs & Simulation

Proprietary neuromorphic ASICs generate significant attention, yet most students, independent builders, and academic labs face long waitlists, NDAs, or discontinued dev kits. Across Open Neuromorphic, our living reference guides highlight open-source FPGA architectures, digital emulators, and software simulators alongside commercial platforms (with ONR contributing in a collaborative and advisory capacity to support scientific quality and reproducibility):

- [Hardware Guide](/neuromorphic-computing/hardware/) (commercial and academic neuromorphic silicon)
- [Software Guide](/neuromorphic-computing/software/) (SNN frameworks, compilers, and tooling)
- [FPGA Implementations](/neuromorphic-computing/software/fpga-implementations/) (open RTL and FPGA stacks)
- [Simulators](/neuromorphic-computing/software/simulators/) (CPU and GPU simulation backends)

**Open Hardware & FPGA Showcase Series (Active Call):** We invite lab groups and open-source maintainers to share 15 to 45 minute `CC BY` walkthrough videos or live StreamYard-assisted workshops covering introductory, intermediate, or advanced FPGA and open-hardware workflows ([`communications#169`](https://github.com/open-neuromorphic/communications/issues/169)).

## 4. Governed Open Benchmarking & IR Pluralism

In ONM's April 2026 Ecosystem Survey, **28.6%** of organizational respondents requested standardized benchmarking and toolchain validation. Rather than running a brittle centralized leaderboard, ONM follows a **governed openness** model ([`communications#153`](https://github.com/open-neuromorphic/communications/issues/153)):

- **Neutral Benchmark Curation:** Pointing researchers to transparent, community-maintained benchmarks such as [NeuroBench](/neuromorphic-computing/software/benchmarks/) alongside open reference scripts.
- **Validation Checklists:** Developing conflict-of-interest-disclosed hardware and software validation checklists covering wall-plug energy vs. idle/host overhead, software stack versions, output correctness checks, and raw measurement traces.
- **Intermediate Representation (IR) Pluralism:** ONM appreciates and supports **NIR**, while actively supporting interoperability across multiple representations in the ecosystem, including **PyNN**, **NeuroML**, **SNN-MLIR**, and hardware- or simulator-native APIs.

## 5. Process as Provenance (PaP) & OSPO Continuity (*In Design & Pilot*)

- **Process as Provenance (PaP):** Turning lightweight lab notes, simulation logs, code commits, and engineering records into citable, modular research artifacts (exploring `RO-Crate` packaging and `Zenodo` Concept vs. Version DOIs) while keeping attribution clear for early-career contributors.
- **Unbundling Science:** Researchers can publish final manuscripts in traditional peer-reviewed journals while keeping code, RTL, null results, measurement traces, and documentation open and citable.
- **OSPO-Style Continuity:** Helping academic labs keep valuable open-source research tools alive beyond individual PhD or postdoc cycles through dedicated Discord channels, [Key Challenges Mission Board](/getting-involved/solving-neuromorphic-computings-key-challenges/) visibility, hosted workshops, and community onboarding.

Want to help shape any of these workstreams? Visit [Collaborate & Pitch](/neuromorphic-computing/research/collaborate/) or join `#⚗️・research-dev`, `#🏷️・taxonomy-dev`, or `#⚒️・hardware-software-curation` on our [Discord server](site-link:discord_invite).
