// Hayward forest: forest(), foresthunt(), forestsearch() and monattack(), ported from the C++ door game.
// Same `io` as rules.js, plus:
//   io.foe(monster | null)            show or clear the enemy; its `now` field is current hit points
//   io.strike(by, hit, damage, how)   by: you | foe    how: undefined | special | shot | magic
//   io.fallen(who)                    you | foe
import { spells } from './forest-data.js';
import { MONSTERS, encounters } from './monsters.js';
import { gainExp, night } from './rules.js';

const random = n => Math.floor(Math.random() * n), half = n => Math.trunc(n / 2);
class Dead extends Error {}
const more = (io, label = 'Continue') => io.choose([[' ', label]], { menu: true, enter: ' ' });

// life(), medival.cpp: a new player is saved once
async function life(io, p) {
  if (p.hitpts > 0) return;
  if (p.fairies) {
    p.fairies = false; p.hitpts = p.totalhit; io.changed();
    io.say('In your death sleep, two fairies appear.  They give your life back to you.  "Your life is important, this time you will be protected."', 'good');
    await more(io); return;
  }
  p.hitpts = 0; io.changed(); throw new Dead();
}

// chance to land a blow, from the difference in dexterity
export function lands(d, r = random) {
  if (d > 8) return true;
  const [n, k] = d > 5 ? [9, 8] : d > 3 ? [8, 7] : d > 0 ? [6, 5] : d > -2 ? [5, 4] : d > -4 ? [4, 3] : d > -9 ? [3, 2] : [3, 1];
  return r(n) < k;
}

function honor(io, p, n) {
  p.honor = Math.max(-30000, Math.min(30000, p.honor + n));
  io.say(`Your honor goes ${n < 0 ? 'down' : 'up'} ${Math.abs(n)} points for this deed.`, n < 0 ? 'bad' : 'good');
}

// monattack(), med3rd.cpp. True if the monster died. The "testing cuts" at the top of the original, which
// give everyone 100 magic and ten spells in every fight, are left out.
export async function fight(io, p, kind, r = random) {
  const m = { ...kind, now: kind.hit };
  io.foe(m);
  const them = async (dmg, how) => { p.hitpts -= dmg; io.changed(); await io.strike('foe', true, dmg, how); await life(io, p); };
  // long range: who shoots depends on who surprised whom
  const seen = r(m.surprise) === 0, sneaked = !seen && r(m.surprise) === 0;
  let order = r(2) ? ['you', 'foe'] : ['foe', 'you'];
  if (seen) order = ['foe']; else if (sneaked) order = ['you'];
  if (sneaked) io.say(`You surprise an animal:  ${m.name}.`); else if (!seen) io.say(m.site);
  if (!seen && !sneaked) io.say('Long-range combat:', 'dim');
  for (const who of order) {
    if (who === 'foe') {
      if (!m.LP) { io.say('Your enemy has no long-range weapon.', 'dim'); continue; }
      if (r(13) <= half(m.aim)) {
        io.say(m.longhit, 'foe');
        if (p.armor === 0) { io.say('Since you are wearing no armour, it takes your life.', 'bad'); await them(p.hitpts, 'shot'); }
        else await them(m.LP - p.armor, 'shot');
      } else { io.say(m.longmiss, 'dim'); await io.strike('foe', false, 0, 'shot'); }
    } else if (!p.weaponlong || !p.ammo) io.say("You either don't have a weapon or any ammo.", 'dim');
    else {
      p.ammo--;
      if (r(13) > half(m.aim)) { io.say('You aim is just a bit off and you miss.', 'dim'); await io.strike('you', false, 0, 'shot'); continue; }
      io.say('Dead hit!  Right in the gut!', 'hit');
      const dmg = m.AP ? p.weaponlong - m.AP : m.now;
      if (!m.AP) io.say(`Without armour, ${m.name} drops dead.`);
      m.now -= dmg; await io.strike('you', true, dmg, 'shot');
      if (m.now < 1) return spoils(io, p, m, r);
    }
  }
  if (seen && m.surpris) io.say(m.surpris);

  let resting = false; // lspe: no special attack two rounds running
  const special = both => { // [damage, text] when the monster uses its special this round. Only Defend tries the second after the first.
    for (const [dmg, text] of [[m.special1, m.spe1], [m.special2, m.spe2]]) {
      if (!(dmg > 0)) continue;
      const roll = r(5);
      if (resting) resting = false;
      else if (roll === 0) { resting = true; return [dmg, text]; }
      if (!both) return null;
    }
    return null;
  };
  for (;;) {
    const com = await io.choose([['A', 'Attack'], ['D', 'Defend'], ['M', 'Magic attack'], ['R', 'Run']], { menu: true, enter: 'A' });
    if (com === 'R') { io.say('You turn around and run like hell.'); return false; }
    if (com === 'M') { if (await magic(io, p, m, r)) return spoils(io, p, m, r); continue; }
    let mine = p.strength - half(m.str) + p.weaponshort - m.AP + r(4), theirs = m.str - half(p.strength) + m.WP - p.armor + r(4);
    if (mine < 1) mine = r(3) + 1;
    if (theirs < 1) theirs = r(3) + 1;

    if (com === 'D') {
      const sp = special(true);
      if (sp) theirs = sp[0];
      io.say(sp ? sp[1] : m['hit' + (r(3) + 1)], 'foe');
      if (p.shield >= theirs) { io.say('You successfully block the attack.', 'good'); await io.strike('foe', false, 0); }
      else { io.say('The attack seems to go right through your shield.', 'bad'); await them(theirs, sp && 'special'); }
      continue;
    }

    const iLand = lands(p.dex - m.dex, r), theyLand = lands(m.dex - p.dex, r), sp = special();
    if (sp) { io.say(sp[1], 'foe'); await them(sp[0], 'special'); }
    const turns = sp ? ['you'] : r(2) ? ['foe', 'you'] : ['you', 'foe'];
    for (const who of turns) {
      if (who === 'you') {
        const n = r(3);
        if (!iLand) {
          io.say(['Your opponent easily dodges your attack.', 'Your thrust is blocked.', sp ? 'Your opponents last attack left you dazed.' : 'You accidently leave your chest open and you are shoved back.'][n], 'dim');
          await io.strike('you', false, 0); continue;
        }
        io.say([`With a strong slash, you bury your ${p.weapon} in your opponent's gut.`, "You thrust your weapon into your opponent's side.", `You sweep the enemy down and bring the butt of your ${p.weapon} to his face.`][n], 'hit');
        m.now -= mine; await io.strike('you', true, mine);
        if (m.now < 1) return spoils(io, p, m, r);
      } else {
        if (m.now <= m.run) {
          for (let tries = turns[0] === 'foe' ? 2 : 1; tries > 0; tries--) { // going first, it tries again instead of your blow
            if (r(3) === 0) { io.say('Your enemy gets fearful and takes off into the shadows.'); p.exp = Math.min(60000, p.exp + 10); io.changed(); return false; }
            io.say('He tries to run but you throw him to the ground.', 'hit'); m.now--; await io.strike('you', true, 1);
            if (m.now < 1) return spoils(io, p, m, r);
          }
          break;
        }
        if (theyLand) { io.say(m['hit' + (r(3) + 1)], 'foe'); await them(theirs); }
        else { io.say(m['miss' + (r(3) + 1)], 'dim'); await io.strike('foe', false, 0); }
      }
    }
  }
}

