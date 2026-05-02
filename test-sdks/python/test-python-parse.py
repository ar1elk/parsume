import dataclasses
import json
import os
import sys

from parsume import Parsume

API_KEY = os.environ.get("PARSUME_API_KEY", "")
if not API_KEY:
    print("Set PARSUME_API_KEY env var", file=sys.stderr)
    sys.exit(1)

client = Parsume(api_key=API_KEY, base_url="http://localhost:3000")

result = client.parse("test-sdks/resume.pdf")

print(json.dumps(dataclasses.asdict(result), indent=2, default=str))
