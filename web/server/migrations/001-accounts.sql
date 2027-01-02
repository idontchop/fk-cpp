CREATE TABLE IF NOT EXISTS account (
  id BINARY(16) PRIMARY KEY,
  created_at DATETIME(3) NOT NULL,
  last_seen_at DATETIME(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS identity (
  provider VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  subject VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  account_id BINARY(16) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  PRIMARY KEY (provider, subject),
  FOREIGN KEY (account_id) REFERENCES account (id),
  CONSTRAINT identity_provider CHECK (provider IN ('google', 'test'))
);

CREATE TABLE IF NOT EXISTS session (
  token_hash BINARY(32) PRIMARY KEY,
  account_id BINARY(16) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  INDEX (expires_at),
  FOREIGN KEY (account_id) REFERENCES account (id)
);

CREATE TABLE IF NOT EXISTS play_key (
  id BINARY(16) PRIMARY KEY,
  account_id BINARY(16) NOT NULL,
  name VARCHAR(40) NOT NULL,
  key_hash BINARY(32) NOT NULL UNIQUE,
  created_at DATETIME(3) NOT NULL,
  last_used_at DATETIME(3),
  revoked_at DATETIME(3),
  FOREIGN KEY (account_id) REFERENCES account (id)
);
