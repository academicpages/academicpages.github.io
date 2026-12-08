# Aswini Kumar Padhi — research website

A GitHub Pages website about my research in language models, controllable generation, counterspeech, evaluation, and AI safety. Built with Jekyll, semantic HTML, a custom responsive stylesheet, and small JavaScript enhancements.

## Run locally

Install Ruby and Bundler, then run these commands from the repository:

```sh
bundle install
bundle exec jekyll serve --host 127.0.0.1 --port 4000
```

Open http://127.0.0.1:4000. To generate the production website:

```sh
bundle exec jekyll build
```

The generated website is in `_site/`, which is not tracked. This workspace also has an ignored `local/jekyll` launcher with the dependencies already installed; use `local/jekyll build` or `local/jekyll serve` here.

## Content map

| What to update | Source |
| --- | --- |
| Research statement and homepage | `_pages/about.md` |
| Research directions | `_data/research.yml` |
| Appointments and education | `_data/profile.yml` |
| Publication summaries, authors, citations, and resource links | `_publications/` |
| Teaching, talks, industry projects, and academic highlights | `_teaching/`, `_talks/`, `_industry/`, `_portfolio/` |
| Essays and external writing destinations | `_posts/` |
| Downloadable curriculum vitae | `files/cv.pdf` |
| Shared page layout, navigation, and metadata | `_layouts/research.html` |
| Visual system and responsive styles | `assets/css/research.css` |
| Search, year filters, mobile navigation, and citation copying | `assets/js/research.js` |

A publication can be featured on the homepage with `selected: true`. Its `summary` should explain the contribution briefly; the detail page develops the research question, approach, and contribution. Include verified `paperurl`, `codeurl`, and `dataseturl` fields when available. The `bibtex` field is a YAML literal block. Existing publication and career permalinks are preserved.

Gallery photographs use compressed WebP derivatives in `images/optimized/`; originals remain in `images/`. For highlights known only to a month or year, `date` supplies sorting order and `display_date` controls what visitors see.

## Publishing

This remains a standard Jekyll repository for GitHub Pages. No new JavaScript build pipeline or hosting service is required. Publish through the repository's existing GitHub Pages configuration after reviewing and pushing the source changes to its configured publishing branch. No GitHub push is performed by a local Jekyll build.

## Editorial notes

The website uses original prose grounded in the existing biography, PDF CV, and publication records. Primary ACL Anthology records establish CSEval as NAACL 2025; the existing PDF CV still lists it under NAACL 2024 and should be corrected when the CV is next revised. The PDF itself has been preserved.

The two existing Medium destinations are retained. Both could not be verified during this redesign, and the random-variable URL appears incomplete. Replace `external_url` and the body link in its post when the canonical article URL is available.

Theme demonstration pages and the stock privacy-policy page are excluded from publication. Original theme sources remain in the repository for provenance. The custom identity does not load the old particle script, jQuery bundle, external fonts, or visitor counter. Text, navigation, and research resources remain usable without JavaScript; search and copying are progressive enhancements.

## Credits

The repository originally used [AcademicPages](https://github.com/academicpages/academicpages.github.io), based on [Minimal Mistakes](https://github.com/mmistakes/minimal-mistakes). Retained theme source is covered by the existing MIT license. Research photographs and academic content belong to their respective owners.
