# Game Design Scholarship Tracker

A static site tracking fully funded scholarships for Game Design / Game Development study abroad, with the best programs each one can fund.

- Open `index.html` in a browser, or serve the folder with GitHub Pages.
- Data lives in `data/*.json` (one file per scholarship). After editing, run `python3 tools/build.py` to regenerate `data.js`.
- Pick a target start year at the top: each scholarship shows the round that leads to it. Dates read on official pages are exact; others are marked with ~ as expected from past rounds (edit `PLANS` in `tools/build.py`).
- Progress you mark on a scholarship (Preparing, Applied, Won) is saved in your browser only.

Researched 23 Dec 2026 from official sources listed on each page. Anything not confirmed on an official page is marked "Unconfirmed".
