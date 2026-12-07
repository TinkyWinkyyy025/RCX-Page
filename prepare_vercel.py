"""Package the generated RCX site as Vercel Build Output API static files."""

import json
import shutil
import subprocess
import sys
from pathlib import Path

from src.components.forms import enquiry_action


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / ".vercel" / "output"
STATIC = OUTPUT / "static"
SITE = ROOT / "dist"

try:
    enquiry_action(production=True)
except ValueError as error:
    sys.exit(str(error))

subprocess.run([sys.executable, str(ROOT / "build_site.py")], check=True)

if STATIC.exists():
    shutil.rmtree(STATIC)
shutil.copytree(SITE, STATIC)

(OUTPUT / "config.json").write_text(json.dumps({"version": 3}) + "\n")
print(f"Prepared {sum(path.is_file() for path in STATIC.rglob('*'))} static files in {STATIC}")
