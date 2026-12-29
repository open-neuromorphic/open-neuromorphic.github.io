---
title: "Workshop: {{ replace .Name "-" " " | title }}"
author:
  - "contributor-slug" # Folder slug under content/contributors/, or full name for external speakers
date: {{ .Date }}
start_datetime: "YYYY-MM-DDT18:00:00+02:00" # ISO 8601 with UTC offset
end_datetime: "YYYY-MM-DDT19:30:00+02:00"   # ISO 8601 with UTC offset
time_zone: "CEST" # Display timezone (e.g., CET, CEST, EST, PST)
description: "Join us for a workshop on [Topic] by [Speaker Name] (120-160 chars)."
video: "" # YouTube video ID after the event (e.g., "dQw4w9WgXcQ")
# upcoming_url: "" # Stream/registration URL used before video ID is added
# official_gcal: "" # Optional Google Calendar event URL override
image: "workshop-banner.png" # 1200x630px recommended; place in this folder
# type: "workshops" is inherited via section cascade
# Cross-reference slugs (must match folder slugs in content/neuromorphic-computing/software|hardware/)
stack_layers: [] # Required: ["layer-01", "layer-02", "layer-03", "layer-04"]
software_tags: []
# hardware_tags: []
experience_tags: [] # e.g. ["student", "practitioner", "researcher", "industry", "intermediate", "advanced"]
expertise_tags: [] # e.g. ["snn", "machine-learning", "digital-hardware", "software"]
# field_of_application_tags: [] # e.g. ["robotics", "iot", "computer-vision"]
# Optional resources (use a local bundle filename or full https:// URL)
# speaker_slides: "slides.pdf"
# speaker_code: "https://github.com/example/repo"
# speaker_notebook: "my-notebook.ipynb"
# speaker_paper: "https://arxiv.org/abs/xxxx.xxxxx"
# paper_license: "CC BY 4.0"
# production_credits:
#   - name: "contributor-slug"
#     role: "Event Operations"
---

Detailed workshop abstract or information goes here.
