# Quest paths

The complete routes to the king that a [shard](./README.md#storyline) can follow. This page is the design. The paths themselves will be loaded into the [database](./DATABASE.md#storyline).

> **Spoilers.** This page gives away the whole quest.

Only the original is written down so far. The others are planned in Phase 5 of the [plan](../implementation_plan.md#phase-5-the-kings-quest).

## Path 1: the original

Royal soldiers burn your farmhouse on Hayward and leave you with a dagger, forty coins and a fishing pole. To take revenge on the king, you make a name for yourself, learn how his soldiers fight, find a way into the castle, and bring the one thing that can kill him.

Traced from the C++. The stage is `edata.progress`, which starts at 1. The port keeps it, and the counters below, as [quest steps](./DATABASE.md#quest-steps).

| Stage | Where | What to do | Who points the way | Code |
|---|---|---|---|---|
| 1 | Tiw, tavern, academy and arena | Beat Juliet, Vardius, Nadiera and Julius, in that order. Julius's Diamond Sword is yours if your weapon is worse | Hilder: "make yourself well-known in Tiw". Sergeant Hendrix in Pomdirgunua says where the soldiers train | `tiw`, `juliet`, `vardius`, `nadiera`, `julius` |
| 2 | Tiw, soldier academy | Ask Hilder about *soldiers*. He teaches you their tactics | Hilder himself | `hilder` |
| 3 | Pomdirgunua, tavern | Attack the soldiers and beat two in a row. Before stage 3 they throw you out without a fight | The innkeeper warns you away from it | `pom` |
| 4 | The same tavern, now empty | Beat the Royal Soldier who stayed, then ask him about the *king* | He is the only one left there | `talkr` |
| 5 | West Trimmail, officer building | Beat the administrator's two soldiers. He admits where he hid the key | The Royal Soldier | `westtrim` |
| 6 | Burkshire, Dragon's Lair, large room | Beat the Three-headed Dragon and dig up the keys | The administrator | `burk` |
| 7 | Pomdirgunua, hidden: press `/` | Pick up the gem of destruction. **There is one per shard,** and it [can return](#the-gem-returns) | Sam and Floyd in Burkshire's tavern: ask about *dragons*, then *gem* | `pom` |
| 8 | Mid Trimmail, castle | Win eight fights in a row, then turn the gem on the king | The Royal Soldier: "press C" | `castle` |

**The castle's eight fights** are two Guard Dogs, a Soldier and five Royal Soldiers, with no rest between them. Losing or running means starting again from the first. The king himself never fights. Someone who arrives without the gem wins all eight fights, finds that the king's armour can't be touched, and runs.

### The gem returns

In the original, the gem stayed with the first player to find it. If they stopped playing, nobody could ever win. Here there is still only one, but it goes back to its hiding place when its finder:

- **dies,** in the castle or anywhere else
- **is removed** for not playing
- **still has it at the third nightly reset** after finding it

The finder then drops back to stage 7 and can look for it again, like everyone else at that stage. The news tells the shard when the gem is found, by whom, and when it returns. At a reset, open fights are settled first, so a player who dies in one loses the gem that way.

### The opponents

From `stryline.dat` and `dragon.dat`. Use the `stryline.dat` in the main folder: the copy in `ans/` is older and lacks the last two opponents. A player can reach 200 hit points.

| Opponent | Strength | Dexterity | Hit points | Special attacks |
|---|---|---|---|---|
| Juliet | 6 | 5 | 65 | |
| Vardius | 8 | 7 | 70 | |
| Nadiera | 10 | 9 | 95 | |
| Julius | 11 | 12 | 105 | |
| Soldier | 10 | 9 | 65 | |
| Royal Soldier | 15 | 11 | 90 | |
| Three-headed Dragon | 19 | 20 | 205 | 110 and 40 |
| Guard Dog | 6 | 11 | 44 | |

### Getting around

- **Boats** go between Hayward, The Den, Trimmail, Pomdirgunua and Sussenex. They cost 100 coins from Hayward and 20 from anywhere else.
- **Tiw and Burkshire need a horse,** which costs 350 coins and can't leave an island.
- **The mountains need a fur suit.** Without one, each step there costs 45 hit points.
- **Every trip takes 5 turns.** The shortest route through all eight stages is seven trips, or 35 of the day's 50 turns. The fights of the quest use no turns, so a strong enough character could finish it in one day.

### Side quests

None is needed to win, but each makes the last stages much easier.

| Reward | How | Good for |
|---|---|---|
| **Scorion's Axe** (weapon 12) | Sussenex, press `!`: Scorion wants 700 coins and fairy dust. Pomdirgunua, press `~`: the fairies want the Fire Hydra dead first. Counter: `proscor`, 0 to 5 | Any fight |
| **Death Scythe** (weapon 15, **one per game**) | At skill level 10, ask Blacktooth in The Den. He sends you to the innkeeper of East Trimmail, who names the Wolf's Hideout. Mole there names Burkshire's Deep Forest: press `=`. Counter: `prodeath`, 0 to 3 | Any fight |
| **Dragon-skin shield** (blocks up to 120) | Take scales from a dragon to a fur shop | The Three-headed Dragon: it is the only shield that stops his 110 |
| **Tiashi Ci** (companion, attack 12) | Tiw's bartender, then Hilder, then press `T` in the mountains. He joins at skill level 15 with honor of 0 or more, once you know his camp's two attacks: *Fast Action Attack* for food and *Scissor Kick* for 500 coins | Any fight |
| **Serpent Armour** (armour 7, the best) | With Tiashi, find the temple in Sussenex's mountains and beat the Big Silver Gorilla | Any fight |
| **Spells** | *Taunt* from the monks' riddle in Hayward, *Deform* from the leaf in The Den, *Smite Foe* from Soranthous's cave above East Trimmail, above skill level 13 | Any fight |

### A final battle that was never connected

`stryline.dat` holds an opponent the code never uses: **Guardian, "the protector of the right to be called winner"**, with 110 hit points and two special attacks of 50. Its description suggests it was meant to stand between the player and the king. Tiashi's master warns of an enemy with "a special attack that will cripple you", which could mean Guardian or the Three-headed Dragon. Whether to add the fight is a choice for Phase 5.

### What the port has to settle

- **The news of the gem has no name in it,** because the code forgets to pass one. The port names the finder.
- **Vardius** is spelled "Vadius" in the tavern menu and by Nadiera. The port keeps it, like other typos.

### What could vary

Suggestions for the draw, to be decided in Phase 5. The order of the stages stays the same.

| Slot | In the original | Must stay true |
|---|---|---|
| Where the administrator hid the key | The Three-headed Dragon's room | Guarded by an opponent as strong, and reachable with a horse |
| Where the gem lies | Pomdirgunua, `/` | Told by someone the player can reach at stage 7 |
| Who knows about the gem | Sam and Floyd | Not in a place that needs the gem |
| How to find the hidden passage | "Press C" | Told by the Royal Soldier or after him |
| Where the Death Scythe lies, and who sends you there | Blacktooth, Minion, Mole, the Deep Forest | The chain of tellers stays in order |
| Where Scorion's shop and the fairies are | Sussenex and Pomdirgunua | Both reachable by boat |
| The monks' riddle | "Destiny" | One answer, with a hint from the green cloaked man |
