---
title: "Hacking Hours: {{ replace .Name "-" " " | title }}" # Title: Clear & concise (50-60 chars). What topic and speaker will attract attendees?
author:
  - "contributor-slug" # Folder slug under content/contributors/ (e.g. "gregor-lenz"), or full name for external speakers.
date: {{ .Date }} # Date of the event (YYYY-MM-DD).
start_datetime: "YYYY-MM-DDT18:00:00+02:00" # Full ISO 8601 string including correct UTC offset.
end_datetime: "YYYY-MM-DDT19:30:00+02:00"   # Full ISO 8601 string including correct UTC offset.
time_zone: "CEST" # Display timezone (e.g., CET, CEST, EST, PST).
# Meta Description (SEO) 120-160 characters:
# What are the 2-3 most important skills or insights someone will gain from this session?
# Why should someone invest their time to attend this event?
description: "Join us for a hands-on hacking hours on [Topic] with [Speaker Name]. You will learn how to [Key Takeaway 1] and explore [Key Takeaway 2]."
video: ""      # After the event, add the YouTube video ID (e.g., "dQw4w9WgXcQ").
image: "hacking-hours-banner.png" # Main banner image for social sharing (1200x630px). Place in this folder.
type: "hacking-hours" # IMPORTANT: Do not change this line.
# Optional: Add the folder slug of any software pages this event is related to.
# e.g., ["spyx", "snntorch"]
software_tags: []
# Optional: Add links to slides, code, or notebooks if available after the event.
# Place these files in this folder and link them:
# speaker_slides: "slides.pdf"
# speaker_code: "https://github.com/example/repo" # External link
# speaker_notebook: "my-notebook.ipynb" # Place in folder

# Optional: Production credits for community members who helped organize/produce the event
# production_credits:
#   - name: "contributor-slug"
#     role: "Role (e.g. Technical Oversight, Event Operations, Video Editing)"
---

Detailed hacking hours abstract or information goes here.
Explain what attendees will learn, the agenda, and any prerequisites.
