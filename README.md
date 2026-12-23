# Mission abroad

A static site tracking fully funded or paid ways to go abroad, in five tracks: Game Design & Dev, Animation, MBA, Psychology (non-clinical) and General (jobs with visas, paid traineeships, fellowships and travel grants).

- Open `index.html` in a browser, or serve the folder with GitHub Pages.
- Data lives in `data/*.json`. Base scholarship facts sit in one file each; track overlays (`anim-`, `mba-`, `psy-`) swap in that track's programmes; `route-`, `gen-`, `animexp-`, `nodeg-` files are non-degree routes. Run `python3 tools/build.py` to regenerate `data.js`; track contents are set in `TRACKS` there.
- A target start year picker shows the round that leads to that start. Dates read on official pages are exact; others are marked ~ as expected from past rounds.
- Rupee values use x-rates.com mid-market rates from 23 Dec 2026. Campus photos come from Wikimedia Commons and link to their file pages.
- Progress you mark (Preparing, Applied, Won) is saved in your browser only.

Researched 23 Dec 2026 from official sources listed on each page. Anything not confirmed on an official page is marked "Unconfirmed".
