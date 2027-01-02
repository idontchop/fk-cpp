// Hayward tavern, ported from the C++ door game. Dialogue is verbatim.
// No graphics here: everything goes through `io`, so the rules can be tested alone.
//   io.say(text, who)   who: bartender | harvey | bill | third | good | bad | undefined (narration)
//   io.pause()          od's sleep(1)
//   io.choose(options, { menu, enter, cancel })  -> key
//                       options: [[key, label, price or note]], no label = works but isn't shown
//   io.ask(max, hints, verb)  -> string
//   io.scene(name)      room | bar | table | meal | drink
//   io.changed()        player state changed

// hayward(): taverno(30), taverng(4, 8), taverng(4, 600)
export const MEAL = 30, SWEAT = 4, BLOOD = SWEAT + 8;
export const HUNGER = { A: 'Stuffed', B: 'Fine', C: 'Little hungry', D: 'Starving' }; // stats(), med2.cpp
const GREETING = ['Bartender', "How's it going there, pal.  Look a little sluggish.  Tough day?"];

// newplayer(), medival.cpp, with the "Powerful" answer to its last question. Settings are install.cpp's defaults.
export const newPlayer = day => ({ v: 2, day, name: 'Traveler', dia: '', hitpts: 30, totalhit: 30, strength: 3, dex: 3, aim: 6, exp: 1, skill: 1, trainpts: 0, coins: 40, bank: 5, honor: 1, kills: 0, hunger: 'A', conv: false, log: [GREETING],
  weapon: 'Dagger', weaponshort: 1, weaponlong: 0, ammo: 0, armor: 0, shield: 0, skins: 0, spells: [], spec: 2, spectotal: 2, turns: 50, forest: 10, fish: 10, mountains: 10, farm: 3, well: false, quick: false, newp: true, fairies: true, risen: false });

// Saves from before the forest used made-up stats: keep what was said, start the character properly.
export function load(save, day) {
  if (save?.v === 2) return maintain(save, day);
  const p = newPlayer(day);
  if (save?.v === 1) { p.dia = save.dia; p.log = save.log; }
  return p;
}

// maintain.cpp, the nightly run. The dead wake in the fields without their coins (medival.cpp).
export function night(p) {
  p.risen = p.hitpts < 1; p.hitpts = p.risen ? p.totalhit - 5 : p.totalhit; if (p.risen) p.coins = 0;
  Object.assign(p, { conv: false, well: false, spec: p.spectotal, turns: 50, forest: 10, fish: 10, mountains: 10, farm: 3 });
  p.hunger = { A: 'B', B: 'C' }[p.hunger] ?? 'D';
}
export function maintain(p, day) {
  const nights = day - p.day; if (nights < 1) return p;
  let risen = false; for (let i = 0; i < Math.min(nights, 3); i++) { night(p); risen ||= p.risen; }
  p.risen = risen; if (risen) p.hitpts = p.totalhit - 5; p.day = day; return p;
}

// skill(), med2.cpp: [experience needed, training points gained] from level 1 up
export const LEVELS = [[30, 1], [250, 2], [400, 1], [750, 2], [930, 1], [1300, 1], [1800, 2], [2600, 1], [3900, 2], [5400, 1], [6800, 1], [8300, 1], [10000, 3], [11800, 2], [13600, 2], [15800, 1], [17000, 1], [20000, 1], [25000, 1], [30000, 1], [36000, 1], [42000, 5], [48000, 5], [60000, 30]];
export function gainExp(io, p, gain) {
  p.exp = Math.min(60000, p.exp + gain);
  io.say(`You gain ${gain} experience points.`, 'good');
  while (p.skill < 25 && p.exp >= LEVELS[p.skill - 1][0]) {
    p.trainpts += LEVELS[p.skill - 1][1]; p.skill++;
    io.say(p.skill === 25 ? 'You have reached skill level 25!' : 'You have increased a skill level!', 'good');
  }
  io.changed();
}

// Shows a menu again after every action, until something without an action is picked, and returns that. `first` runs before each.
export async function stay(io, options, actions, first) {
  for (;;) { first?.(); const com = await io.choose(options, { menu: true, cancel: 'L' }); if (!actions[com]) return com; await actions[com](); }
}

