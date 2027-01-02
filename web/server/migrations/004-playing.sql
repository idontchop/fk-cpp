-- open_for is the player while the visit is open, so its unique index allows one open visit each.
CREATE TABLE IF NOT EXISTS visit (
  id BINARY(16) PRIMARY KEY,
  player_id BINARY(16) NOT NULL,
  seed BINARY(16) NOT NULL,
  game_day DATE NOT NULL,
  rules_version VARCHAR(40) NOT NULL,
  started_at DATETIME(3) NOT NULL,
  ended_at DATETIME(3),
  open_for BINARY(16) AS (IF(ended_at IS NULL, player_id, NULL)),
  UNIQUE (open_for),
  INDEX (ended_at),
  FOREIGN KEY (player_id) REFERENCES player (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS choice (
  visit_id BINARY(16) NOT NULL,
  number INT UNSIGNED NOT NULL,
  choice VARCHAR(255) NOT NULL,
  made_by VARCHAR(10) NOT NULL,
  play_key_id BINARY(16),
  made_at DATETIME(3) NOT NULL,
  PRIMARY KEY (visit_id, number),
  FOREIGN KEY (visit_id) REFERENCES visit (id) ON DELETE CASCADE,
  FOREIGN KEY (play_key_id) REFERENCES play_key (id),
  CONSTRAINT choice_made_by CHECK (made_by IN ('player', 'ai', 'reset')),
  CONSTRAINT choice_play_key CHECK ((made_by = 'ai') = (play_key_id IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS reset (
  game_day DATE PRIMARY KEY,
  started_at DATETIME(3) NOT NULL,
  finished_at DATETIME(3)
);
