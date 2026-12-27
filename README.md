# Bitcoin Bull Hood

A real 3D New York block you walk around as a gold bull. An independent land for
[Ooga Booga Land](https://oogabooga.land/), made by BitByBitBullish. Bitcoin only.

**Play: https://bitbybitbullish.github.io/bitcoin-bull-hood/**

![The gold bull in front of the Bitcoin Stock Exchange](preview.png)

Everything you spend, win or lose is pretend game money: sats, bananas and shitcoins. No real
money, no wallet, no trading, nothing to buy. Jamie Shady Whiner is not a broker. That is the joke.

## How to play

| | Phone | Computer |
|---|---|---|
| Walk | Tap the street | Click the street, or WASD / arrows |
| Do the thing | Tap a shop, a person or a car, or the orange button | Click it, or E |
| Look around | Drag | Drag |
| Zoom | Pinch | Mouse wheel |
| Charge | Charge button | Shift |
| Next spot | Compass button | G |
| Take a photo | Camera button | P |
| Sound | Speaker button | M |

There is also a small joystick on phones if you like that better. People keep talking until you tap
Next, and number keys pick an answer.

## What is in it

**21 spots:** the Bull of Yonkers, Bitcoin Stock Exchange, Trading Desk Cave, AK's bodega, pawn shop,
pizza, Italian ices, banana cart, Bitcoin Mining Store, ice cold water, subway, streetball, Cee-lo
(bananas only), Yankee Stadium, Yankee hats, the ticket scalper, bull mural, Yonkers Records, DMX
pitbull tribute, fire escape, and Jamie Shady Whiner.

**The real block train:** the train at 21 St only pulls in when somebody really finds a Bitcoin block, live from mempool.space. The board shows the last block, who found it, how many transactions rode it and what they paid. When a real one lands while you are playing, the whole hood knows.

**The time cab:** Halvin Calvin's yellow cab drives you through a tunnel of blocks to five days in Bitcoin history: the first block in 2009, pizza day in 2010, the 2017 pump, the 2021 JPEG year, and 2140 when the last bitcoin comes out. The board shows the real date, block height, coins per block and price for each stop.

**Around the block:** Showtime dancers on the subway who only take Bitcoin tips, the Saylor Shop (an unofficial fan shop with real YouTube videos), Fades by Sal the barber shop, an open hydrant, double dutch, dominoes, the Soft Fork ice cream truck, Jamie's car getting towed by Satoshi Towing, a shell game, miner heaters, a block party, robotaxis, window washers, a basket on a string from Grandma Carmela's window, cops, pigeons, a rat with a slice, and 21 hidden gold coins. There will only ever be 21. Ring the exchange bell a few times and see what the market does.

The bronze bull is an original sculpture made for this hood.

## Privacy

No accounts, no cookies, no storage, no tracking, nothing collected. The page loads its own files. It talks to
two other places and that is all:

- **mempool.space**, to hear when somebody finds a real Bitcoin block. It only listens. Nothing about you is sent
  beyond what any web request carries.
- **YouTube**, only if you open the TV in the record store or the Saylor Shop. Then YouTube's rules apply there.

Your Ooga Booga Land account and game state are never read or changed.

## Run it yourself

Serve this folder with any static file server and open it. No build needed to play.

To change the game, edit `src3d/`, then:

    npm install
    node build.mjs

That bundles everything into `hood3d.js` and stamps `index.html` so visitors get the new one. Do not
edit `hood3d.js` by hand.

| File | What it does |
|---|---|
| `src3d/main.js` | start up, the loop, touch and keys, traffic, coins, photo |
| `src3d/story.js` | every spot, every scene, every joke |
| `src3d/play.js` | the bull: walking, charging, poses, the camera |
| `src3d/city.js`, `props.js`, `windows.js` | buildings, street, things on it |
| `src3d/people.js`, `cast.js`, `cars.js`, `bull.js` | everybody and everything that moves |
| `src3d/gfx.js`, `kit.js`, `fx.js`, `audio.js`, `bell.js` | light, materials, signs, smoke, sound, the exchange bell |
| `src3d/tv.js` | the TVs with the YouTube players |
| `src3d/chain.js`, `blocks.js` | the live block feed, and 21 St station |
| `src3d/taxi.js` | the time cab, the tunnel and the five years |
| `src3d/train.js`, `shops.js`, `tow.js`, `block.js` | the subway show, the Saylor Shop and barber, the towing, the summer block |
| `src3d/world.js`, `core.js` | what is solid, finding a path, talking, the meter |
| `sculpt/` | makes the 3D models |

The models are sculpted from maths and packed into `src3d/models.data.js`. To make them again you need
Python with `numpy` and `fast_simplification`, and a C compiler:

    cd sculpt
    gcc -O3 -march=native -ffast-math -shared -fPIC -o sculpt.so sculpt.c -lm
    python3 build.py

**Testing:** add `?quality=fast` for the light version older phones get by themselves. Add `?qa=1` to turn off the
automatic quality changes, `?qa=tv` to open just the TV, `?qa=chain` to see just the block feed. `window.__hood` has hooks for walking, talking and stepping time in tests.

## Connection record

`cave-connection.json` is the directory entry written for the Ooga Booga Land map: separate
origin, no player state, identity, cookies, chat, voice, inventory or balances cross over. Operator:
BitByBitBullish. Hosted on GitHub Pages from this repository, branch `main`.

License: CC0 1.0, public domain, see `LICENSE`. three.js and the fonts keep their own licenses, see
`THIRD-PARTY.md`.
