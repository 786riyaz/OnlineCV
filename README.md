# RiyazKhan Pathan — Online CV

Static site for GitHub Pages: `index.html` (resume) and `portfolio.html` (projects).

**Live:** [Resume](https://786riyaz.github.io/OnlineCV/) · [Portfolio](https://786riyaz.github.io/OnlineCV/portfolio.html)

## Project structure
| Path | Contents |
|---|---|
| `index.html`, `portfolio.html`, `404.html` | pages |
| `project_configuration.json` | portfolio cards and their display order |
| `site_configuration.json` | hero badge and stats, resume PDF, print header, featured projects, visitor statistics |
| `css/`, `scripts/` | styles and page logic |
| `images/` | screenshots and page images |
| `tools/` | PDF builder, QR codes, image optimiser, link checker |
| `.github/workflows/` | PDF rebuild and weekly link check |

## Run locally
The pages load the JSON files with `fetch`, so serve the folder instead of opening the file directly:

    python -m http.server 8000      # then open http://localhost:8000/portfolio.html

## Featured applications
| Application | Web | Windows | Android |
|---|---|---|---|
| Personal Habit Tracker | [Open](https://habit-tracker-riyaz.vercel.app/tracker) | [Download](https://github.com/786riyaz/Electron___Projects/releases/tag/Personal_Habit_Tracker_3_SupaBase_FireBase) | [Download](https://github.com/786riyaz/React_Native___Projects/releases/tag/Personal_Habit_Tracker_3_Supabase_FireBase) |
| Personal Task Manager | [Open](https://786riyaz.github.io/Personal_Task_Manager___React_JS/) | [Download](https://github.com/786riyaz/Electron___Projects/releases/tag/Personal_Task_Manager_4_Supabase_FireBase) | [Download](https://github.com/786riyaz/React_Native___Projects/releases/tag/Personal_Task_Manager_4_Supabase_FireBase) |

The web, Windows and Android editions of each application share one Supabase account and data.

<table>
<tr>
<td width="50%"><img src="images/Freelance_Projects/Habit_Tracker_Web/02-tracker-dark.webp" alt="Personal Habit Tracker web app" width="100%"><br><sub>Personal Habit Tracker</sub></td>
<td width="50%"><img src="images/Freelance_Projects/Task_Manager_Web/01-my-day-dark.webp" alt="Personal Task Manager web app" width="100%"><br><sub>Personal Task Manager</sub></td>
</tr>
</table>

## Deploy
1. Commit and push your changes.
2. GitHub Pages: Settings > Pages > Deploy from branch (`main`, `/` root). Work done on another branch goes live after it is merged into the branch GitHub Pages serves.

## Edit content
- Resume text: `index.html`
- Colors/theme: variables at the top of `css/main.css` (`:root` = light, `[data-theme="dark"]` = dark)
- Portfolio cards: `project_configuration.json`

### Add or update a project
1. Put screenshots in `images/Freelance_Projects/<Project>/` (WebP, numbered file names).
2. Add or edit its object in `projects`.
3. Add its `name` (or `id`) to the `order` list. Projects not listed appear after the listed ones.
4. Run `python tools/check_links.py`, then preview the page locally.

The first image is the card cover. Screenshot paths are case sensitive on GitHub Pages.

### Project fields (project_configuration.json)
| Field | Used for |
|---|---|
| `id` | unique name; also the deep link: `portfolio.html#sazz-world` |
| `name`, `category`, `summary` | card title, badge, short text |
| `group` | filter button (Web Apps, Mobile & Desktop, Websites, AI, IoT, Games & Media - add your own) |
| `description`, `highlights` | "Details" popup (intro text + key-feature list) |
| `images`, `videos` | screenshots (carousel + viewer) and demo videos (popup) |
| `technologies`, `links` | tags and buttons |
| `award` | gold ribbon on the card and chip in the popup, e.g. `"award": "First Prize"` |
| `credentials` | any number of demo logins: `[{ "role": "Admin", "username": "...", "password": "..." }]` |
| `hints` / `hintsTitle` | list of example prompts shown as chips |
| `imageFallback` | text shown on the card when there are no images |

Featured projects are set in the `featured` list of `site_configuration.json` (project `id` with problem, role and result).

## Edit the hero badge and stat chips
Open `site_configuration.json`: set `hero.badge.show` to `false` to hide "Open to opportunities", change its text, or edit / empty the `hero.stats` list. `resumePdf` is the file the Download PDF button opens.

## Resume: online + printed (hard copy)
One source, two looks. On screen it is the modern website; when printed (Ctrl+P) or exported to PDF it switches to a classic
one-column resume: centered header, grey section bars, Education and Skills first, justified text, Key Projects, Awards,
and a last page with QR codes for the online resume and the portfolio (`images/qr-*.svg`).

- Print order, header details (title, date of birth), Awards and the "Other small projects" line are in `index.html` and `site_configuration.json` (`print` block; set `showDateOfBirth` to `false` to hide the date of birth).
- To keep something on the website but out of the printed copy, add the class `print-hide` to it.
- `RiyazKhan_Pathan_Resume.pdf` is rebuilt by GitHub Actions (`.github/workflows/build-resume-pdf.yml`) whenever you push changes to `index.html`, `portfolio.html`, `css/main.css`, `scripts/`, `site_configuration.json` or `project_configuration.json` to `main` (it also builds `RiyazKhan_Pathan_Portfolio.pdf`, and can be run by hand from the Actions tab). To build it yourself:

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
