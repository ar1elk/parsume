"""Landing page Python example — verbatim from the website."""

import os
import sys

API_KEY = os.environ.get("CHEETAH_RES_API_KEY", "")
if not API_KEY:
    print("Set CHEETAH_RES_API_KEY env var")
    sys.exit(1)

from cheetah_res import CheetahRes

client = CheetahRes(api_key=API_KEY, base_url="http://localhost:3000")
parsed = client.parse("test-sdks/resume.pdf")
print(parsed.personal_info.full_name)
print(parsed.skills.technical)
