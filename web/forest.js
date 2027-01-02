// Hayward forest: forest(), foresthunt(), forestsearch() and monattack(), ported from the C++ door game.
// Same `io` as rules.js, plus:
//   io.foe(monster | null)            show or clear the enemy; its `now` field is current hit points
//   io.strike(by, hit, damage, how)   by: you | foe    how: undefined | special | shot | magic
//   io.fallen(who)                    you | foe
import { spells } from './forest-data.js';
import { MONSTERS, encounters } from './monsters.js';
import { gainExp, night, stay, YN } from './rules.js';

const random = n => Math.floor(Math.random() * n), half = n => Math.trunc(n / 2);
class Dead extends Error {}
const more = (io, label = 'Continue') => io.choose([[' ', label]], { menu: true, enter: ' ' });

// life(), medival.cpp: a new player is saved once
async function life(io, p) {
  if (p.hitpts > 0) return;
  if (!p.fairies) { p.hitpts = 0; io.changed(); throw new Dead(); }
  p.fairies = false; p.hitpts = p.totalhit; io.changed();
  io.say('In your death sleep, two fairies appear.  They give your life back to you.  "Your life is important, this time you will be protected."', 'good');
  await more(io);
}

// Chance to land a blow: with a dexterity lead above the first number, `hits` times in `of`. Above 8 it always lands.
const CHANCES = [[5, 8, 9], [3, 7, 8], [0, 5, 6], [-2, 4, 5], [-4, 3, 4], [-9, 2, 3], [-Infinity, 1, 3]];
export function lands(lead, r = random) {
  if (lead > 8) return true;
  const [, hits, of] = CHANCES.find(([above]) => lead > above); return r(of) < hits;
}

function honor(io, p, n) {
  p.honor = Math.max(-30000, Math.min(30000, p.honor + n));
  io.say(`Your honor goes ${n < 0 ? 'down' : 'up'} ${Math.abs(n)} points for this deed.`, n < 0 ? 'bad' : 'good');
}

// ---------- a fight: monattack(), med3rd.cpp ----------
// Every step takes the fight `f`: io, the player p, the monster m, the dice r, and whether the monster is resting after
// a special attack. A step returns WON or OVER when it ends the fight, and nothing when the fight goes on.
const WON = true, OVER = false;

async function wound({ io, m }, damage, how) { m.now -= damage; await io.strike('you', true, damage, how); if (m.now < 1) return WON; }
async function hurt({ io, p }, damage, how) { p.hitpts -= damage; io.changed(); await io.strike('foe', true, damage, how); await life(io, p); }

const SHOOT = {
  async foe(f) {
    const { io, p, m, r } = f;
    if (!m.LP) { io.say('Your enemy has no long-range weapon.', 'dim'); return; }
    if (r(13) > half(m.aim)) { io.say(m.longmiss, 'dim'); await io.strike('foe', false, 0, 'shot'); return; }
    io.say(m.longhit, 'foe');
    if (p.armor === 0) io.say('Since you are wearing no armour, it takes your life.', 'bad');
    await hurt(f, p.armor === 0 ? p.hitpts : m.LP - p.armor, 'shot');
  },
  async you(f) {
    const { io, p, m, r } = f;
    if (!p.weaponlong || !p.ammo) { io.say("You either don't have a weapon or any ammo.", 'dim'); return; }
    p.ammo--;
    if (r(13) > half(m.aim)) { io.say('You aim is just a bit off and you miss.', 'dim'); await io.strike('you', false, 0, 'shot'); return; }
    io.say('Dead hit!  Right in the gut!', 'hit');
    if (!m.AP) io.say(`Without armour, ${m.name} drops dead.`);
    return wound(f, m.AP ? p.weaponlong - m.AP : m.now, 'shot');
  },
};
// Who shoots depends on who surprised whom.
async function longRange(f) {
  const { io, m, r } = f, seen = r(m.surprise) === 0, sneaked = !seen && r(m.surprise) === 0, both = r(2) ? ['you', 'foe'] : ['foe', 'you'];
  if (sneaked) io.say(`You surprise an animal:  ${m.name}.`);
  if (!seen && !sneaked) { io.say(m.site); io.say('Long-range combat:', 'dim'); }
  for (const who of seen ? ['foe'] : sneaked ? ['you'] : both) if (await SHOOT[who](f) === WON) return WON;
  if (seen && m.surpris) io.say(m.surpris);
}

