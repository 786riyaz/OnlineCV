#!/usr/bin/env python3
"""
Build RiyazKhan_Pathan_Resume.pdf from index.html (the print layout in css/main.css).

Run from the repo root:
    pip install playwright
    python -m playwright install chromium     (one time; skip if Chrome or Edge is installed)
    python tools/build_resume_pdf.py

GitHub also runs this automatically on every push that changes the resume
(see .github/workflows/build-resume-pdf.yml), so the PDF never goes out of date.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sys.exit("Playwright is required:  pip install playwright && playwright install chromium")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "RiyazKhan_Pathan_Resume.pdf")
try:  # keep the output name in sync with site_configuration.json
    with open(os.path.join(ROOT, "site_configuration.json"), encoding="utf-8") as fh:
        OUT = os.path.join(ROOT, json.load(fh).get("resumePdf") or "RiyazKhan_Pathan_Resume.pdf")
except Exception:
    pass


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def launch_browser(p):
    """Use Playwright's own Chromium if installed, otherwise the Chrome / Edge already on this PC."""
    attempts = [None, "chrome", "msedge"]
    last = None
    for channel in attempts:
        try:
            return p.chromium.launch(channel=channel) if channel else p.chromium.launch()
        except Exception as exc:          # browser not installed: try the next one
            last = exc
    sys.exit(
        "No browser found for Playwright.\n"
        "Fix:  python -m playwright install chromium\n"
        "(or install Google Chrome / Microsoft Edge and run this again)\n\n" + str(last).splitlines()[0]
    )


def main():
    handler = functools.partial(Quiet, directory=ROOT)
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = launch_browser(p)
                page = browser.new_page(viewport={"width": 1200, "height": 900})
                page.add_init_script("try{localStorage.setItem('theme','light')}catch(e){}")
                page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(500)
                page.pdf(
                    path=OUT, format="A4", print_background=True, prefer_css_page_size=True,
                    display_header_footer=True, header_template="<div></div>",
                    footer_template='<div style="width:100%;text-align:center;font-size:9px;font-family:Times New Roman,serif;"><span class="pageNumber"></span></div>',
                )
                browser.close()
        finally:
            httpd.shutdown()
    print("Wrote", os.path.relpath(OUT, ROOT))


if __name__ == "__main__":
    main()
