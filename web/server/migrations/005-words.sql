CREATE TABLE IF NOT EXISTS log_entry (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  player_id BINARY(16) NOT NULL,
  game_day DATE NOT NULL,
  kind VARCHAR(20) NOT NULL,
  text VARCHAR(500) NOT NULL,
  by_ai BOOLEAN NOT NULL,
  created_at DATETIME(3) NOT NULL,
  read_at DATETIME(3),
  FOREIGN KEY (player_id) REFERENCES player (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS news (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shard_id INT UNSIGNED NOT NULL,
  game_day DATE NOT NULL,
  kind VARCHAR(20) NOT NULL,
  text VARCHAR(500) NOT NULL,
  player_id BINARY(16),
  created_at DATETIME(3) NOT NULL,
  INDEX (shard_id, game_day),
  FOREIGN KEY (shard_id) REFERENCES shard (id),
  FOREIGN KEY (player_id) REFERENCES player (id) ON DELETE SET NULL
);

-- An empty player_id is the bartender, so a removed player's remarks go with them.
CREATE TABLE IF NOT EXISTS remark (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shard_id INT UNSIGNED NOT NULL,
  place VARCHAR(20) NOT NULL,
  player_id BINARY(16),
  text VARCHAR(79) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  hidden_at DATETIME(3),
  INDEX (shard_id, place),
  FOREIGN KEY (shard_id) REFERENCES shard (id),
  FOREIGN KEY (player_id) REFERENCES player (id) ON DELETE CASCADE
);

-- Three lines of 72 and the two breaks between them. A letter outlives its sender, because it may still hold coins.
CREATE TABLE IF NOT EXISTS letter (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shard_id INT UNSIGNED NOT NULL,
  from_player_id BINARY(16),
  to_player_id BINARY(16) NOT NULL,
  text VARCHAR(218) NOT NULL,
  coins SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  joke VARCHAR(20),
  joke_result VARCHAR(20),
  sent_at DATETIME(3) NOT NULL,
  read_at DATETIME(3),
  FOREIGN KEY (shard_id) REFERENCES shard (id),
  FOREIGN KEY (from_player_id) REFERENCES player (id) ON DELETE SET NULL,
  FOREIGN KEY (to_player_id) REFERENCES player (id) ON DELETE CASCADE,
  CONSTRAINT letter_coins CHECK (coins <= 60000)
);

CREATE TABLE IF NOT EXISTS report (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reporter_id BINARY(16),
  remark_id BIGINT UNSIGNED,
  letter_id BIGINT UNSIGNED,
  reason VARCHAR(200) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  resolved_at DATETIME(3),
  FOREIGN KEY (reporter_id) REFERENCES player (id) ON DELETE SET NULL,
  FOREIGN KEY (remark_id) REFERENCES remark (id) ON DELETE CASCADE,
  FOREIGN KEY (letter_id) REFERENCES letter (id) ON DELETE CASCADE,
  CONSTRAINT report_one_thing CHECK ((remark_id IS NULL) <> (letter_id IS NULL))
);