// What each side's blow does this round, the player's first. A blow that would do nothing does 1 to 3.
const blows = ({ p, m, r }) => [p.strength - half(m.str) + p.weaponshort - m.AP + r(4), m.str - half(p.strength) + m.WP - p.armor + r(4)].map(n => n < 1 ? r(3) + 1 : n);
const words = ({ m, r }, result) => m[result + (r(3) + 1)]; // one of the monster's three ways to say "hit" or "miss"

// The special attack a monster uses this round, as [damage, text]. Never two rounds running (lspe), and only Defend tries the second after the first.
const special = (f, tries) => [[f.m.special1, f.m.spe1], [f.m.special2, f.m.spe2]].filter(([damage]) => damage > 0).slice(0, tries)
  .find(() => { const wants = f.r(5) === 0; return f.resting = wants && !f.resting; });

const MISSED = ['Your opponent easily dodges your attack.', 'Your thrust is blocked.', 'You accidently leave your chest open and you are shoved back.'], DAZED = 'Your opponents last attack left you dazed.';
const LANDED = [w => `With a strong slash, you bury your ${w} in your opponent's gut.`, () => "You thrust your weapon into your opponent's side.", w => `You sweep the enemy down and bring the butt of your ${w} to his face.`];
async function yourBlow(f, hit, damage, dazed) {
  const { io, p, r } = f, n = r(3);
  if (hit) { io.say(LANDED[n](p.weapon), 'hit'); return wound(f, damage); }
  io.say(dazed && n === 2 ? DAZED : MISSED[n], 'dim'); await io.strike('you', false, 0);
}
async function theirBlow(f, hit, damage) {
  f.io.say(words(f, hit ? 'hit' : 'miss'), hit ? 'foe' : 'dim');
  if (hit) await hurt(f, damage); else await f.io.strike('foe', false, 0);
}
const afraid = m => m.now <= m.run;
async function flee(f, tries) {
  const { io, p, r } = f;
  if (r(3) === 0) { io.say('Your enemy gets fearful and takes off into the shadows.'); p.exp = Math.min(60000, p.exp + 10); io.changed(); return OVER; }
  io.say('He tries to run but you throw him to the ground.', 'hit');
  return await wound(f, 1) ?? (tries > 1 ? flee(f, tries - 1) : undefined);
}

const COMMANDS = {
  async A(f) {
    const { io, p, m, r } = f, [mine, theirs] = blows(f), iLand = lands(p.dex - m.dex, r), theyLand = lands(m.dex - p.dex, r), sp = special(f, 1);
    if (sp) { io.say(sp[1], 'foe'); await hurt(f, sp[0], 'special'); return yourBlow(f, iLand, mine, true); }
    if (r(2)) { // it goes first, and when it tries to run, it tries again instead of your blow
      if (afraid(m)) return flee(f, 2);
      await theirBlow(f, theyLand, theirs); return yourBlow(f, iLand, mine);
    }
    return await yourBlow(f, iLand, mine) ?? (afraid(m) ? flee(f, 1) : theirBlow(f, theyLand, theirs));
  },
  async D(f) {
    const { io, p } = f, [, theirs] = blows(f), sp = special(f, 2), damage = sp ? sp[0] : theirs;
    io.say(sp ? sp[1] : words(f, 'hit'), 'foe');
    if (p.shield >= damage) { io.say('You successfully block the attack.', 'good'); await io.strike('foe', false, 0); return; }
    io.say('The attack seems to go right through your shield.', 'bad'); await hurt(f, damage, sp && 'special');
  },
  M: magic,
  async R({ io }) { io.say('You turn around and run like hell.'); return OVER; },
};

