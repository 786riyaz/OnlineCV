#!/usr/bin/env python3
"""Regenerate the QR codes printed on the last page of the PDF resume.

    pip install segno
    python tools/make_qr_codes.py

Edit the two URLs below if your site address changes, then rebuild the PDF
(python tools/build_resume_pdf.py).  The links shown under the codes live in index.html (.print-qr).
"""
import os
try:
    import segno
except ImportError:
    raise SystemExit("segno is required:  pip install segno")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODES = {
    "qr-online-resume.svg": "https://786riyaz.github.io/OnlineCV",
    "qr-portfolio.svg": "https://786riyaz.github.io/OnlineCV/portfolio.html#portfolio",
}
for name, url in CODES.items():
    path = os.path.join(ROOT, "images", name)
    segno.make(url, error="m").save(path, scale=10, border=2, dark="#000", light="#fff", xmldecl=False, svgns=True, nl=False)
    print("Wrote", os.path.relpath(path, ROOT), "->", url)
