-- From struct player_info and struct info2. Most limits are the ones the original checked after running an add-on, in med3rd.cpp.
-- Its own rules go past that check in three columns, so these are wider: a night at the baths doubles hit points (silvia() and oliver(), medcon.cpp),
-- Soranthous adds 20 magic without a limit (mageroom(), med3rd.cpp), and a companion_attack of -1 means a companion was sent away or turned down (medfield.cpp, fishevent()).
CREATE TABLE IF NOT EXISTS player (
  id BINARY(16) PRIMARY KEY,
  shard_id INT UNSIGNED NOT NULL,
  account_id BINARY(16) NOT NULL,
  name VARCHAR(19) NOT NULL,
  sex CHAR(1) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  town CHAR(1) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  location CHAR(1) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,

  strength TINYINT UNSIGNED NOT NULL,
  dexterity TINYINT UNSIGNED NOT NULL,
  aim TINYINT UNSIGNED NOT NULL,
  skill TINYINT UNSIGNED NOT NULL,
  experience SMALLINT UNSIGNED NOT NULL,
  training_points TINYINT UNSIGNED NOT NULL,
  honor SMALLINT NOT NULL,
  kills SMALLINT UNSIGNED NOT NULL,

  hit_points SMALLINT UNSIGNED NOT NULL,
  max_hit_points TINYINT UNSIGNED NOT NULL,
  hunger CHAR(1) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,

  coins SMALLINT UNSIGNED NOT NULL,
  hole_coins SMALLINT UNSIGNED NOT NULL,

  short_weapon VARCHAR(20),
  long_weapon VARCHAR(20),
  ammo TINYINT UNSIGNED NOT NULL,
  armour VARCHAR(20),
  shield VARCHAR(20),

  fish TINYINT UNSIGNED NOT NULL,
  skins TINYINT UNSIGNED NOT NULL,
  meat TINYINT UNSIGNED NOT NULL,
  bread TINYINT UNSIGNED NOT NULL,
  dragon_scales TINYINT UNSIGNED NOT NULL,
  horse BOOLEAN NOT NULL,
  fur_suit BOOLEAN NOT NULL,
  undead_scarab BOOLEAN NOT NULL,

  magic TINYINT UNSIGNED NOT NULL,
  max_magic TINYINT UNSIGNED NOT NULL,

  companion VARCHAR(20),
  companion_attack TINYINT NOT NULL,

  turns_left SMALLINT UNSIGNED NOT NULL,
  hunts_left SMALLINT UNSIGNED NOT NULL,
  fishing_left SMALLINT UNSIGNED NOT NULL,
  mountains_left SMALLINT UNSIGNED NOT NULL,
  farm_raids_left SMALLINT UNSIGNED NOT NULL,
  player_fights_left SMALLINT UNSIGNED NOT NULL,
  jokes_left SMALLINT UNSIGNED NOT NULL,
  well_visited BOOLEAN NOT NULL,
  talked_today BOOLEAN NOT NULL,

  first_hunt_done BOOLEAN NOT NULL,
  fairies_used BOOLEAN NOT NULL,
  quick_fights BOOLEAN NOT NULL,

  moment INT UNSIGNED NOT NULL,
  last_answer JSON,

  game_day DATE NOT NULL,
  created_at DATETIME(3) NOT NULL,
  last_played_at DATETIME(3) NOT NULL,
  last_ai_play_at DATETIME(3),

  UNIQUE (shard_id, account_id),
  UNIQUE (shard_id, name),
  FOREIGN KEY (shard_id) REFERENCES shard (id),
  FOREIGN KEY (account_id) REFERENCES account (id),
  CONSTRAINT player_name CHECK (name <> '' AND name = TRIM(name)),
  CONSTRAINT player_sex CHECK (sex IN ('M', 'F')),
  CONSTRAINT player_town CHECK (town IN ('H', 'D', 'M', 'E', 'W', 'P', 'S', 'T', 'B', '*')),
  CONSTRAINT player_strength CHECK (strength <= 22),
  CONSTRAINT player_dexterity CHECK (dexterity <= 22),
  CONSTRAINT player_aim CHECK (aim <= 20),
  CONSTRAINT player_skill CHECK (skill BETWEEN 1 AND 25),
  CONSTRAINT player_experience CHECK (experience <= 60000),
  CONSTRAINT player_training_points CHECK (training_points <= 100),
  CONSTRAINT player_honor CHECK (honor BETWEEN -30000 AND 30000),
  CONSTRAINT player_kills CHECK (kills <= 60000),
  CONSTRAINT player_hit_points CHECK (hit_points <= 400),
  CONSTRAINT player_max_hit_points CHECK (max_hit_points <= 220),
  CONSTRAINT player_hunger CHECK (hunger IN ('A', 'B', 'C', 'D')),
  CONSTRAINT player_coins CHECK (coins <= 60000),
  CONSTRAINT player_hole_coins CHECK (hole_coins <= 60000),
  CONSTRAINT player_ammo CHECK (ammo <= 30),
  CONSTRAINT player_fish CHECK (fish <= 10),
  CONSTRAINT player_skins CHECK (skins <= 10),
  CONSTRAINT player_meat CHECK (meat <= 10),
  CONSTRAINT player_bread CHECK (bread <= 10),
  CONSTRAINT player_dragon_scales CHECK (dragon_scales <= 10),
  CONSTRAINT player_yes_or_no CHECK (GREATEST(horse, fur_suit, undead_scarab, well_visited, talked_today, first_hunt_done, fairies_used, quick_fights) <= 1
    AND LEAST(horse, fur_suit, undead_scarab, well_visited, talked_today, first_hunt_done, fairies_used, quick_fights) >= 0),
  CONSTRAINT player_magic CHECK (magic <= 60 AND max_magic <= 40),
  CONSTRAINT player_companion_attack CHECK (companion_attack BETWEEN -1 AND 50),
  CONSTRAINT player_left CHECK (GREATEST(turns_left, hunts_left, fishing_left, mountains_left, farm_raids_left, player_fights_left, jokes_left) <= 1000)
);

CREATE TABLE IF NOT EXISTS player_spell (
  player_id BINARY(16) NOT NULL,
  slot TINYINT UNSIGNED NOT NULL,
  spell VARCHAR(20) NOT NULL,
  PRIMARY KEY (player_id, slot),
  UNIQUE (player_id, spell),
  FOREIGN KEY (player_id) REFERENCES player (id) ON DELETE CASCADE,
  CONSTRAINT player_spell_slot CHECK (slot BETWEEN 1 AND 10)
);

CREATE TABLE IF NOT EXISTS quest_step (
  player_id BINARY(16) NOT NULL,
  quest VARCHAR(20) NOT NULL,
  step TINYINT UNSIGNED NOT NULL,
  reached_at DATETIME(3) NOT NULL,
  PRIMARY KEY (player_id, quest),
  FOREIGN KEY (player_id) REFERENCES player (id) ON DELETE CASCADE
);