// True if the monster died. The "testing cuts" at the top of the original, which give everyone 100 magic and ten spells in every fight, are left out.
export async function fight(io, p, kind, r = random) {
  const f = { io, p, r, m: { ...kind, now: kind.hit }, resting: false }; io.foe(f.m);
  let end = await longRange(f);
  while (end === undefined) end = await COMMANDS[await io.choose([['A', 'Attack'], ['D', 'Defend'], ['M', 'Magic attack'], ['R', 'Run']], { menu: true, enter: 'A' })](f);
  if (end === WON) await spoils(f);
  return end;
}

// What the codes in a spell's file do to the player p or the monster m
const EFFECTS = {
  ES: (p, m, n) => { m.str += n; }, ED: (p, m, n) => { m.dex += n; }, EH: (p, m, n) => { m.now += n; },
  PH: (p, m, n) => { p.hitpts = Math.min(p.totalhit, p.hitpts + n); },
  F: (p, m, n) => { if (m.hit <= n) m.now = 0; },
};
// the 'M' branch of monattack(): using magic doesn't give the enemy a turn
async function magic({ io, p, m }) {
  if (!p.spells.length) { io.say("You don't know any spells yet.", 'dim'); return; }
  const pick = await io.choose([...p.spells.map((n, i) => [String(i), spells[n].name, spells[n].cost + ' magic']), ['F', 'Forget that!']], { cancel: 'F' });
  if (pick === 'F') return;
  const s = spells[p.spells[+pick]], say = (text, who) => io.say(text.replaceAll('{foe}', m.name), ...who ? [who] : []), before = m.now;
  if (p.spec < s.cost) { io.say('You have no magic in you right now.', 'bad'); return; }
  p.spec -= s.cost; say(s.text, 'hit');
  s.effects.forEach(([code, n]) => EFFECTS[code](p, m, n));
  io.changed(); await io.strike('you', before > m.now, before - m.now, 'magic');
  const end = m.now < 1 ? s.dead : s.alive; if (end) say(end);
  if (m.now < 1) return WON;
}

async function spoils({ io, p, m, r }) {
  m.now = 0; await io.fallen('foe');
  io.say("You stand over your victom's body, triumphant.");
  p.kills = Math.min(60000, p.kills + 1);
  if (!m.coins) io.say('You find no coins.', 'dim');
  else { const n = m.coins + r(3); p.coins = Math.min(60000, p.coins + n); io.say(`You are able to scavenge ${n} coins.`, 'good'); }
  if (!m.skins) io.say("You can't get a decent skin from the monster.", 'dim');
  else { io.say('You cut off a fine skin from the animal.'); if (p.skins >= 10) io.say("You can't seem to carry this skin!", 'bad'); else p.skins++; }
  const worth = m.str + m.dex + m.WP + m.AP + m.LP, outgrown = p.skill > 9;
  if (outgrown) io.say('Maybe you should try another town.', 'bad');
  gainExp(io, p, outgrown ? half(worth) : worth); honor(io, p, 1); io.say('Way to go!'); io.changed();
}

// ---------- hunting ----------
// turncheck(2), medival.cpp
async function turn(io, p) {
  if (p.hunger === 'D') { io.say('YOU ARE DYING OF HUNGER!', 'bad'); p.hitpts -= 2; io.changed(); await life(io, p); }
  if (p.turns < 1) { io.say('Sorry, no turns left.', 'bad'); return false; }
  if (p.forest < 1) { io.say('Sorry, no hunting turns left.', 'bad'); return false; }
  p.forest--; p.turns--; io.changed();
  if (p.turns > 0 && p.turns <= 5) io.say(`Warning: ${p.turns - 1} turns left!`, 'bad'); // one too few, as in the original
  return true;
}

// foresthunt(), medival.cpp. A new player always meets the squirrel the horseman warned about.
export function meet(p, r = random, place = 'Hayward Forest') {
  if (p.newp) return MONSTERS.find(m => m.name === 'Red Squirrel');
  const all = encounters(place, p.skill);
  let roll = r(all.reduce((sum, e) => sum + e.weight, 0));
  return all.find(e => (roll -= e.weight) < 0).monster;
}

