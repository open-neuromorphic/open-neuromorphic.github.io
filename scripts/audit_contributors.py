#!/usr/bin/env python3
import subprocess
import sys
from pathlib import Path

script = Path(__file__).with_name("auditContributors.js")
raise SystemExit(subprocess.call(["node", str(script), *sys.argv[1:]]))
