CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  phone       TEXT UNIQUE NOT NULL,
  name        TEXT,
  lang        TEXT NOT NULL DEFAULT 'hi',
  role        TEXT NOT NULL DEFAULT 'rider' CHECK (role IN ('rider','driver')),
  blocked     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS otps (
  phone       TEXT PRIMARY KEY,
  code        TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS drivers (
  user_id        INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  vehicle_type   TEXT NOT NULL CHECK (vehicle_type IN ('bike','erickshaw','auto','cab')),
  vehicle_no     TEXT NOT NULL,
  seats          INT NOT NULL DEFAULT 1,
  kyc_status     TEXT NOT NULL DEFAULT 'pending' CHECK (kyc_status IN ('pending','approved','rejected')),
  kyc_note       TEXT,
  aadhaar_last4  TEXT,
  dl_no          TEXT,
  rc_no          TEXT,
  photo_url      TEXT,
  online         BOOLEAN NOT NULL DEFAULT FALSE,
  busy           BOOLEAN NOT NULL DEFAULT FALSE,
  location       GEOGRAPHY(Point,4326),
  location_at    TIMESTAMPTZ,
  rating_avg     NUMERIC(3,2) NOT NULL DEFAULT 5.0,
  rating_count   INT NOT NULL DEFAULT 0,
  accept_rate    NUMERIC(4,3) NOT NULL DEFAULT 1.0,
  wallet_paise   BIGINT NOT NULL DEFAULT 0,
  commission_due_paise BIGINT NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS drivers_loc_idx ON drivers USING GIST (location);

CREATE TABLE IF NOT EXISTS fare_rules (
  vehicle_type  TEXT PRIMARY KEY,
  base_paise    INT NOT NULL,
  per_km_paise  INT NOT NULL,
  per_min_paise INT NOT NULL,
  min_fare_paise INT NOT NULL
);

CREATE TABLE IF NOT EXISTS fixed_fares (
  id            SERIAL PRIMARY KEY,
  from_name     TEXT NOT NULL,
  to_name       TEXT NOT NULL,
  from_point    GEOGRAPHY(Point,4326) NOT NULL,
  to_point      GEOGRAPHY(Point,4326) NOT NULL,
  vehicle_type  TEXT NOT NULL,
  fare_paise    INT NOT NULL,
  active        BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS surge_rules (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  starts_at   TIMESTAMPTZ NOT NULL,
  ends_at     TIMESTAMPTZ NOT NULL,
  multiplier  NUMERIC(3,2) NOT NULL CHECK (multiplier BETWEEN 1 AND 3),
  active      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS packages (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  name_hi       TEXT,
  vehicle_type  TEXT NOT NULL,
  hours         INT NOT NULL,
  fare_paise    INT NOT NULL,
  active        BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS rides (
  id            SERIAL PRIMARY KEY,
  rider_id      INT NOT NULL REFERENCES users(id),
  driver_id     INT REFERENCES drivers(user_id),
  vehicle_type  TEXT NOT NULL,
  package_id    INT REFERENCES packages(id),
  status        TEXT NOT NULL DEFAULT 'searching'
                CHECK (status IN ('scheduled','searching','accepted','arrived','started','completed','cancelled','no_driver')),
  pickup        GEOGRAPHY(Point,4326) NOT NULL,
  pickup_name   TEXT,
  drop_point    GEOGRAPHY(Point,4326) NOT NULL,
  drop_name     TEXT,
  distance_m    INT NOT NULL,
  est_min       INT NOT NULL,
  fare_paise    INT NOT NULL,
  fare_kind     TEXT NOT NULL DEFAULT 'metered',
  surge_mult    NUMERIC(3,2) NOT NULL DEFAULT 1,
  commission_paise INT NOT NULL DEFAULT 0,
  pay_method    TEXT NOT NULL DEFAULT 'cash' CHECK (pay_method IN ('cash','upi')),
  paid          BOOLEAN NOT NULL DEFAULT FALSE,
  otp           TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ,
  cancel_by     TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted_at   TIMESTAMPTZ,
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS rides_status_idx ON rides(status);
CREATE INDEX IF NOT EXISTS rides_rider_idx ON rides(rider_id);
CREATE INDEX IF NOT EXISTS rides_driver_idx ON rides(driver_id);

CREATE TABLE IF NOT EXISTS ride_offers (
  ride_id    INT NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  driver_id  INT NOT NULL REFERENCES drivers(user_id),
  outcome    TEXT NOT NULL DEFAULT 'sent' CHECK (outcome IN ('sent','accepted','declined','timeout')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (ride_id, driver_id)
);

CREATE TABLE IF NOT EXISTS ratings (
  ride_id    INT PRIMARY KEY REFERENCES rides(id),
  stars      INT NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS complaints (
  id         SERIAL PRIMARY KEY,
  ride_id    INT REFERENCES rides(id),
  user_id    INT NOT NULL REFERENCES users(id),
  kind       TEXT NOT NULL DEFAULT 'other',
  body       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sos_events (
  id         SERIAL PRIMARY KEY,
  ride_id    INT NOT NULL REFERENCES rides(id),
  user_id    INT NOT NULL REFERENCES users(id),
  location   GEOGRAPHY(Point,4326),
  handled    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payouts (
  id           SERIAL PRIMARY KEY,
  driver_id    INT NOT NULL REFERENCES drivers(user_id),
  amount_paise BIGINT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid')),
  period_end   DATE NOT NULL,
  paid_at      TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  name_hi     TEXT,
  description TEXT,
  active      BOOLEAN NOT NULL DEFAULT TRUE
);

-- Language: English is the default; supported: en hi gu bn mr pa
ALTER TABLE users ALTER COLUMN lang SET DEFAULT 'en';

-- Rider <-> driver quick replies (stored as codes, shown in each person's own language)
CREATE TABLE IF NOT EXISTS ride_messages (
  id         SERIAL PRIMARY KEY,
  ride_id    INT NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  sender     TEXT NOT NULL CHECK (sender IN ('rider','driver')),
  code       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ride_messages_ride ON ride_messages (ride_id, id);
