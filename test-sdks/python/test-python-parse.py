import dataclasses
import json
import os
import sys
from pathlib import Path

from parsume import Parsume

API_KEY = os.environ.get("PARSUME_API_KEY", "")
if not API_KEY:
    print("Set PARSUME_API_KEY env var", file=sys.stderr)
    sys.exit(1)

RESUME_PATH = Path(__file__).parent.parent / "resume.pdf"

client = Parsume(api_key=API_KEY, base_url="http://localhost:3000")

result = client.parse(str(RESUME_PATH))

print(json.dumps(dataclasses.asdict(result), indent=2, default=str))
