-- ============================================================
-- SisidLumina: Dive Center Bookings
-- Developer: Remiel Ucat (BSIT-3B)
-- Safe to import more than once (tables are dropped and rebuilt).
-- SAMPLE DATA ONLY. All sample accounts use the password: password123
-- ============================================================

-- Create an empty database in phpMyAdmin first, select it, then import this file.

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS dive_trips;
DROP TABLE IF EXISTS divers;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
-- users: one row per login (hashed password, role)
-- ------------------------------------------------------------
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('staff','diver') NOT NULL DEFAULT 'diver',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- divers: certification info for each diver account
-- The ENUM order is the level order: open_water < advanced < rescue
-- ------------------------------------------------------------
CREATE TABLE divers (
  id                   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id              INT UNSIGNED NOT NULL UNIQUE,
  full_name            VARCHAR(100) NOT NULL,
  certification_level  ENUM('open_water','advanced','rescue') NOT NULL DEFAULT 'open_water',
  verification_status  ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_divers_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- dive_trips: site, depth, boat capacity, required level
-- ------------------------------------------------------------
CREATE TABLE dive_trips (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  site           VARCHAR(120) NOT NULL,
  depth_m        SMALLINT UNSIGNED NOT NULL,
  boat_capacity  SMALLINT UNSIGNED NOT NULL,
  required_level ENUM('open_water','advanced','rescue') NOT NULL DEFAULT 'open_water',
  trip_date      DATE NOT NULL,
  status         ENUM('open','cancelled','completed') NOT NULL DEFAULT 'open',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- bookings: links a diver to a trip
-- Only 'confirmed' bookings count toward boat capacity.
-- ------------------------------------------------------------
CREATE TABLE bookings (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  diver_id    INT UNSIGNED NOT NULL,
  trip_id     INT UNSIGNED NOT NULL,
  status      ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_diver FOREIGN KEY (diver_id)
    REFERENCES divers(id) ON DELETE CASCADE,
  CONSTRAINT fk_bookings_trip FOREIGN KEY (trip_id)
    REFERENCES dive_trips(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- users (id 1 = staff, ids 2-6 = divers). Password for all: password123
INSERT INTO users (id, name, email, password_hash, role) VALUES
(1, 'Rem Ucat',  'rem@sisidlumina.test', '$2b$10$IcGDUtPw2qGPgTyCB8pWHOC58Q8V3Ef5gjR47chcfD3fB2lzUQ9Ye', 'staff'),
(2, 'Noreen Julia',    'norjul@sisidlumina.test',   '$2b$10$IcGDUtPw2qGPgTyCB8pWHOC58Q8V3Ef5gjR47chcfD3fB2lzUQ9Ye', 'diver'),
(3, 'Michael Partidas',   'michael@sisidlumina.test',   '$2b$10$IcGDUtPw2qGPgTyCB8pWHOC58Q8V3Ef5gjR47chcfD3fB2lzUQ9Ye', 'diver'),
(4, 'Mico Daroy',  'mico@sisidlumina.test', '$2b$10$IcGDUtPw2qGPgTyCB8pWHOC58Q8V3Ef5gjR47chcfD3fB2lzUQ9Ye', 'diver'),
(5, 'Niel Vince',     'niel@sisidlumina.test',  '$2b$10$IcGDUtPw2qGPgTyCB8pWHOC58Q8V3Ef5gjR47chcfD3fB2lzUQ9Ye', 'diver'),
(6, 'Christian Partidas',  'christian@sisidlumina.test', '$2b$10$IcGDUtPw2qGPgTyCB8pWHOC58Q8V3Ef5gjR47chcfD3fB2lzUQ9Ye', 'diver');

-- divers
--  Ana   = open_water, verified  -> can book Trip 1, must FAIL on Trip 2 (level too low)
--  Ben   = advanced,   verified  -> can book Trip 1 and Trip 2
--  Carlo = advanced,   PENDING   -> must FAIL on any trip (not verified)
--  Dana  = rescue,     verified  -> can book any trip if there is space
--  Felix = advanced,   verified  -> only here to help fill Trip 3
INSERT INTO divers (id, user_id, full_name, certification_level, verification_status) VALUES
(1, 2, 'Ana Reyes',   'open_water', 'verified'),
(2, 3, 'Ben Santos',  'advanced',   'verified'),
(3, 4, 'Carlo Dizon', 'advanced',   'pending'),
(4, 5, 'Dana Lim',    'rescue',     'verified'),
(5, 6, 'Felix Ramos', 'advanced',   'verified');

-- dive trips
--  Trip 1: shallow, easy, plenty of space
--  Trip 2: deep, needs 'advanced'
--  Trip 3: capacity 2, will be FULL (see bookings below)
INSERT INTO dive_trips (id, site, depth_m, boat_capacity, required_level, trip_date, status) VALUES
(1, 'Lumina Shallow Reef', 12, 6, 'open_water', '2026-12-12', 'open'),
(2, 'Sta. Lumina Deep Wall', 30, 4, 'advanced',  '2026-12-13', 'open'),
(3, 'Sunken Wreck Point',   28, 2, 'advanced',   '2026-12-14', 'open');

-- bookings (these are records that already PASSED the rules)
--  Trip 1: Ben confirmed (1 of 6 seats used)
--  Trip 3: Ben + Felix confirmed (2 of 2 seats used = FULL)
--  Trip 2: Dana's booking is CANCELLED, so it must not count toward capacity
INSERT INTO bookings (id, diver_id, trip_id, status) VALUES
(1, 2, 1, 'confirmed'),
(2, 2, 3, 'confirmed'),
(3, 5, 3, 'confirmed'),
(4, 4, 2, 'cancelled');

-- ============================================================
-- TEST CASES FOR YOUR PHP API (the FAIL ones are NOT inserted,
-- because the API must refuse them). Right after a fresh import:
--
--  PASS: Ana    -> Trip 1  (verified, open_water meets open_water, seats left)
--  PASS: Ben    -> Trip 2  (verified, advanced meets advanced, seats left)
--  FAIL: Ana    -> Trip 2  (open_water is below advanced)        -> 409 level_too_low
--  FAIL: Carlo  -> Trip 1  (certification not verified)          -> 409 not_verified
--  FAIL: Dana   -> Trip 3  (boat is full: 2 of 2 confirmed)      -> 409 boat_full
--  FAIL: Ben    -> Trip 3  (already booked on it)                -> 409 already_booked
--  FAIL: a diver trying to view or cancel another diver's booking -> 403
--  FAIL: a diver trying to create, edit, or delete a trip (staff only) -> 403
-- ============================================================
