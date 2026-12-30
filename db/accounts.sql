CREATE TABLE operator_account (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 username text NOT NULL UNIQUE CHECK(username ~ '^[a-z0-9_.-]{3,64}$'),
 email text NOT NULL UNIQUE CHECK(email=lower(email) AND position('@' in email)>1),
 role text NOT NULL CHECK(role IN ('owner','manager','storekeeper')),
 password_hash text NOT NULL,
 enabled boolean NOT NULL DEFAULT true,
 last_step bigint NOT NULL DEFAULT -1,
 failures integer NOT NULL DEFAULT 0,
 retry_after timestamptz
);
CREATE TABLE login_session (
 digest text PRIMARY KEY,
 operator_id integer NOT NULL REFERENCES operator_account,
 expires timestamptz NOT NULL DEFAULT now()+interval '8 hours'
);
CREATE INDEX session_expiry ON login_session(expires);
CREATE TABLE dispatch (
 id uuid PRIMARY KEY,
 operator_id integer NOT NULL REFERENCES operator_account,
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE movement ADD FOREIGN KEY (dispatch_id) REFERENCES dispatch;
-- Historical fixtures predate operator provisioning. New movements require attribution.
ALTER TABLE movement ADD CONSTRAINT attributed CHECK(dispatch_id IS NOT NULL) NOT VALID;