// the 'M' branch of monattack(): using magic doesn't give the enemy a turn
async function magic(io, p, m) {
  if (!p.spells.length) io.say("You don't know any spells yet.", 'dim');
  else {
    const pick = await io.choose([...p.spells.map((n, i) => [String(i), spells[n].name, spells[n].cost + ' magic']), ['F', 'Forget that!']], { cancel: 'F' });
    if (pick === 'F') return false;
    const s = spells[p.spells[+pick]];
    if (p.spec < s.cost) { io.say('You have no magic in you right now.', 'bad'); return false; }
    p.spec -= s.cost;
    const fill = t => t.replaceAll('{foe}', m.name), before = m.now;
    io.say(fill(s.text), 'hit');
    for (const [k, v] of s.effects) {
      if (k === 'ES') m.str += v; if (k === 'ED') m.dex += v; if (k === 'EH') m.now += v;
      if (k === 'PH') p.hitpts = Math.min(p.totalhit, p.hitpts + v);
      if (k === 'F' && m.hit <= v) m.now = 0;
    }
    io.changed(); await io.strike('you', before > m.now, before - m.now, 'magic');
    const end = m.now < 1 ? s.dead : s.alive; if (end) io.say(fill(end));
    return m.now < 1;
  }
  return false;
}

async function spoils(io, p, m, r) {
  m.now = 0; await io.fallen('foe');
  io.say("You stand over your victom's body, triumphant.");
  p.kills = Math.min(60000, p.kills + 1);
  if (!m.coins) io.say('You find no coins.', 'dim');
  else { const n = m.coins + r(3); p.coins = Math.min(60000, p.coins + n); io.say(`You are able to scavenge ${n} coins.`, 'good'); }
  if (!m.skins) io.say("You can't get a decent skin from the monster.", 'dim');
  else { io.say('You cut off a fine skin from the animal.'); if (p.skins >= 10) io.say("You can't seem to carry this skin!", 'bad'); else p.skins++; }
  let gain = m.str + m.dex + m.WP + m.AP + m.LP;
  if (p.skill > 9) { io.say('Maybe you should try another town.', 'bad'); gain = half(gain); }
  gainExp(io, p, gain); honor(io, p, 1); io.say('Way to go!'); io.changed();
  return true;
}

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
async function hunt(io, p) {
  for (;;) {
    io.scene('woods'); io.say('What would you like to do, warrior?');
    // H, M and T aren't on the menu in the original either: you have to be told, or guess
    const com = await io.choose([['C', 'Continue hunting', `${p.forest} left`], ['R', 'Refresh at the tavern'], ['Q', 'Quick mode', p.quick ? 'on' : 'off'], ['L', 'Leave'], ['H'], ['M'], ['T']], { menu: true, enter: 'C', cancel: 'L' });
    if (com === 'R') return 'T';
    if (com === 'L') return 'L';
    if (com === 'Q') { p.quick = !p.quick; io.changed(); continue; }
    if (!await turn(io, p)) continue;
    if (com !== 'C') { await { H: cabin, M: monks, T: cemetery }[com](io, p); continue; }
    await fight(io, p, meet(p)); io.foe(null);
    if (p.dex === 1) io.say('After that fight, the thought of training comes to your head.');
    p.newp = false; io.changed();
  }
}

