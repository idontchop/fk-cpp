# Database schema

The whole schema for the browser version, designed from what the original game stored. The [migrations](./server/migrations/) create every table here, including those that only later phases of the [plan](../implementation_plan.md) fill. Nothing uses them yet. How it is hosted and who may change it is in the [design](./README.md#database).

```mermaid
erDiagram
  account ||--|{ identity : "signs in with"
  account ||--o{ session : "stays signed in with"
  account ||--o{ play_key : "lets an AI in with"
  account ||--o{ title : holds
  account ||--o{ player : "has one per shard"
  shard ||--o{ player : contains
  story_path |o--o{ shard : "is followed by"
  story_path |o--o{ story_part : "has its own"
  shard ||--o{ shard_story : "is told through"
  story_part ||--o{ shard_story : "is drawn into"
  player ||--o{ player_spell : knows
  player ||--o{ quest_step : "has reached"
  player ||--o{ visit : plays
  visit ||--o{ choice : "is made of"
  player ||--o{ log_entry : "reads back"
  shard ||--o{ news : prints
  shard ||--o{ remark : overhears
  player ||--o{ letter : receives
  remark |o--o{ report : "is reported in"
  letter |o--o{ report : "is reported in"
```

## Rules

- **Every value of a character has its own column,** with a type and limits, so a mistake fails instead of being saved. JSON is used only for a shard's numbers, story content and the last answer sent.
- **IDs** are UUIDs in `BINARY(16)`, except shards and rows that never leave the server, which are numbered. Hashes are `BINARY(32)`. Times are `DATETIME(3)` in UTC. A game day is a `DATE`: the one it began on, at [4 a.m.](./README.md#the-nightly-reset)
- **Game data isn't in the database.** Monsters, weapons, spells, practical jokes and ordinary dialogue are files in the repository. Tables hold only their short names. The exception is the [storyline](#storyline), which can grow without a release.
- **Limits come from the original,** such as 60,000 coins or 10 spells, and are `CHECK` constraints. Where the original's own rules go further on purpose, so does the limit: hit points can be doubled to 400.
- **Tables are InnoDB,** which has transactions and foreign keys. Text is `utf8mb4` and compared ignoring case and accents, so `Jose` and `José` are the same name. `identity.subject` is compared exactly, so two people's IDs never match.
- **"Only one" rules that depend on a state,** such as one open visit per player, use a generated column that is empty when the rule doesn't apply, with a unique index. MySQL has no partial indexes.
- **Removing a character** removes what belongs to it, such as its visits and remarks. News and sent letters stay without its name, because a letter may still hold coins.
- **Text from players** is stored as typed, with a length limit, and is never treated as HTML.

## Accounts

| Table | Columns |
|---|---|
| `account` | `id`, `created_at`, `last_seen_at` |
| `identity` | `provider` (`google`, or `test` on dev), `subject` (the provider's ID for this person; unique together), `account_id`, `created_at` |
| `session` | `token_hash` (key), `account_id`, `created_at`, `expires_at` |
| `play_key` | `id`, `account_id`, `name`, `key_hash` (unique), `created_at`, `last_used_at`, `revoked_at` |
| `title` | `account_id`, `shard_id`, `title`, `player_name`, `awarded_at` |

- **No email address, real name or password is stored.** Other players see only character names.
- **A play key plays the account's characters** and can do nothing else.
- **A title outlives its character,** which may be removed after being unused.

## Shards

In the original, the first player to finish the king's quest won and the game started over for everyone. Here each run is a [shard](./README.md#shards), and winning opens the next one.

| Column | Holds |
|---|---|
| `id`, `name`, `opened_at` | Which shard it is |
| `kind` | `preview`, which has no king to defeat, or `race` |
| `path_id` | The [quest path](#storyline) it follows. Secret |
| `king_fell_at`, `winner_id` | Empty while the king lives. Only one `race` shard at a time has a living king |
| `scythe_player_id`, `gem_player_id` | Who found the Death Scythe and the gem. Each exists once per shard |
| `gem_found_on` | The game day the gem was found, so it can [return](./STORYLINE.md#the-gem-returns). Empty while nobody has it |
| `turns`, `hunts`, `fishing`, `mountains`, `farm_raids`, `player_fights`, `jokes` | Daily limits, which the sysop could change. They start at the values in `install.cpp`, where jokes are off |
| `inactive_days` | How long before an unused character is removed: 20, as in the original |
| `numbers` | A copy of the game's prices, points and monster strengths, taken when the shard opened. A deploy may add numbers it lacks, but never changes one it has |

The king's fall, the title and the next shard are saved together, so two winners at the same moment can't both count.

## Storyline

| Table | Columns |
|---|---|
| `story_path` | `id`, `name` (unique), `content` (JSON: the steps in order, and the slots each one has), `enabled`, `created_at` |
| `story_part` | `id`, `path_id` (empty when it fits every path), `slot`, `name` (unique within the path and slot), `content` (JSON), `source` (`repository` or `added`), `enabled`, `created_at` |
| `shard_story` | `shard_id`, `slot`, `story_part_id`, `placed_at`. One part per slot in each shard |

- **A path** is one complete route to the king, as described in [Quest paths](./STORYLINE.md). A shard's path is in `shard.path_id`, which is empty in a preview.
- **A slot** is something that varies within a path: where an item lies, who gives a clue, or a riddle.
- **The draw** happens on the server when a shard opens, and is never sent to a browser or an AI.
- **Parts from the repository** are loaded by the deploy. A path or part that a shard uses is never changed or deleted. A new version is a new row.
- **Surprises are rows with `source` set to `added`.** They exist only in the database, so nobody can read them in the public repository.

## Player

One row per account in each shard, from `player_info` and `info2`. The name is chosen for each character and is unique within the shard, ignoring case.

| Group | Columns |
|---|---|
| Who | `id`, `shard_id`, `account_id`, `name`, `sex`, `town`, `location` |
| Ability | `strength`, `dexterity`, `aim`, `skill`, `experience`, `training_points`, `honor`, `kills` |
| Health | `hit_points`, `max_hit_points`, `hunger` |
| Money | `coins`, `hole_coins` (kept in the Treasure Hole or bank) |
| Gear | `short_weapon`, `long_weapon`, `armour`, `shield` (short names, empty when there is none), `ammo` |
| Goods | `fish`, `skins`, `meat`, `bread`, `dragon_scales`, `horse`, `fur_suit`, `undead_scarab` |
| Magic | `magic`, `max_magic` |
| Companion | `companion`, `companion_attack` (-1 after one was sent away or turned down, so Sheena doesn't ask again) |
| Left today | `turns_left`, `hunts_left`, `fishing_left`, `mountains_left`, `farm_raids_left`, `player_fights_left`, `jokes_left`, `well_visited`, `talked_today` |
| First steps | `first_hunt_done`, `fairies_used` |
| Preferences | `quick_fights` |
| Requests | `moment` (goes up with every choice), `last_answer` (JSON, returned again if the same choice is retried) |
| Time | `game_day` (last nightly update applied), `created_at`, `last_played_at`, `last_ai_play_at` (for the AI mark) |

### Spells

`player_spell` (`player_id`, `slot`, `spell`) holds the spells a player knows, in slots 1 to 10 in the order learned.

### Quest steps

`quest_step` (`player_id`, `quest`, `step`, `reached_at`) holds how far a player is in each quest, with one row per quest. No row means the quest hasn't started.

| `quest` in the original path | Steps | In the original |
|---|---|---|
| `king` | 1 to 8, the [stages](./STORYLINE.md#path-1-the-original) | `progress` |
| `arena` | 0 to 4, the warriors beaten in Tiw | `protiw` |
| `scythe` | 0 to 3 | `prodeath` |
| `axe` | 0 to 5 | `proscor` |

Another path can have other quests and other steps without a schema change. The server accepts only the quests and steps that the shard's path lists.

## Playing

| Table | Columns |
|---|---|
| `visit` | `id`, `player_id`, `seed`, `game_day`, `rules_version`, `started_at`, `ended_at` |
| `choice` | `visit_id`, `number`, `choice` (a letter or the typed text), `made_by`, `play_key_id` (only when an AI chose), `made_at` |

- **A player has at most one open visit.** It opens with a choice and ends when the event it started, such as a fight, is over. That is when `player` is updated. After a restart, the open visit's choices are replayed over the `player` row.
- **A visit still open at the nightly reset is ended there.** A fight is settled by choosing Attack until it is over, and those choices are saved like the player's own. `choice.made_by` tells them apart: `player`, `ai` or `reset`.
- **Old visits are kept for 30 days,** to look into reports of cheating.

## Words

| Table | Columns | In the original |
|---|---|---|
| `log_entry` | `id`, `player_id`, `game_day`, `kind`, `text`, `by_ai`, `created_at`, `read_at` | The personal log: attacks, events and the player's own notes. Also the "While you were away" journal |
| `news` | `id`, `shard_id`, `game_day`, `kind`, `text`, `player_id`, `created_at` | `day0.log` to `day4.log`, the last five days of public events and messages |
| `remark` | `id`, `shard_id`, `place`, `player_id` (empty for the bartender), `text` (79 characters), `created_at`, `hidden_at` | The `.con` file of each town's tavern, and `conver.asc` |
| `letter` | `id`, `shard_id`, `from_player_id`, `to_player_id`, `text` (3 lines of 72), `coins`, `joke`, `joke_result`, `sent_at`, `read_at` | The `.mal` files: messages, sent coins and practical jokes |
| `report` | `id`, `reporter_id`, `remark_id`, `letter_id`, `reason`, `created_at`, `resolved_at` | New: reports of something a player wrote |

Coins sent in a letter leave the sender when it is sent, and reach the other player when it is read.

## Bookkeeping

`reset` (`game_day` as the key, `started_at`, `finished_at`) records each [nightly reset](./README.md#the-nightly-reset), so a missed one is caught up and none runs twice.

`migration` (`number`, `name`, `applied_at`) lists the migrations that have run.

MySQL saves each table change at once and can't undo it, so a migration that fails partway leaves its first changes behind. Running it again has to finish the job, so a file holds either `CREATE TABLE IF NOT EXISTS` statements or one single change. A test checks this. A named lock (`GET_LOCK`) keeps two from running together. Its name includes the database's, because every database on the server shares the same lock names.

## Changing it

- **A step uses the tables that are already here.** If one doesn't fit when its place is ported, a new migration changes it, and this page changes with it.
- **Before prod opens,** a table no code uses yet can be changed freely. After that, every change must work with the previous release.

## Left out

| Original | Why |
|---|---|
| `ANSI`, `trueansi`, `online`, `lognumber`, `num_log`, the BBS name, node and registration records | They describe the BBS, modem or files, not the game |
| `stype`, `ltype`, `artype`, `shtype`, `compa` | Names and text that follow from the gear or companion |
| `theif` | The [thief option](./README.md#ideas-for-later) isn't being ported |
| `inactivity`, `newmessage`, `num_users`, `num_spe` | Follow from `last_played_at`, unread rows and counts |
| `weather` | Never changes in the original, so it has no effect |
| `chat.log`, `rude.no` | Live chat needs [live characters](./README.md#other-players), which aren't scheduled |
| `3rdparty.dat` | The add-ons aren't scheduled |
