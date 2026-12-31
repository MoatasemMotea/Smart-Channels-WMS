CREATE TABLE IF NOT EXISTS accessory (
 zone text REFERENCES zone, kind integer CHECK(kind between 0 and 3),
 qty integer NOT NULL DEFAULT 0 CHECK(qty>=0), version integer NOT NULL DEFAULT 0,
 PRIMARY KEY(zone,kind)
);
INSERT INTO accessory(zone,kind) SELECT code,n FROM zone CROSS JOIN generate_series(0,3) n ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS operation (
 id uuid PRIMARY KEY, actor integer NOT NULL REFERENCES operator_account,
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(), payload jsonb NOT NULL
);
ALTER TABLE asset ADD COLUMN IF NOT EXISTS service_revision integer NOT NULL DEFAULT 0;
ALTER TABLE operator_account ADD COLUMN IF NOT EXISTS scope_zone text REFERENCES zone,
 ADD COLUMN IF NOT EXISTS tasks text[],
 ADD COLUMN IF NOT EXISTS valid_until timestamptz,
 ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS movement_latest ON movement(serial,id DESC);
CREATE INDEX IF NOT EXISTS session_by_operator ON login_session(operator_id);
CREATE INDEX IF NOT EXISTS operation_recent ON operation(recorded_at DESC);