const learn = (p, n) => p.spells.push(n);
function magicUp(io, p) { p.spec = Math.min(40, p.spec + 1); p.spectotal = Math.min(40, p.spectotal + 1); io.say('Magic ability raised 1 point!', 'good'); io.changed(); }

async function cabin(io, p) { // hevent(), med2.cpp
  io.say('You are standing in a small cabin obviously made from the forest around it.  A short puggy man stands ready to assist you.');
  while (await io.choose([['A', 'Ask for Advice'], ['L', 'Leave']], { menu: true, cancel: 'L' }) === 'A') {
    if (!p.spells.includes(1)) { io.say('"I see."  The man waves his hand over your head. "Now you have the magical ability to heal yourself in battle.  But this is a fraction of your ability.  Come back when you are more learned in the way of the land."'); learn(p, 1); io.changed(); }
    else if (p.skill > 3 && !p.spells.includes(6)) { io.say('"Perhaps you are ready for an advancement in your magical ability.  See this bowl of liquid.  Inhale it but do not touch.  If you are ready to advance, you will learn a helpful spell."'); await more(io); io.say('You inhale it deeply, and your magic level increases.  You have learned VANISH.', 'good'); learn(p, 6); magicUp(io, p); }
    else if (p.skill > 4) {
      io.say('I could help you, but it would cost you your chance for training until the next skill level.  Still want training?');
      if (await io.choose([['Y', 'Yes'], ['N', 'No']], { enter: 'Y', cancel: 'Y' }) === 'N') io.say('"Sorry, you don\'t have a training point to use."');
      else if (p.trainpts < 1) io.say('It appears you cannot advance.'); else { io.say('The man waves his hand...'); p.trainpts--; magicUp(io, p); }
    } else io.say('"There is nothing I can do for you right now."');
  }
}

async function monks(io, p) { // monks(), med2.cpp
  if (p.spells.includes(8)) { p.forest++; io.changed(); return; }
  io.say('You come upon a small camp of tents and small houses built into the side of trees.  Many cloaked figures walk the camp.  Some turn towards you while others do not notice your present.');
  for (;;) {
    const com = await io.choose([['R', 'Talk to red cloaked man'], ['T', 'Talk to green cloaked man'], ['G', 'Go into stone temple'], ['L', 'Leave']], { menu: true, cancel: 'L' });
    if (com === 'L') return;
    if (com === 'R') { io.say('He says nothing, instead he points to the stone temple.'); continue; }
    if (com === 'T') { io.say('"Come for power?  When asked the riddle, think not of physical objects.  When thy mind is upon the mystical world, thou shalt gain thy reward."'); continue; }
    io.say('You enter the small stone temple...');
    if (p.spells.includes(8) || p.skill < 3) { io.say('"LEAVE!  We can teach your uneducated kind nothing!"', 'bad'); io.say('With a blast of smoke, you are back outside.'); continue; }
    io.say('"Will you take the challenge for power knowing failure may cost you dearly?"');
    if (await io.choose([['Y', 'Yes'], ['N', 'No']], { enter: 'Y', cancel: 'N' }) === 'N') { io.say('"Then leave!  Miserable soul!"'); continue; }
    io.say('My soul surrounds you.  You hear me, but I make no sound.  You see me, but I am invisible.  In my eyes, you were born, and in my hands, you will die.  You can not kill me, nor can you stop me.  Only in my wish, will you answer this question.  What am I?');
    if ((await io.ask(14, [], 'Answer')).trim().toLowerCase() === 'destiny') { io.say('"CORRECT!  Your reward is this scroll."  You have learned TAUNT.', 'good'); learn(p, 8); gainExp(io, p, 10); continue; }
    io.say('"You have failed the challenge.  Your reward is death."  The cloaked figure raises his staff!', 'bad');
    const cry = await io.choose([['B', 'Cry and Plead for your life'], ['T', 'Stand stout and take it like a man']]) === 'B';
    honor(io, p, cry ? -5 : 5);
    io.say(cry ? '"A coward you are!"  And a light comes from his staff.' : '"A brave man you are, but bravery can be a person\'s downfall!"  A light comes from his staff.');
    io.say('Hitpoints go down to 1!', 'bad'); p.hitpts = 1; io.changed();
  }
}