const HORSEMAN = ['As you approach the forest, an armoured man on a horse races out of the shadows.  You draw your weapon as the horseman slows to a trot and heads towards you.  "Lay down your weapon, I am not a threat."  he says.  You hesitate, but decide to go ahead.  You sheath your weapon but leave it unstrapped.',
  '"I have come from a dreadful battle.  I group of savages ambushed me.  I managed to slay them all, but on the way out a Red Squirrel fell from the trees above and managed to rip blood from my neck.  I barely esacaped the vicious beast\'s hold.  If you can kill the beast, I would be grateful."',
  '"I believe you are new here.  Be careful in that forest.  If your hit points fall below 5, RUN!  The ale in the tavern can be mighty refreshing.  If you are looking for money out of the forest, only fight people.  There is a healing well in the forest, but I can usually only find it once a day."',
  '"Something very important:  if your strength and dexterity are 1 and you are facing an opponent with values of 3 or more, you are outmatched.  Do not fight something that will rip your arms off."', '"Be careful, and don\'t be too brave to run."', 'The horseman goes on his way.  You continue on to the forest.'];

// foresthunt(): 'T' refreshes at the tavern, 'L' goes back to the edge of the forest
const HIDDEN = { H: cabin, M: monks, T: cemetery }; // not on the menu in the original either: you have to be told, or guess
async function hunt(io, p) {
  for (;;) {
    io.scene('woods'); io.say('What would you like to do, warrior?');
    const com = await io.choose([['C', 'Continue hunting', `${p.forest} left`], ['R', 'Refresh at the tavern'], ['Q', 'Quick mode', p.quick ? 'on' : 'off'], ['L', 'Leave'], ...Object.keys(HIDDEN).map(k => [k])], { menu: true, enter: 'C', cancel: 'L' });
    if (com === 'R') return 'T';
    if (com === 'L') return 'L';
    if (com === 'Q') { p.quick = !p.quick; io.changed(); continue; }
    if (!await turn(io, p)) continue;
    if (HIDDEN[com]) { await HIDDEN[com](io, p); continue; }
    await fight(io, p, meet(p)); io.foe(null);
    if (p.dex === 1) io.say('After that fight, the thought of training comes to your head.');
    p.newp = false; io.changed();
  }
}

const knows = (p, n) => p.spells.includes(n), learn = (p, n) => p.spells.push(n);
function magicUp(io, p) { p.spec = Math.min(40, p.spec + 1); p.spectotal = Math.min(40, p.spectotal + 1); io.say('Magic ability raised 1 point!', 'good'); io.changed(); }

// ---------- hidden places ----------
// What the man in the cabin does for you: the first that fits
const ADVICE = [
  [p => !knows(p, 1), (io, p) => { io.say('"I see."  The man waves his hand over your head. "Now you have the magical ability to heal yourself in battle.  But this is a fraction of your ability.  Come back when you are more learned in the way of the land."'); learn(p, 1); io.changed(); }],
  [p => p.skill > 3 && !knows(p, 6), async (io, p) => {
    io.say('"Perhaps you are ready for an advancement in your magical ability.  See this bowl of liquid.  Inhale it but do not touch.  If you are ready to advance, you will learn a helpful spell."'); await more(io);
    io.say('You inhale it deeply, and your magic level increases.  You have learned VANISH.', 'good'); learn(p, 6); magicUp(io, p);
  }],
  [p => p.skill > 4, async (io, p) => {
    io.say('I could help you, but it would cost you your chance for training until the next skill level.  Still want training?');
    if (await io.choose(YN, { enter: 'Y', cancel: 'Y' }) === 'N') io.say('"Sorry, you don\'t have a training point to use."');
    else if (p.trainpts < 1) io.say('It appears you cannot advance.'); else { io.say('The man waves his hand...'); p.trainpts--; magicUp(io, p); }
  }],
  [() => true, io => io.say('"There is nothing I can do for you right now."')],
];
async function cabin(io, p) { // hevent(), med2.cpp
  io.say('You are standing in a small cabin obviously made from the forest around it.  A short puggy man stands ready to assist you.');
  await stay(io, [['A', 'Ask for Advice'], ['L', 'Leave']], { A: () => ADVICE.find(([fits]) => fits(p))[1](io, p) });
}

