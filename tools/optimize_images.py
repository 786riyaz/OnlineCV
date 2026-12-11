# pip install pillow
# python tools/optimize_images.py
# python tools/optimize_images.py --apply --update-refs

#!/usr/bin/env python3
"""
Convert the PNG/JPG images in ./images to compressed WebP and (optionally)
update every reference to them, so your site loads much faster.

Usage (run from the repo root, the folder that contains index.html):

    pip install pillow
    python tools/optimize_images.py                  # preview only (changes nothing)
    python tools/optimize_images.py --apply          # create .webp files, keep originals
    python tools/optimize_images.py --apply --update-refs
                                                     # ...and point project_configuration.json,
                                                     #    index.html, portfolio.html, css/main.css at the .webp files
    python tools/optimize_images.py --apply --update-refs --delete-originals
                                                     # ...and remove the old PNG/JPG files (only after you checked the site!)

Options:
    --max-width 1920   shrink images wider than this (default 1920; screenshots stay sharp)
    --quality 82       WebP quality 1-100 (default 82)
"""
import argparse
import os
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is required:  pip install pillow")

EXTS = {".png", ".jpg", ".jpeg"}
REF_FILES = ["project_configuration.json", "index.html", "portfolio.html", "css/main.css"]


def human(n):
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.1f} {unit}" if unit != "B" else f"{n} B"
        n /= 1024


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--images", default="images", help="images folder (default: images)")
    ap.add_argument("--apply", action="store_true", help="actually write the .webp files")
    ap.add_argument("--update-refs", action="store_true", help="rewrite references to the converted files")
    ap.add_argument("--delete-originals", action="store_true", help="delete the original PNG/JPG after converting")
    ap.add_argument("--max-width", type=int, default=1920)
    ap.add_argument("--quality", type=int, default=82)
    args = ap.parse_args()

    if not os.path.isdir(args.images):
        sys.exit(f"Folder '{args.images}' not found. Run this from the folder that contains index.html.")

    converted = []          # (relative posix path of original, relative posix path of webp)
    before = after = 0
    for root, _, files in os.walk(args.images):
        for name in sorted(files):
            stem, ext = os.path.splitext(name)
            if ext.lower() not in EXTS:
                continue
            src = os.path.join(root, name)
            dst = os.path.join(root, stem + ".webp")
            size_before = os.path.getsize(src)
            try:
                with Image.open(src) as im:
                    im.load()
                    if im.width > args.max_width:
                        h = round(im.height * args.max_width / im.width)
                        im = im.resize((args.max_width, h), Image.LANCZOS)
                    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
                    im = im.convert("RGBA" if has_alpha else "RGB")
                    if args.apply:
                        im.save(dst, "WEBP", quality=args.quality, method=6)
                size_after = os.path.getsize(dst) if args.apply else size_before
            except Exception as exc:                       # keep going if one file is broken
                print(f"  ! skipped {src}: {exc}")
                continue
            before += size_before
            after += size_after
            converted.append((src.replace(os.sep, "/"), dst.replace(os.sep, "/")))

    if not converted:
        print("No PNG/JPG files found.")
        return

    if args.apply:
        saved = 100 - round(after * 100 / before) if before else 0
        print(f"{len(converted)} images converted: {human(before)} -> {human(after)}  (saved {saved}%)")
    else:
        print(f"Preview: {len(converted)} PNG/JPG images found, {human(before)} in total. Nothing changed - add --apply to convert.")

    if args.apply and args.update_refs:
        for path in REF_FILES:
            if not os.path.isfile(path):
                continue
            with open(path, encoding="utf-8") as fh:
                text = fh.read()
            new, hits = text, 0
            for old, webp in converted:
                if old in new:
                    hits += new.count(old)
                    new = new.replace(old, webp)
            if hits:
                with open(path, "w", encoding="utf-8", newline="") as fh:
                    fh.write(new)
                print(f"  updated {hits} reference(s) in {path}")
    elif args.update_refs and not args.apply:
        print("  (--update-refs only works together with --apply)")

    if args.apply and args.delete_originals:
        for old, _ in converted:
            os.remove(old)
        print(f"  deleted {len(converted)} original files")


if __name__ == "__main__":
    main()