export const YN = [['Y', 'Yes'], ['N', 'No']]; const yn = { enter: 'Y', cancel: 'N' };

// taverno()
export async function meal(io, p, cost = MEAL) {
  if (p.coins < cost) return io.say("Sorry, you don't have enough coins.", 'bad');
  if (p.hunger === 'A') return io.say('You are not hungry at all!', 'bad');
  io.say(`You have ${p.coins} coins.  The meal costs ${cost} coins, do you still want one?`);
  if (await io.choose(YN, yn) !== 'Y') return;
  io.scene('meal');
  io.say(`You call to the bartender for a plate of food and another plate and another plate.  After you pretty much have covered the entire table, you finally feel satisfied.  In fact, you can hardly move.  You thank the bartender and pay the ${cost} gold coins.`);
  p.coins -= cost; p.hunger = 'A'; io.changed();
}

// taverng(): `straight` is the Dragon's Blood menu entry, which skips the list and the confirmation
const DRINKS = { T: { name: "Troll's Sweat", cost: SWEAT, filling: 8 + 20 }, D: { name: "Dragon's Blood", cost: BLOOD, filling: 600 } };
async function order(io) {
  io.say('"Need something refreshing, ehh?  What\'ll it be?"', 'bartender');
  return DRINKS[await io.choose([...Object.entries(DRINKS).map(([k, { name, cost }]) => [k, name, cost]), [' ', 'Nothing']], { cancel: ' ' })];
}
export async function drink(io, p, straight) {
  const pick = straight ? DRINKS.D : await order(io); if (!pick) return;
  if (p.coins < pick.cost) return io.say("Sorry, you can't afford it.", 'bad');
  if (!straight) {
    io.say(`You have ${p.coins} gold coins.  A drink cost ${pick.cost} gold coins.  Do you still want a drink?`);
    if (await io.choose(YN, yn) !== 'Y') return;
  }
  io.scene('drink');
  io.say('The drink soothes your throat as it goes down.  Although it makes you a little dizzy, you feel as though you have more energy.');
  p.coins -= pick.cost; p.hitpts = Math.min(p.totalhit, p.hitpts + pick.filling); io.changed();
}

// tavlog(), med3rd.cpp: 2 experience for the first remark each day
export async function conversation(io, p) {
  for (const [name, line] of p.log) io.say(line, 'log', name);
  io.say('Add to the conversation?');
  if (await io.choose(YN, yn) === 'N') return;
  io.say('Voice your 1-line opinion:');
  const line = (await io.ask(79)).replace(/[^ -~]/g, '');
  if (!line) return;
  p.log.push([p.name, line]); io.say(line, 'log', p.name);
  if (!p.conv) { p.conv = true; gainExp(io, p, 2); }
  io.changed();
}

