---
title: "{{ replace .Name "-" " " | title }}"
product_name: "{{ replace .Name "-" " " | title }}"
description: "Explore [Hardware Name] by [Manufacturer], a neuromorphic chip designed for [key application like 'real-time AI processing' or 'low-power edge computing'] featuring [unique characteristic like 'on-chip learning']."
image: "hardware-image.png"
draft: true
# type: "neuromorphic-hardware" is inherited via section cascade
org_slug: "manufacturer-slug" # Canonical slug from data/organizations.toml (supplies org name, website, social links)

organization:
  # group_name: "Optional Research Group Name"
  org_logo: "manufacturer-logo.png" # Optional when logo is set in data/organizations.toml
  product_page_link: "https://manufacturer.com/product-page"

product:
  announced_date: "YYYY-MM-DD"
  applications: "Primary applications (e.g., Research, Edge AI, Robotics, Smart Sensing)"
  availability: "commercial" # commercial | research-access | open-rtl | academic-prototype | discontinued
  availability_note: "Brief access note (e.g., quote-based dev kit, EBRAINS account, INRC application, or Solderpad RTL on GitHub)"
  chip_type: "Digital / Mixed-signal / Analog"
  interfaces: "I/O interfaces (e.g., UART, AER, SPI, I2C)"
  license: "Proprietary" # SPDX ID (e.g., SHL-2.1, Apache-2.0, CERN-OHL-P-2.0) or Proprietary
  neurons: "Number or Approx. (e.g., 1 million, 128k)"
  open_hardware: false # true only when verified open-source/open-hardware LICENSE file exists
  openness: "proprietary" # open-hardware | source-available | proprietary
  realization: "fabricated-asic" # fabricated-asic | multi-chip-system | fpga-rtl | pre-silicon
  # repo_url: "https://github.com/org/repo" # Optional public RTL/HDL repository URL
  synapses: "Number or Approx. (e.g., 120 million max, 256 million)"
  weight_bits: "e.g., 8-bit, 1-4 bit configurable"
  activation_bits: "e.g., 1-bit (spikes), 16-bit (neuron state)"
  on_chip_learning: true
  power: "~X mW / W (typical or range)"
  release_year: YYYY
  release_date: "YYYY-MM-DD"
  software: "Primary SDK/Software (e.g., Lava, Sinabs, Rockpool)"
  status:
    announced: true
    released: true
    retired: false
# software_tags: [] # Optional related software folder slugs
summary: "A slightly more detailed summary than the meta description (2-3 sentences). This appears on the hardware list page. What makes this hardware notable at a glance?"
---

## Overview
Provide a general overview of the hardware. What are its main goals and innovations?

## Architecture
Describe the chip architecture, including number of cores, neuron types, synapse implementation, connectivity, etc.

## Software and Tools
What software development kits (SDKs), frameworks, or tools are used to program or interface with this hardware?
