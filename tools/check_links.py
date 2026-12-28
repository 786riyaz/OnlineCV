#!/usr/bin/env python3
"""Report broken links in the resume, portfolio and project list."""
import json
import re
import sys
import urllib.error
import urllib.request

urls = set()
for name in ("index.html", "portfolio.html"):
    with open(name, encoding="utf-8") as fh:
        urls.update(re.findall(r'<a[^>]+href="(https?://[^"]+)"', fh.read()))
with open("project_configuration.json", encoding="utf-8") as fh:
    for project in json.load(fh)["projects"]:
        urls.update(l["url"] for l in project.get("links", []) if l["url"].startswith("http"))

broken = []
for url in sorted(urls):
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        urllib.request.urlopen(request, timeout=60).close()
    except urllib.error.HTTPError as exc:
        if exc.code not in (401, 403, 429, 999):  # sites that block automated visitors
            broken.append(f"{exc.code}  {url}")
    except Exception as exc:
        broken.append(f"{exc}  {url}")

print(f"Checked {len(urls)} links, {len(broken)} broken")
print("\n".join(broken))
sys.exit(1 if broken else 0)
