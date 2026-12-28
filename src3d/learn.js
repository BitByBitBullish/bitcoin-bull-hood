// One true thing about Bitcoin at every place, in plain words. It shows up once, after you're done there, and it waits for you.
// Every one of these was checked. If you add a place, add a line here. The test looks for places that teach nothing.
import { G, $ } from "./core.js";
import { player } from "./play.js";
export const FACTS = {
  statue: "Nobody owns Bitcoin. No boss, no office, no phone number. Just people all over the world running the same rules.",
  exchange: "Wall Street closes at 4 o'clock. Bitcoin never closes. Not at night, not on Sunday, not on Christmas.",
  trading: "Four different times, Bitcoin fell more than 75%. Every one of those times it later passed its old high. Nobody can promise you the next one.",
  bodega: "You don't have to buy a whole Bitcoin. One Bitcoin is 100 million little pieces called sats. You can start with a few dollars.",
  pawn: "Anybody can make up a coin in a few minutes. There are millions of them. That's why the pawn man bites everything first.",
  radar: "Bitcoin has no company, no boss and no money for ads. It spread because people told other people about it.",
  pizza: "On May 22, 2010, a man paid 10,000 Bitcoin for two pizzas. People still eat pizza every May 22 to remember it.",
  ices: "Cold storage means your keys live on something that never touches the internet. Same idea as the ice. Cold keeps it good.",
  banana: "Bananas go bad. Bitcoin can't. It's a number in a record book, so it doesn't rot, rust or get old.",
  mining: "A miner is a machine that guesses numbers, trillions of guesses every second. Whoever guesses right adds the next block and gets paid in Bitcoin.",
  water: "The water man can always bring another case. Nobody can bring more Bitcoin. There will only ever be 21 million.",
  subwayW: "A new block shows up about every 10 minutes. Sometimes it's one minute, sometimes it's an hour. Nobody can rush it.",
  court: "Every 2,016 blocks, about two weeks, Bitcoin checks how fast the miners are going. If they got faster, the rim goes up.",
  ceelo: "Mining is like rolling dice. More machines means more rolls. But nobody ever knows who wins the next block.",
  stadium: "Every season has an opening day. Bitcoin's was January 3, 2009, when the very first block was made.",
  hat: "Satoshi Nakamoto invented Bitcoin. That's a made up name. To this day, nobody has proven who was under the hat.",
  scalper: "If somebody promises to double your Bitcoin, it's a scam. Every time. Once you send it, nobody can pull it back for you.",
  mural: "You can't paint over an old block. To change one, you'd have to redo all the work that came after it, faster than everybody else.",
  records: "Every Bitcoin payment ever made is in one public record. Anybody can look at it. That record is called the blockchain.",
  rip: "Two questions to ask about any coin. Who's in charge? And who can make more? With Bitcoin the answer is nobody, and nobody.",
  fireescape: "Your 12 or 24 secret words are your fire escape. Phone breaks, the words bring your Bitcoin back. Write them on paper. Never in a photo or a text.",
  jamie: "Nobody real will ever ask for your secret words. Not support, not a broker, not your best friend. If they ask, it's a scam.",
  subwayE: "Payments ride in blocks, and a block only has so many seats. When it's crowded, whoever pays the bigger fee gets on first.",
  shell: "Bitcoin's code is out in the open. Anybody can read it, line by line. No shells, no hidden ball.",
  heaters: "Miners run hot, so some people use them to heat a house, a pool or a greenhouse. You pay for the power one time and use it twice.",
  boombox: "Thousands of computers keep the same copy of the Bitcoin record, all playing the same song. They're called nodes. You can run one at home.",
  sauce: "The order counts. The same 12 words in the wrong order won't open your wallet. Same with Grandma's sauce.",
  timecab: "In 2010 there was a website that gave away free Bitcoin, 5 at a time, just so people would try it.",
  hydrant: "New Bitcoin comes out like water from a hydrant, and about every four years somebody closes it halfway. That's the halving.",
  dutch: "Two ropes, one jumper. You can't be in two places, and you can't spend the same Bitcoin twice. That's the puzzle Satoshi solved.",
  domino: "Every block carries a fingerprint of the one before it. Change an old one and every block after it falls over.",
  icecream: "A soft fork is a rule change the old computers can still live with. A hard fork is when the road splits in two.",
  sailor: "It's not only people. Companies hold Bitcoin too. One of them has hundreds of thousands.",
  barber: "The halving is a haircut for miners. Every 210,000 blocks, about four years, what they get for a block is cut in half.",
  parade: "There have been four halvings so far: 2012, 2016, 2020 and 2024. The last new piece of Bitcoin should come around the year 2140.",
  drop: "Nobody got to buy Bitcoin before it opened. Satoshi told people it was coming, turned it on, and anybody could mine from the start.",
  fight: "A bull thinks the price is going up. A bear thinks it's going down. Nobody knows who wins the next round. Anybody who says they do is selling something.",
  cypher: "The cypherpunks were real people. Back in the 90s they wrote code to protect everybody's privacy. Bitcoin grew out of their ideas.",
  park: "You don't need permission to have a Bitcoin wallet. No bank hours, no credit check, no minimum.",
  lift: "Some people don't try to guess the right floor. They buy the same small amount every week, high or low. That's called dollar cost averaging.",
  boots: "Before it was called the blockchain, Satoshi's own early code called it the timechain. That's where the boots get their name.",
  trench: "Anybody can make a new meme coin in about a minute, a billion of them at once, and nobody has to buy it back from you. There will only ever be 21 million Bitcoin.",
  xrp: "XRP isn't Bitcoin. All 100 billion XRP were made at the start by the people who built it. Bitcoin has to be mined, one block at a time.",
  robotaxi: "Bitcoin has no driver either. Since 2009 it only broke down twice, in 2010 and 2013, for a few hours each. It's been rolling ever since.",
  uber: "Your Bitcoin address is like your street address. You can give it out. Your private key is like your house key. Never hand it to anybody.",
  blanket: "You can fake a handbag, a movie or a gold chain. Bitcoin isn't a vote: every full node checks each block and payment by itself, and throws out a fake. Don't trust, verify.",
  rocket: "Nobody knows who Satoshi is. He wrote nine pages in 2008, turned Bitcoin on in January 2009, and by 2011 he was gone. It never stopped for one day to look for him.",
  riders: "The first reward was 50 Bitcoin a block. Then 25, 12.5, 6.25, and now 3.125. Add up every one there will ever be and you never get past 21 million.",
  kicks: "Once a payment is in a block, every new block on top makes it harder to undo. Never impossible, just harder and harder. A lot of people wait for six, about an hour.",
  proof: "It's called proof of work. Finding the right number takes a mountain of guesses, checking it takes one look. The work alone doesn't make a block good. Every full node still checks that it follows the rules.",
  river: "When somebody loses their keys, that Bitcoin sinks for good. People who study it think a few million are at the bottom already."
};
const seen = new Set(); let up = null;
const close = () => { if (!up) return; up = null; $("fact").classList.remove("show"); document.documentElement.style.setProperty("--fh", "0px"); };
export function learn(id) {
  const t = FACTS[id]; if (!t || seen.has(id)) return; seen.add(id); const e = $("fact"), n = Object.keys(FACTS).length; $("fact-n").textContent = `💡 Bitcoin fact ${seen.size} of ${n}`; $("fact-t").textContent = t; e.classList.add("show"); up = { t: G.T, x: player.pos.x, z: player.pos.z, min: 3 + t.split(" ").length * .42 };
  document.documentElement.style.setProperty("--fh", e.offsetHeight + 8 + "px");
}
// it stays until he taps it, starts something new, or he read it and walked off
export function stepLearn() { if (!up) return; const s = G.T - up.t; if (G.busy || s > 45 || (s > up.min && Math.hypot(player.pos.x - up.x, player.pos.z - up.z) > 9)) close(); }
export function buildLearn() { $("fact").addEventListener("click", close); G.learn = (id) => { if (!G.skip) learn(id); }; }
export const learnQa = { FACTS, seen };
