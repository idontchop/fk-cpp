CREATE TABLE IF NOT EXISTS story_path (
  id BINARY(16) PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE,
  content JSON NOT NULL,
  enabled BOOLEAN NOT NULL,
  created_at DATETIME(3) NOT NULL
);

-- any_path stands in for an empty path_id, because a unique index treats two empty values as different.
CREATE TABLE IF NOT EXISTS story_part (
  id BINARY(16) PRIMARY KEY,
  path_id BINARY(16),
  slot VARCHAR(40) NOT NULL,
  name VARCHAR(60) NOT NULL,
  content JSON NOT NULL,
  source VARCHAR(10) NOT NULL,
  enabled BOOLEAN NOT NULL,
  created_at DATETIME(3) NOT NULL,
  any_path BINARY(16) AS (IFNULL(path_id, X'00000000000000000000000000000000')),
  UNIQUE (any_path, slot, name),
  FOREIGN KEY (path_id) REFERENCES story_path (id),
  CONSTRAINT story_part_source CHECK (source IN ('repository', 'added'))
);

-- shard and player point at each other, so this one is made before the table it refers to.
SET foreign_key_checks = 0;

-- The daily limits start at the values in install.cpp.
CREATE TABLE IF NOT EXISTS shard (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE,
  opened_at DATETIME(3) NOT NULL,
  kind VARCHAR(10) NOT NULL,
  path_id BINARY(16),
  king_fell_at DATETIME(3),
  winner_id BINARY(16),
  scythe_player_id BINARY(16),
  gem_player_id BINARY(16),
  gem_found_on DATE,
  turns SMALLINT UNSIGNED NOT NULL DEFAULT 50,
  hunts SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  fishing SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  mountains SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  farm_raids SMALLINT UNSIGNED NOT NULL DEFAULT 3,
  player_fights SMALLINT UNSIGNED NOT NULL DEFAULT 2,
  jokes SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  inactive_days SMALLINT UNSIGNED NOT NULL DEFAULT 20,
  numbers JSON NOT NULL,
  open_race BOOLEAN AS (IF(kind = 'race' AND king_fell_at IS NULL, TRUE, NULL)),
  UNIQUE (open_race),
  FOREIGN KEY (path_id) REFERENCES story_path (id),
  FOREIGN KEY (winner_id) REFERENCES player (id) ON DELETE SET NULL,
  FOREIGN KEY (scythe_player_id) REFERENCES player (id) ON DELETE SET NULL,
  FOREIGN KEY (gem_player_id) REFERENCES player (id) ON DELETE SET NULL,
  CONSTRAINT shard_kind CHECK (kind IN ('preview', 'race')),
  CONSTRAINT shard_path CHECK ((kind = 'race') = (path_id IS NOT NULL)),
  CONSTRAINT shard_limits CHECK (GREATEST(turns, hunts, fishing, mountains, farm_raids, player_fights, jokes) <= 1000)
);

SET foreign_key_checks = 1;

CREATE TABLE IF NOT EXISTS shard_story (
  shard_id INT UNSIGNED NOT NULL,
  slot VARCHAR(40) NOT NULL,
  story_part_id BINARY(16) NOT NULL,
  placed_at DATETIME(3) NOT NULL,
  PRIMARY KEY (shard_id, slot),
  FOREIGN KEY (shard_id) REFERENCES shard (id),
  FOREIGN KEY (story_part_id) REFERENCES story_part (id)
);

CREATE TABLE IF NOT EXISTS title (
  account_id BINARY(16) NOT NULL,
  shard_id INT UNSIGNED NOT NULL,
  title VARCHAR(40) NOT NULL,
  player_name VARCHAR(19) NOT NULL,
  awarded_at DATETIME(3) NOT NULL,
  PRIMARY KEY (account_id, shard_id, title),
  FOREIGN KEY (account_id) REFERENCES account (id),
  FOREIGN KEY (shard_id) REFERENCES shard (id)
);