async function monks(io, p) { // monks(), med2.cpp
  if (knows(p, 8)) { p.forest++; io.changed(); return; }
  io.say('You come upon a small camp of tents and small houses built into the side of trees.  Many cloaked figures walk the camp.  Some turn towards you while others do not notice your present.');
  await stay(io, [['R', 'Talk to red cloaked man'], ['T', 'Talk to green cloaked man'], ['G', 'Go into stone temple'], ['L', 'Leave']], {
    R: () => io.say('He says nothing, instead he points to the stone temple.'),
    T: () => io.say('"Come for power?  When asked the riddle, think not of physical objects.  When thy mind is upon the mystical world, thou shalt gain thy reward."'),
    G: () => temple(io, p),
  });
}
async function temple(io, p) {
  io.say('You enter the small stone temple...');
  if (knows(p, 8) || p.skill < 3) { io.say('"LEAVE!  We can teach your uneducated kind nothing!"', 'bad'); io.say('With a blast of smoke, you are back outside.'); return; }
  io.say('"Will you take the challenge for power knowing failure may cost you dearly?"');
  if (await io.choose(YN, { enter: 'Y', cancel: 'N' }) === 'N') { io.say('"Then leave!  Miserable soul!"'); return; }
  io.say('My soul surrounds you.  You hear me, but I make no sound.  You see me, but I am invisible.  In my eyes, you were born, and in my hands, you will die.  You can not kill me, nor can you stop me.  Only in my wish, will you answer this question.  What am I?');
  if ((await io.ask(14, [], 'Answer')).trim().toLowerCase() === 'destiny') { io.say('"CORRECT!  Your reward is this scroll."  You have learned TAUNT.', 'good'); learn(p, 8); gainExp(io, p, 10); return; }
  io.say('"You have failed the challenge.  Your reward is death."  The cloaked figure raises his staff!', 'bad');
  const cry = await io.choose([['B', 'Cry and Plead for your life'], ['T', 'Stand stout and take it like a man']]) === 'B';
  honor(io, p, cry ? -5 : 5);
  io.say(cry ? '"A coward you are!"  And a light comes from his staff.' : '"A brave man you are, but bravery can be a person\'s downfall!"  A light comes from his staff.');
  io.say('Hitpoints go down to 1!', 'bad'); p.hitpts = 1; io.changed();
}

async function cemetery(io, p) { // cemetary(), med2.cpp
  if (knows(p, 7)) { p.forest++; io.changed(); return; }
  io.say('You are standing in the middle of an old and run-down cemetary.  Most of the tombstones, if standing, are chipped and cracked making them unreadable.'); await io.pause();
  io.say('As you are about to leave, a dense mist forms around a large masoleum and a ghostly figure forms in front of you.  It appears that it is trying to speak but you can hear no words.  A vial of potion materaulizes in your hand.  Drink it down?');
  if (await io.choose(YN, { enter: 'Y', cancel: 'N' }) === 'N') return io.say('You run out of the cemetary with your tail between your legs.');
  io.say('You drink the potion down...'); await io.pause(); io.say('You have learned BANISH.', 'good'); learn(p, 7); magicUp(io, p);
}

