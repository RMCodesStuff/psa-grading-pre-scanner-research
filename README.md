# psa-grading-pre-scanner-research

Research on how PSA grades trading cards, and a browser tool that estimates a card's grade from photos before you pay to have it graded.

| Folder | What it is |
|---|---|
| `scanner/` | The standalone pre-grade scanner. Open `index.html` in a browser. |
| `toploader/` | A card collection app with the scanner built in: listing checker with a maximum bid, grading page, PSA fee table, sell plans. `index.html` is the app, `pregrade.html` its scanner. |
| `toploader/build/` | The parts `toploader/index.html` is built from. Run `python3 toploader/build/build.py` after changing them. `history/` keeps the earlier build steps for reference; their input files are not included. |
| `docs/grading-research.md` | What the research found: centering limits, what each grade allows, fees, how the estimate works, and sources. |
| `tests/` | Tests that run on made-up cards and photos. |
| `experiments/` | One-off scripts used while tuning the scanner. Most need photos that are not in this repository. |

## Using the scanner

Add a photo of the front and back. It flattens the photo, measures centering, checks corners and edges for wear, and gives a low, mid and high grade with a confidence level. Photos are processed in the browser.

- "Ask Claude to inspect" and listing reading only work when the page runs inside Claude.
- The estimate is a rule of thumb. It has not been calibrated against cards PSA has graded, and photos rarely show fine scratches, print lines or dents.
- Not affiliated with PSA.

## Using Toploader from this repository

- It starts with an empty collection and saves to the browser it is opened in. Sync between devices only works in the version hosted on Claude.
- The card lookup lists (`pokemon-index.json`, `starwars-index.json`) are not included, so suggestions while typing are limited.
- Sales tax on the Check page starts at 0. Set your own rate there.

## Tests

Needs Node.js and [Playwright](https://playwright.dev) with Chromium.

    ./tests/run.sh

This draws sample photos, then runs everything four at a time in about a minute. Most of the browser tests print what they saw and fail only if a step cannot be completed, so read the logs in `tests/out/` after a change. To use your own data, set `PHOTOS` to a folder with `front.jpg`, `back.jpg`, `listing.jpg` and `closeup.jpg`, or `VAULT` to a JSON list of cards.

Keep real collections, photos and keys out of this public repository.
