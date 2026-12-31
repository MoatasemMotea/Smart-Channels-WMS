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
ALTER TABLE asset ADD COLUMN IF NOT EXISTS bin_path text,
 ADD COLUMN IF NOT EXISTS held_for text REFERENCES project,
 ADD COLUMN IF NOT EXISTS held_until timestamptz,
 ADD COLUMN IF NOT EXISTS stock_revision integer NOT NULL DEFAULT 0;
CREATE OR REPLACE FUNCTION check_asset_move() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.zone IS DISTINCT FROM OLD.zone OR NEW.project IS DISTINCT FROM OLD.project THEN
   IF OLD.held_until>clock_timestamp() AND NEW.project IS DISTINCT FROM OLD.held_for THEN
     RAISE EXCEPTION 'Reserved asset';
   END IF;
   NEW.bin_path=NULL;
   NEW.held_for=NULL;
   NEW.held_until=NULL;
 END IF;
 NEW.stock_revision=OLD.stock_revision+1;
 RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER stock_revision BEFORE UPDATE ON asset FOR EACH ROW EXECUTE FUNCTION check_asset_move();
CREATE UNIQUE INDEX IF NOT EXISTS count_decision_once ON operation ((payload->>'reference')) WHERE payload->>'action'='review';
CREATE INDEX IF NOT EXISTS accessory_returns ON operation ((payload->>'reference')) WHERE payload->>'action'='receive';
CREATE TABLE IF NOT EXISTS used_recovery (
 operator_id integer NOT NULL REFERENCES operator_account,
 digest text NOT NULL,
 consumed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(operator_id,digest)
);
