-- Creates the game's databases and logins on the staging server's MySQL. Run once, as a MySQL administrator:
--   mysql -u root -p --table < create-databases.sql
-- MySQL makes up each password and prints it once. Save each in its file under /srv/fk/<env>/secrets.
-- If a login already exists, this stops there and changes no password.

CREATE DATABASE IF NOT EXISTS fk_dv CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS fk_prod CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- _owner runs migrations, the plain name is the game's, and _read is for looking by hand through SSH.
-- 172.16.0.0/255.240.0.0 is the private range containers connect from. '172.%' would also let in public addresses.
-- The limit keeps the game from using up the connections other sites share.
CREATE USER
  'fk_dv_owner'@'172.16.0.0/255.240.0.0' IDENTIFIED BY RANDOM PASSWORD,
  'fk_dv'@'172.16.0.0/255.240.0.0' IDENTIFIED BY RANDOM PASSWORD,
  'fk_dv_read'@'127.0.0.1' IDENTIFIED BY RANDOM PASSWORD,
  'fk_prod_owner'@'172.16.0.0/255.240.0.0' IDENTIFIED BY RANDOM PASSWORD,
  'fk_prod'@'172.16.0.0/255.240.0.0' IDENTIFIED BY RANDOM PASSWORD,
  'fk_prod_read'@'127.0.0.1' IDENTIFIED BY RANDOM PASSWORD
  WITH MAX_USER_CONNECTIONS 20;

-- \_ because a plain _ in a grant matches any character.
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES ON `fk\_dv`.* TO 'fk_dv_owner'@'172.16.0.0/255.240.0.0';
GRANT SELECT, INSERT, UPDATE, DELETE ON `fk\_dv`.* TO 'fk_dv'@'172.16.0.0/255.240.0.0';
GRANT SELECT ON `fk\_dv`.* TO 'fk_dv_read'@'127.0.0.1';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES ON `fk\_prod`.* TO 'fk_prod_owner'@'172.16.0.0/255.240.0.0';
GRANT SELECT, INSERT, UPDATE, DELETE ON `fk\_prod`.* TO 'fk_prod'@'172.16.0.0/255.240.0.0';
GRANT SELECT ON `fk\_prod`.* TO 'fk_prod_read'@'127.0.0.1';
