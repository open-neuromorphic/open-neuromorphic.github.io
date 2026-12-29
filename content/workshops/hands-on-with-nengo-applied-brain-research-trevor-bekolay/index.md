---
title: "Hands-On with Nengo Applied Brain Research"
author:
  - "trevor-bekolay"
description: "The Neural Engineering Framework and Nengo's core Python objects accurately translate high-level algorithmic intentions into functional spiking neural network models."
date: 2023-01-26
video: sgu9l_bqAHM
image: hands-on-nengo.png
software_tags:
  - "nengo"
experience_tags: ["practitioner", "intermediate"]
expertise_tags: ["software", "snn", "algorithms-learning"]
production_credits:
  - name: "gregor-lenz"
    role: "Host"
speaker_slides: "2023-01-26-Nengo.pdf"
stack_layers:
  - "layer-02"
field_of_application_tags:
  - "education"
  - "robotics"
---

Nengo is a highly flexible neural simulator designed to build functional, large-scale brain models and deploy them to neuromorphic hardware. Rather than relying exclusively on backpropagation to train networks from scratch, Nengo utilizes the Neural Engineering Framework (NEF) to analytically compile high-level algorithms—such as motor control loops or dynamic oscillators—directly into spiking neural architectures. In this session, Trevor Bekolay walks through the core objects and architectural philosophy that allow Nengo to bridge cognitive modeling with practical robotics.

## Key Takeaways
- **Nengo strictly separates its front-end model definition from its back-end hardware compilation.**
- **The Neural Engineering Framework (NEF) represents mathematical vectors via the distributed activity of neural populations.**
- **Nodes allow arbitrary Python functions to route non-neural signals or external data directly into spiking networks.**
- **Nengo translates high-level functions (like multiplication or oscillators) by calculating optimal decoding weights.**

## Workshop Format & Takeaways
The session provided a deep dive into Nengo’s Python-based API, exploring the five core front-end objects: Ensembles, Nodes, Connections, Probes, and Networks. Bekolay demonstrated how Nengo's strict separation of the front-end (model building) and the back-end (the simulator) allows the exact same Python script to be simulated locally on a CPU or mapped seamlessly onto specialized neuromorphic hardware like Intel's Loihi.

The workshop illustrated the three core principles of the NEF: Representation, Transformation, and Dynamics. Instead of slowly learning connection weights through trial and error (as in traditional deep learning), Nengo analytically solves for the optimal decoding weights required to execute a specific mathematical function. The session concluded with live visualizations in the Nengo GUI, showing how recurrent connections can be explicitly configured to create sustained memory loops and cyclic oscillators directly out of spiking neurons.

### Slide Deck Overview

The workshop slides walk through building cognitive and control models in Nengo using the Neural Engineering Framework (NEF):
- **Core Python API:** Instantiating `Ensemble`, `Node`, `Connection`, `Probe`, and `Network` objects cleanly decoupled from simulator backends.
- **Signal Generation & Dynamics:** Feeding continuous test inputs such as `BandlimitedNoise` into spiking populations and solving analytic decoders for linear/nonlinear transformations and recurrent integrators.
- **Interactive Debugging & Hardware Targets:** Visualizing spike rasters and decoded state trajectories in `NengoGUI` and targeting backends such as `nengo-dl` and `nengo-loihi`.

## What This Means for Neuromorphic Computing
A significant barrier in neuromorphic computing is the extreme difficulty of getting spiking neurons to perform precise, coordinated actions. Historically, engineers had to either painstakingly hand-tune network weights or rely on incredibly slow, resource-heavy training loops. Nengo offers a structural solution by providing a compiler that intrinsically understands the mathematics of neural representation.

This enables engineers to explicitly program robotic controllers, vision systems, and associative memories into neuromorphic substrates without relying on computationally expensive deep learning models. By marrying traditional control theory with spiking neural dynamics, the Nengo framework drastically accelerates the prototyping phase, allowing developers to swiftly deploy complex, low-power adaptive control loops onto physical robots and drones operating in the real world.

## Resources
- **Speaker Slides:** [2023-01-26-Nengo.pdf](2023-01-26-Nengo.pdf)
- **Software Guide:** [Nengo on Open Neuromorphic](/neuromorphic-computing/software/snn-frameworks/nengo/)
