---
title: "Student Talk: {{ replace .Name "-" " " | title }}" # Student Talk Title: Clear & concise (50-60 chars). Include speaker/topic if possible for SEO.
author:
  - "contributor-slug" # Folder slug under content/contributors/ (e.g. "gregor-lenz"), or full name for external speakers.
date: {{ .Date }} # Date of the student talk (YYYY-MM-DD).
start_datetime: "YYYY-MM-DDT18:00:00+02:00" # Full ISO 8601 string including correct UTC offset.
end_datetime: "YYYY-MM-DDT19:30:00+02:00"   # Full ISO 8601 string including correct UTC offset.
time_zone: "CEST" # Display timezone (e.g., CET, CEST, EST, PST).
description: "Join us for an insightful student talk on [Topic] by [Speaker Name]. Discover [Key Takeaway 1] and explore [Key Takeaway 2] in neuromorphic computing."
video: ""      # After the event, add the YouTube video ID (e.g., "dQw4w9WgXcQ").
image: "student-talk-banner.png" # Main banner image (1200x630px ideal for sharing). Place in this student talk's folder.
type: "student-talks" # IMPORTANT: Do not change this line for student talk events.
# Optional: Add the folder slug of any software pages this event is related to.
# e.g., ["spyx", "snntorch"]
software_tags: []
# Optional: Add links to slides, code, or notebooks if available after the student talk.
# Place these files in this student talk's folder and link them:
# speaker_slides: "slides.pdf"
# speaker_code: "https://github.com/example/repo" # External link
# speaker_notebook: "my-notebook.ipynb" # Place in folder

# Optional: Production credits for community members who helped organize/produce the event
# production_credits:
#   - name: "contributor-slug"
#     role: "Role (e.g. Technical Oversight, Event Operations, Video Editing)"
---

Detailed student talk abstract or information goes here.
Explain what attendees will learn, the agenda, and any prerequisites.