async function cemetery(io, p) { // cemetary(), med2.cpp
  if (p.spells.includes(7)) { p.forest++; io.changed(); return; }
  io.say('You are standing in the middle of an old and run-down cemetary.  Most of the tombstones, if standing, are chipped and cracked making them unreadable.'); await io.pause();
  io.say('As you are about to leave, a dense mist forms around a large masoleum and a ghostly figure forms in front of you.  It appears that it is trying to speak but you can hear no words.  A vial of potion materaulizes in your hand.  Drink it down?');
  if (await io.choose([['Y', 'Yes'], ['N', 'No']], { enter: 'Y', cancel: 'N' }) === 'N') return io.say('You run out of the cemetary with your tail between your legs.');
  io.say('You drink the potion down...'); await io.pause(); io.say('You have learned BANISH.', 'good'); learn(p, 7); magicUp(io, p);
}

async function well(io, p) { // healingwell(), med3rd.cpp
  if (p.well) return io.say("You can't seem to find the well again.", 'bad');
  let sip = false, drunk = false;
  io.say('You wander onto a clear blue spring.  A white light shines from the bottom of the pool.  The water looks very refreshing, do you sip some?');
  for (;;) {
    const com = await io.choose([['S', 'Sip some of the water'], ['D', 'Drink all you can'], ['L', 'Leave']], { menu: true, cancel: 'L' });
    if (com === 'L') { p.well = true; return io.changed(); }
    if (com === 'D') { if (drunk) io.say('You have drank all you can.', 'bad'); else { drunk = true; p.hitpts = p.totalhit; io.say('Your hitpoints are restored!', 'good'); } }
    else if (sip) io.say('You have sipped all you want.', 'bad');
    else {
      sip = true; const n = random(4);
      if (n < 3) { const [k, name] = [['forest', 'forest fights'], ['fish', 'fishing turns'], ['mountains', 'mountain turns']][n]; p[k] += 4; io.say(`Four extra ${name} awarded.`, 'good'); }
      else if (random(5000) === 2500) { p.strength++; io.say('One extra strength point awarded.', 'good'); } else { p.farm++; io.say('One extra farming turn awarded.', 'good'); }
    }
    io.changed();
  }
}

async function hole(io, p) { // bank(), med3rd.cpp. Coins here survive your death.
  for (;;) {
    io.say(`Money in hand:  ${p.coins}`); io.say(`Money in hole:  ${p.bank}`);
    const com = await io.choose([['D', 'Deposit'], ['W', 'Withdraw'], ['L', 'Leave']], { menu: true, cancel: 'L' });
    if (com === 'L') return;
    const dep = com === 'D', [from, to] = dep ? ['coins', 'bank'] : ['bank', 'coins'], total = Math.min(p[from], 60000 - p[to]);
    io.say(`How much would you like to ${dep ? 'deposit' : 'withdrawel'}? 1 for all (0-${total})`);
    let n = parseInt(await io.ask(5, [], dep ? 'Deposit' : 'Withdraw'), 10);
    if (n > total) io.say(dep ? "You don't have that many." : "There isn't that many in the hole.", 'bad');
    else if (!(n > 0)) io.say('Invalid number.', 'bad');
    else { if (n === 1) n = total; p[from] -= n; p[to] += n; io.say(dep ? `${n} deposited in Treasure Hole.` : `${n} taken from the Treasure Hole.`, 'good'); io.changed(); }
  }
}

async function search(io, p) { // forestsearch(), med3rd.cpp
  for (;;) {
    io.say('Searching the forest, you find:');
    const com = await io.choose([['H', 'Healing Well'], ['T', 'Treasure Hole'], ['L', 'Stop searching']], { menu: true, cancel: 'L' });
    if (com === 'L') return;
    await (com === 'H' ? well : hole)(io, p);
  }
}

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
