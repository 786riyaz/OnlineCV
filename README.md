# RiyazKhan Pathan — Online CV

Static site for GitHub Pages: `index.html` (resume) and `portfolio.html` (projects).

## Deploy
1. Extract this zip into the ROOT of your `OnlineCV` repo, overwriting existing files.
   Keep your existing `images/` folder and `RiyazKhan_Pathan_Resume.pdf` as they are.
2. Commit and push. GitHub Pages: Settings > Pages > Deploy from branch (main, / root).

## Edit content
- Resume text: `index.html`
- Colors/theme: variables at the top of `css/main.css` (`:root` = light, `[data-theme="dark"]` = dark)
- Portfolio cards: `project_configuration.json`

### Project fields (project_configuration.json)
| Field | Used for |
|---|---|
| `id` | unique name; also the deep link: `portfolio.html#sazz-world` |
| `name`, `category`, `summary` | card title, badge, short text |
| `group` | filter button (Web Apps, Websites, AI, IoT, Games & Media - add your own) |
| `description`, `highlights` | "Details" popup (intro text + key-feature list) |
| `images`, `videos` | screenshots (carousel + viewer) and demo videos (popup) |
| `technologies`, `links` | tags and buttons |
| `award` | gold ribbon on the card and chip in the popup, e.g. `"award": "First Prize"` |
| `credentials` | any number of demo logins: `[{ "role": "Admin", "username": "...", "password": "..." }]` |
| `hints` / `hintsTitle` | list of example prompts shown as chips |

## Edit the hero badge and stat chips
Open `site_configuration.json`: set `hero.badge.show` to `false` to hide "Open to opportunities", change its text, or edit / empty the `hero.stats` list. `resumePdf` is the file the Download PDF button opens.

## Resume: online + printed (hard copy)
One source, two looks. On screen it is the modern website; when printed (Ctrl+P) or exported to PDF it switches to a classic
one-column resume: centered header, grey section bars, Education and Skills first, justified text, Key Projects, Awards,
and a last page with QR codes for the online resume and the portfolio (`images/qr-*.svg`).

- Print order, header details (title, date of birth), Awards and the "Other small projects" line are in `index.html` and `site_configuration.json` (`print` block; set `showDateOfBirth` to `false` to hide the date of birth).
- To keep something on the website but out of the printed copy, add the class `print-hide` to it.
- `RiyazKhan_Pathan_Resume.pdf` is rebuilt by GitHub Actions (`.github/workflows/build-resume-pdf.yml`) whenever you push changes to `index.html`, `css/main.css` or `site_configuration.json`. To build it yourself:

      pip install playwright
      python -m playwright install chromium   # one time; optional if Chrome/Edge is installed
      python tools/build_resume_pdf.py

- If the site address changes, regenerate the QR codes: `pip install segno` then `python tools/make_qr_codes.py`.

## Make the site faster (recommended)
Screenshots are the heaviest part. Convert them to WebP (usually 60-80% smaller):

    pip install pillow
    python tools/optimize_images.py                       # preview
    python tools/optimize_images.py --apply --update-refs # convert + update references

Check the site, then (optionally) add `--delete-originals` to remove the old PNG/JPG files.

## Other files
`404.html` (branded not-found page), `og-image.png` (link preview image), `favicon.svg`, `apple-touch-icon.png`, `robots.txt`, `sitemap.xml`.
