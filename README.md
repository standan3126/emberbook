# Emberbook

An offline companion for Enshrouded, made for an iPhone home screen. No account, no ads, no tracking.

*Unofficial fan project. Not affiliated with or endorsed by Keen Games. Enshrouded and its content are the property of Keen Games GmbH.*

## Put it online (once)

1. Make a new public repository on GitHub called `emberbook` and put these files in it, on the `main` branch.
2. In the repository: **Settings → Pages → Source → GitHub Actions**.
3. Open the **Actions** tab and wait for the green tick. The app is then at `https://YOUR-NAME.github.io/emberbook/`.
4. On the iPhone, open that address in Safari, wait for "Saved for offline use", then **Share → Add to Home Screen**.

After that, every push to `main` goes live by itself. The next time the app opens online it offers the new version.
Your saved plans, houses and builds stay on the phone and are not touched by updates.

## Change something

| You want to | Edit |
|---|---|
| Add, fix or remove a tip | `data/tips.json` (one line each: topic, then text) |
| Fix a chest size, a survivor or a Flame cost | `tools/build_data.py`, near the top (`SLOTS`), `P` and `F`, then rebuild. For a one-off, the matching line in `data/` |
| Add a house idea | `IDEAS` in `js/build.js` |
| Change a material's stand-in picture | its line in `RULES` in `js/pix.js`: words in the name, a shape, colors |
| Change colors | the first lines of `css/app.css` (day, then night). Region colors and scenery: `LAND` in `js/world.js` |
| Change how houses are made | `js/house.js` |

Or write it in the app under **Change the app**, tap **Copy everything for Claude**, and paste it to Claude.

Run `node tools/test.mjs` to check your change. The deploy job runs it too and will not publish a broken app.

## Try it on your computer

`python3 -m http.server` in this folder, then open `http://localhost:8000`. Opening `index.html` directly does not work.

## What is in here

| Folder | What it does |
|---|---|
| `data/` | All the game data. **Made by a tool**, except `tips.json`. `spots.json` has exact resource spots, `height.bin` the height of the land, `finds.json` who drops what, where creatures live and what chests can hold, `icons.json` where each picture sits in `img/icons.bin` |
| `js/` | One file per page, plus `data.js` (lookups and the materials math), `world.js` (painted scenery and Wick the flame), `extras.js` (creatures, meals, timers, progress), `bases.js` (bases, catch-up page, who makes what), `house.js` (house generator), `scene.js` (3D view), `relief.js` (height lines), `icons.js` (pictures from the game), `pix.js` (drawn stand-ins), `labels.js` (skill names), `store.js` (what you save) |
| `sw.js` | Saves the app on the phone for offline use |
| `tools/` | `build_data.py` makes `data/` and the region-colored map, `build_map.py` makes the game-style map, height lines and exact spots, `build_finds.py` makes drops, creatures, chests and pictures, `files.mjs` lists files to save offline, `test.mjs` checks everything |

## Where the data comes from

Facts and numbers were read from the game's own files by other fan projects:

- [Enshroud Buddy](https://github.com/Raka-Saka/enshroud-buddy): items, recipes, skills, quests, places, plants (November 2026 export)
- [Enshrouded Interactive Map](https://github.com/nicolasferreiraxn/Enshrouded-Interactive-Map): ore veins, exact resource spots, land heights, creature drops and spawn places, chest contents, item and creature pictures
- [MetaBot](https://metabot.gg/en/enshrouded/flame-altar): Flame level costs. Other guides disagree about levels 6 to 9, so check those in game
- [allthings.how](https://allthings.how/enshrouded-update-1-0-all-survivor-locations/): survivor locations

Patch 2 (1 December 2026) changes were added by hand: food ingredients stack to 100, Basalt counts as stone.
The item and creature pictures in `img/icons.bin` are the game's own art, © Keen Games GmbH, taken from the Enshrouded Interactive Map project. Keen Games' [Fan Project Guidelines](https://seafile.keengames.com/f/fb6dd5e1ca764daf9a99/) (November 2026) tolerate this in free, clearly labelled fan projects, and can withdraw it at any time. So keep the app free and keep the "unofficial" notice. The map pictures, block textures, app icon and stand-in pictures are drawn by this project.

To rebuild after a big patch, put a newer `game.json`, `height.png`, `shroud_levels.png`, `ore/` and `blockcolors.json`
in one folder and run `python3 -I tools/build_data.py THAT_FOLDER`. Then run
`python3 -I tools/build_map.py MAP_PROJECT_FOLDER` on a copy of the Interactive Map project.

3D view: [three.js](https://threejs.org) (MIT). Fonts: Grenze Gotisch and Alegreya Sans (SIL Open Font License). Licenses sit beside the files.
