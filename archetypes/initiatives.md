---
title: "Initiative: {{ replace .Name "-" " " | title }}"
description: "Learn about the [Initiative Name] initiative at Open Neuromorphic (120-160 chars)."
date: {{ .Date }}
status: "active" # "active" | "paused" | "completed" | "foundational"
# governance_source: "core_leadership_team" # Optional; pulls roster from data/governance.toml
# past_contributors_title: "Past Contributors & Terms" # Optional heading override
# last_active_year: 2025 # Optional; used when status is "paused"
# date_end: "YYYY-MM-DD" # Set when status is "completed"
# stewardship_target: "neuromorphic-computing/hardware" # Optional guide section path superseded by this initiative
# profile_badge:
#   label: "Founding Advisor" # Or set from_role: true to use each contributor's role string
#   from_role: false
#   tone: "indigo" # "primary" | "indigo" | "foundational"
#   priority: 2
#   governance: false # Set true only for governance roles (appears under Governance filter)
contributors:
  - slug: "contributor-slug" # Folder slug under content/contributors/ (or name: "Full Name" if no profile)
    role: "Lead"
    since: "YYYY-MM-DD"
    # until: "YYYY-MM-DD" # Set when the role concludes
    active: true
draft: true
# type: "initiatives" is inherited via section cascade
# image: "initiative-banner.png"
---

## Goals and Objectives
- What does this initiative aim to achieve?

## Key Activities & Progress
- What are the main tasks or projects involved?

## How to Get Involved
- Links to relevant GitHub repositories, Discord channels, or contact points.
