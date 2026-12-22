#!/usr/bin/env python3
"""
Build the resume and portfolio PDFs from index.html and portfolio.html
(the print layout in css/main.css).

Run from the repo root:
    pip install playwright
    python -m playwright install chromium   (one time; skip if Chrome or Edge is installed)
    python tools/build_resume_pdf.py

GitHub also runs this on every push that changes either page
(see .github/workflows/build-resume-pdf.yml).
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

resume = "RiyazKhan_Pathan_Resume.pdf"
try:  # keep the output name in sync with site_configuration.json
    with open(os.path.join(ROOT, "site_configuration.json"), encoding="utf-8") as fh:
        resume = json.load(fh).get("resumePdf") or resume
except Exception:
    pass

# (page, output file, element that shows the page has finished loading)
PAGES = [
    ("index.html", resume, "body"),
    ("portfolio.html", "RiyazKhan_Pathan_Portfolio.pdf", "#projectsGrid .card"),
]

FOOTER = ('<div style="width:100%;text-align:center;font-size:9px;font-family:Times New Roman,serif;">'
          '<span class="pageNumber"></span></div>')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def launch_browser(p):
    """Use Playwright's own Chromium if installed, otherwise the Chrome / Edge already on this PC."""
    last = None
    for channel in [None, "chrome", "msedge"]:
        try:
            return p.chromium.launch(channel=channel) if channel else p.chromium.launch()
        except Exception as exc:  # browser not installed: try the next one
            last = exc
    sys.exit("No browser found. Run: python -m playwright install chromium\n" + str(last))


def main():
    handler = functools.partial(Quiet, directory=ROOT)
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = launch_browser(p)
                for name, output, ready in PAGES:
                    page = browser.new_page(viewport={"width": 1200, "height": 900})
                    page.add_init_script("try{localStorage.setItem('theme','light')}catch(e){}")
                    page.goto(f"http://127.0.0.1:{port}/{name}", wait_until="networkidle")
                    page.wait_for_selector(ready, state="attached")
                    page.evaluate("document.fonts.ready")
                    page.wait_for_timeout(500)
                    # point links (including the project cards) to the live site
                    page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
                    page.pdf(
                        path=os.path.join(ROOT, output), format="A4", print_background=True,
                        prefer_css_page_size=True, display_header_footer=True,
                        header_template="<div></div>", footer_template=FOOTER,
                    )
                    page.close()
                    print("Wrote", output)
                browser.close()
        finally:
            httpd.shutdown()


if __name__ == "__main__":
    main()
