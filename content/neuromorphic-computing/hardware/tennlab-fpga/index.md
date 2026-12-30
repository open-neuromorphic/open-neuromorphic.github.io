---
description: >
  Explore TENNLab FPGA, an open-RTL SystemVerilog and Verilog implementation of the
  University of Tennessee Knoxville (UTK) RISP spiking neuroprocessor for Basys3 and
  Cyclone V FPGAs.
image: tennlab-fpga.png
org_slug: university-of-tennessee-knoxville
organization:
  org_logo: null
  product_page_link: https://github.com/TENNLab-UTK/fpga
product:
  applications: >-
    Embedded edge inference, Directive vs. stream spike processing, FPGA
    neuromorphic prototyping
  chip_type: Digital (FPGA)
  neurons: Configurable (target FPGA LUT/BRAM dependent)
  synapses: Configurable (target FPGA BRAM dependent)
  on_chip_learning: false
  release_year: 2024
  release_date: '2024-12-16T00:00:00Z'
  software: neuro_fpga Python API, TENNLab Framework, Edalize, Verilator / Vivado / Quartus
  status:
    announced: true
    released: true
    retired: false
  availability: open-rtl
  availability_note: Public SystemVerilog/Verilog RTL on GitHub (CERN-OHL-W-2.0) with MPL-2.0 Python tooling for Basys3 and Cyclone V FPGAs
  openness: open-hardware
  open_hardware: true
  license: CERN-OHL-W-2.0
  realization: fpga-rtl
  repo_url: https://github.com/TENNLab-UTK/fpga
product_name: TENNLab FPGA
summary: >-
  TENNLab FPGA implements the UTK TENNLab RISP (Reduced Instruction Spiking Processor)
  architecture from the ground up in SystemVerilog and Verilog for FPGA logic fabrics,
  enabling low-resource neuromorphic deployment with selectable directive or stream
  spike-processing pipelines.
title: TENNLab FPGA
---

## Overview

**TENNLab FPGA** (repository `TENNLab-UTK/fpga`, Python package `neuro_fpga`) is a ground-up FPGA hardware implementation of the **RISP (Reduced Instruction Spiking Processor)** neuroprocessor developed by the TENNLab neuromorphic computing research group at the University of Tennessee, Knoxville (UTK).[^plank2024]

Rather than porting ASIC-oriented neuroprocessors directly onto reconfigurable logic—where dynamic run-time network reconfiguration introduces heavy logic-element overhead—TENNLab FPGA statically synthesizes mapped RISP spiking neural networks into SystemVerilog and Verilog bitstreams tailored for FPGA fabrics.

## Architecture & Capabilities

- **Directive vs. Stream Spike Processing:** Configurable communication paradigms allowing designers to trade off resource footprint and bandwidth utilization depending on application event rates.
- **Static Bitstream Mapping:** Compiles trained TENNLab RISP network topologies directly into dedicated FPGA logic elements (`nethdl`), making it particularly compact for embedded inference or hosting multiple fixed networks concurrently in fabric (while keeping training offline in software simulation or ASIC targets).
- **Host & Debugging Utilities:** Ships the `neuro_fpga` Python API (matching the TENNLab Framework API), `uart-loop` hardware loopback diagnostics, and `packet-vis` for browser-based processor packet visualization.

## Toolchain & Targets

- **Target Boards:** Includes validated target configurations for the AMD/Xilinx **Digilent Basys3** (Vivado) and **Terasic DE10/Cyclone V** (Intel Quartus) boards, alongside Verilator-based `cocotb` HDL testbenches.
- **Open Toolchain Dependencies:** Integrates with the open [TENNLab Neuromorphic Framework](https://github.com/TENNLab-UTK/framework-open) (`framework-open`) and Edalize on x86-64 Linux.
- **Licensing:** Hardware RTL sources in `fpga/rtl/` and board top-level files are licensed under **CERN-OHL-W-2.0**; companion Python software and utilities are licensed under **MPL-2.0**.

## Selected References

[^plank2024]: Plank, J. S., Dent, K. E. M., Gullett, B., Rizzo, C. P., & Schuman, C. D. "The RISP Neuroprocessor — Open Source Support for Embedded Neuromorphic Computing." *2024 IEEE International Conference on Rebooting Computing (ICRC)* (2024). [doi:10.1109/ICRC64395.2024.10937008](https://doi.org/10.1109/ICRC64395.2024.10937008)