// ---------- searching ----------
const SIPS = [['forest', 4, 'Four extra forest fights awarded.'], ['fish', 4, 'Four extra fishing turns awarded.'], ['mountains', 4, 'Four extra mountain turns awarded.']];
const sipped = () => SIPS[random(4)] ?? (random(5000) === 2500 ? ['strength', 1, 'One extra strength point awarded.'] : ['farm', 1, 'One extra farming turn awarded.']);
async function well(io, p) { // healingwell(), med3rd.cpp
  if (p.well) return io.say("You can't seem to find the well again.", 'bad');
  const done = { S: false, D: false }, once = (k, refusal, give) => () => { if (done[k]) io.say(refusal, 'bad'); else { done[k] = true; io.say(give(), 'good'); } io.changed(); };
  io.say('You wander onto a clear blue spring.  A white light shines from the bottom of the pool.  The water looks very refreshing, do you sip some?');
  await stay(io, [['S', 'Sip some of the water'], ['D', 'Drink all you can'], ['L', 'Leave']], {
    S: once('S', 'You have sipped all you want.', () => { const [what, n, text] = sipped(); p[what] += n; return text; }),
    D: once('D', 'You have drank all you can.', () => { p.hitpts = p.totalhit; return 'Your hitpoints are restored!'; }),
  });
  p.well = true; io.changed();
}

const MOVES = { // the two ways money goes at the Treasure Hole
  D: { from: 'coins', to: 'bank', asks: 'deposit', verb: 'Deposit', short: "You don't have that many.", done: n => `${n} deposited in Treasure Hole.` },
  W: { from: 'bank', to: 'coins', asks: 'withdrawel', verb: 'Withdraw', short: "There isn't that many in the hole.", done: n => `${n} taken from the Treasure Hole.` },
};
async function move(io, p, { from, to, asks, verb, short, done }) {
  const total = Math.min(p[from], 60000 - p[to]);
  io.say(`How much would you like to ${asks}? 1 for all (0-${total})`);
  const n = parseInt(await io.ask(5, [], verb), 10), sum = n === 1 ? total : n;
  if (n > total) io.say(short, 'bad');
  else if (!(n > 0)) io.say('Invalid number.', 'bad');
  else { p[from] -= sum; p[to] += sum; io.say(done(sum), 'good'); io.changed(); }
}
const hole = (io, p) => stay(io, [['D', 'Deposit'], ['W', 'Withdraw'], ['L', 'Leave']], { D: () => move(io, p, MOVES.D), W: () => move(io, p, MOVES.W) }, // bank(), med3rd.cpp. Coins here survive your death.
  () => { io.say(`Money in hand:  ${p.coins}`); io.say(`Money in hole:  ${p.bank}`); });

const search = (io, p) => stay(io, [['H', 'Healing Well'], ['T', 'Treasure Hole'], ['L', 'Stop searching']], { H: () => well(io, p), T: () => hole(io, p) }, () => io.say('Searching the forest, you find:')); // forestsearch(), med3rd.cpp

// hayward() case 'E'. `hunting` skips the edge of the forest: the tavern's back door leads straight to the hunt.
// Resolves to 'T' (tavern) or 'L' (town).
export async function forest(io, p, hunting) {
  io.scene('woods'); io.foe(null);
  try {
    if (p.hitpts < 1) throw new Dead();
    if (hunting) { if (await hunt(io, p) === 'T') return 'T'; }
    else io.say('The forest is very large but not thickly wooded.  There seems to be no paths or animal trails to follow.  In fact, you wonder if there are animals to kill in this peaceful forest.  But as you start getting deeper into it, you start to get an erie feeling that many eyes are stareing at you.');
    for (;;) {
      const com = await io.choose([['H', 'Hunt'], ['S', 'Search the forest'], ['L', 'Leave']], { menu: true, cancel: 'L' });
      if (com === 'L') return 'L';
      if (com === 'S') { await search(io, p); continue; }
      if (p.newp) { for (const t of HORSEMAN) io.say(t); await more(io); }
      if (await hunt(io, p) === 'T') return 'T';
    }
  } catch (e) {
    if (!(e instanceof Dead)) throw e;
    p.newp = false;
    await io.fallen('you');
    io.say('You fall to the ground.  Then you see your dead bloody body below you as you rise up.', 'bad');
    io.say('Sorry, you are dead.  Call back tomorrow.', 'bad');
    await more(io, 'Skip to tomorrow'); // the original hangs up on you here
    night(p); io.changed(); return 'L';
  }
}