// talkhaywardpatrons(), medcon.cpp
const H = 'harvey', B = 'bill', T = 'third';
const TOPICS = {
  names: [[H, '"HA HA," laughs a man, "I\'m Harvey."'], [T, '"None of your business!" says another.'], [B, '"Sorry for the rude words of my friends, I\'m Bill."']],
  taunt: [[B, '"There are seven strange monks that live on the other side of the forest.  They are very knowledgeable in the mystical arts.  I am sure they can help."'], [H, '"Yeah, if you do not die in the process."'], [T, '"Those seven have riddles and games to confuse the smartest of men."'], [B, '"Very true, but their rewards are wonderful.  When you are hunting, look for the letter M."']],
  pomdirgunua: [[H, '"They\'re goners."'], [B, '"It does look like the king is turning his attentions there.  For what reason who knows?"']],
  farms: [[H, 'Laughing, Harvey says, "I grow alot!"'], [T, '"Yeah, I got a farm!"'], [B, '"We three together manage the largest farm on the island of Hayward. I believe it is the biggest farm in the land-"'], [T, '"There is absolutely no way, Bill, in Trimmail there are farms as huge as this island."'], [B, 'Bill looks at you and says, "He is not too proud of our farm."'], [T, '"I just tell it as it is."']],
  tavern: [[H, '"It is a wonderful place to get drunk!"']],
  hayward: [[H, '"A town I would love to drink to!"'], [T, '"Don\'t say a thing about this ugly town!"'], [B, '"It is a small town but the soil is wonderful.  I only hope soldiers don\'t come and take our land away.  Oh sorry, I guess I may have hit a touchy subject."'], [H, '"Oh, who cares!  I\'m getting drunk to get ready for it."'], [B, '"I heard Pomdirgunua is also having troule with losing lands to the king\'s soldiers.  Maybe they will turn all their attention there."'], [T, '"Yeah right!"']],
  soldiers: [[T, '"Shut up!  I hate them."'], [B, '"When the soldiers came into the tavern the other night, he got in a fight with one of them.  He lost."'], [T, '"He had a sword and better friends!"'], [B, '"I don\'t think anyone could beat one of them in a fight.  Not only do they have excellant weapons, but they are never alone."']],
  help: [[T, '"Talk to the armsmaster for that."']],
  king: [[H, '"There is one person I won\'t drink to."'], [B, '"All he can do is sit on his throne.  I bet he is truly a coward."'], [T, '"I bet you can\'t say that to his face."']],
  bye: [[T, '"Good idea.  LEAVE!"'], [B, '"Have a good day."']],
};
const ALIAS = { name: 'names', 'taunt spell': 'taunt', '': 'bye', x: 'bye', exit: 'bye', goodbye: 'bye' };
export async function patrons(io) {
  io.scene('table');
  io.say('You walk to a table where three patrons are carrying on a conversation.  You ask them if you can join them, and they welcome your company.');
  io.say('At the table sit three hard working farmers.  They act like they are on the edge of being drunk.');
  io.say('Type a word for something you would like to ask.  There are many other things to ask about.');
  for (;;) {
    const word = (await io.ask(20, ['Names', 'Farms', 'Tavern', 'Hayward', 'Bye'])).toLowerCase();
    const topic = Object.hasOwn(ALIAS, word) ? ALIAS[word] : word;
    if (word) io.say(word, 'you');
    if (!Object.hasOwn(TOPICS, topic)) { io.say('"What\'s that you say?  Just say bye if your\'re ready to go."', H); continue; }
    for (const [i, [who, line]] of TOPICS[topic].entries()) { if (i) await io.pause(); io.say(line, who); }
    if (topic === 'bye') { await io.pause(); return; }
  }
}

async function bartender(io, p) {
  if (!p.dia) { // newplayer() asks this; there is no character creation here yet, so ask the first time it matters
    io.say('Would you like to be male or female?');
    p.dia = await io.choose([['M', 'Male'], ['F', 'Female']]) === 'M' ? 'milord' : 'milady';
    io.say(`Ok, ${p.dia}.`); io.changed();
  }
  io.say(`"I heard what happened to your farm.  Sorry, ${p.dia}.  The King is indeed a a foul ruler.  Too bad there is no army large enough to beat him.  Perhaps, we don't need an army.  Maybe one person, a hero, could dethrone him.  Wouldn't that be nice?  Well, would you like a drink or something to ease the grief?  I have some fine wine for ten coins.  Also, for only thirty coins, you may have a dinner plate, and eat till you can't eat any more.  Just let me know."`, 'bartender');
}

// hayward() case 'T'. Resolves to 'L' (town) or 'B' (forest).
export async function tavern(io, p) {
  io.scene('room');
  io.say("You enter the Hayward Farmer's Tavern.  The tavern is basically one large room.  A long wooden bar spans the far wall and many round tables fill the hardwood floor.  The tavern doesn't seem like it does a booming business, but it definitely isn't on the verge of backruptcy.");
  const atBar = visit => () => { io.scene('bar'); return visit(); };
  return stay(io, [['J', 'Join conversation at bar'], ['T', 'Talk to the Bartender'], ['O', 'Order a meal', MEAL], ['G', 'Get a drink'], ['H', "Down some Dragon's Blood", BLOOD], ['S', 'Sit down at a table'], ['B', 'Back door to forest'], ['L', 'Leave']], {
    J: atBar(() => conversation(io, p)), T: atBar(() => bartender(io, p)), O: atBar(() => meal(io, p)), G: atBar(() => drink(io, p, false)), H: atBar(() => drink(io, p, true)),
    S: async () => { await patrons(io); io.scene('room'); },
  });
}
