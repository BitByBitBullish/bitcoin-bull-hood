# Bitcoin Bull Hood

An independent land for [Ooga Booga Land](https://oogabooga.land/): a Wall Street
alley and New York block you can walk around. Charging bull statue on dark
cobblestones, the Bitcoin Stock Exchange, a trading desk cave, chart graffiti,
miner machines warming the block, a bodega, a pawn shop that takes shitcoins and
gives Bitcoin, banana and water sellers, pizza slices and Italian ices for sats,
a subway entrance, fire escapes, streetball, murals, yellow cabs, mini Yankee
Stadium, a Cee-lo dice table (4-5-6 instant win, triples beat points, 1-2-3
instant lose, bananas only, no real money), a Yonkers tribute corner (record shop, DMX Way, Mary J. Blige Blvd, The LOX corner naming Jadakiss, Styles P and Sheek Louch, boombox, pitbull statue and dog house as a respectful DMX tribute), and Jamie Miner selling loosies for
shitcoins. Bitcoin only.

Play: https://bitbybitbullish.github.io/bitcoin-bull-hood/

Walk with arrow keys, WASD, the on-screen pad, or tap where you want to go.
Tap a spot to walk there and talk on arrival. Talk with E, Space, or the Talk
button. The camera follows you section by section, buildings and the bull
statue block your path, the hood map and HUD track your section, spots, and
bananas, and the Guide button rings your next unvisited spot. Find all 18
spots. Roll Cee-lo with the Roll button or by talking at the dice table.
4-5-6 wins instantly and 1-2-3 loses instantly, no banker roll needed.

## Run it

Open `index.html` in a browser, or serve this folder with any static file
server. No build step, no dependencies, no network calls, no storage, no
accounts, nothing collected about visitors. Your Ooga Booga Land account and
game state are not imported. The return link goes to https://oogabooga.land/.

## Connection record

`cave-connection.json` is the reviewed directory entry proposed for the
₿IFRÖST Map in Ooga Booga Land, following its independent-land contract:
separate origin, no player-state transfer, no identity, cookies, chat, voice,
inventory, or balances cross the boundary. Operator: BitByBitBullish.
Deployment: GitHub Pages from this repository, branch `main`.

License: CC0 1.0, public domain. See `LICENSE`.

## True 3D rebuild (Dec 21, 2026)

The hood is now a true 3D WebGL game (Three.js, bundled locally into
`hood3d.js`, no CDN). Source lives in `src3d/` (`bull.js` ports Rob's Ooga
bull from `bitbybitbullish.js`, `world.js` builds the hood, `main.js` is the
game). Rebuild with esbuild:

    npm install three esbuild
    npx esbuild src3d/main.js --bundle --minify --format=iife \
      --alias:three=./node_modules/three/build/three.module.js \
      --alias:three/addons/geometries/RoundedBoxGeometry.js=./node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js \
      --outfile=hood3d.js

Controls: tap/click street to walk, tap a shop or person to walk there and
act, drag to look around, WASD/arrows, one action button, hold Shoot/Roll
and release in the green. Jamie Miner roams as a persistent pest with
rotating pitches, loosie and Uber ride choices.
