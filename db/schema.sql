CREATE TABLE product (
 sku text PRIMARY KEY, en text NOT NULL, ar text NOT NULL
);
CREATE TABLE zone (
 code text PRIMARY KEY, warehouse text NOT NULL, area text NOT NULL,
 UNIQUE (warehouse, area)
);
CREATE TABLE project (
 id text PRIMARY KEY, en text NOT NULL, ar text NOT NULL
);
CREATE TABLE asset (
 serial text PRIMARY KEY CHECK (serial <> '' AND serial = upper(trim(serial))),
 sku text NOT NULL REFERENCES product, imei text UNIQUE, mac macaddr UNIQUE,
 zone text REFERENCES zone, project text REFERENCES project,
 condition text NOT NULL CHECK (condition IN ('ready','inspection','repair')),
 CHECK ((zone IS NULL) <> (project IS NULL)),
 CHECK (project IS NULL OR condition = 'ready')
);
CREATE INDEX asset_location ON asset(sku,project,zone);
CREATE INDEX imei_suffix ON asset(right(imei,5));
CREATE TABLE movement (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 serial text NOT NULL REFERENCES asset,
 project text NOT NULL REFERENCES project, zone text NOT NULL REFERENCES zone,
 action text NOT NULL CHECK(action IN ('issue','return')),
 happened_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE movement ADD COLUMN dispatch_id uuid;
CREATE INDEX movement_by_asset ON movement(serial,project);
CREATE FUNCTION move_batch(p_serials text[], p_project text, p_zone text, p_action text)
RETURNS integer LANGUAGE plpgsql AS $$
DECLARE affected integer;
BEGIN
 IF p_action IS NULL OR p_action NOT IN ('issue','return') OR
    coalesce(cardinality(p_serials),0) = 0 THEN
   RAISE EXCEPTION 'Invalid operation';
 END IF;
 -- Acquire locks in stable order. Every item must still belong to the source.
 PERFORM serial FROM asset WHERE serial = ANY(p_serials) ORDER BY serial FOR UPDATE;
 UPDATE asset SET
   zone = CASE WHEN p_action='return' THEN p_zone END,
   project = CASE WHEN p_action='issue' THEN p_project END,
   condition = CASE WHEN p_action='return' THEN 'inspection' ELSE 'ready' END
 WHERE serial = ANY(p_serials) AND
   ((p_action='issue' AND zone=p_zone AND condition='ready') OR
    (p_action='return' AND project=p_project));
 GET DIAGNOSTICS affected = ROW_COUNT;
 IF affected <> cardinality(p_serials) THEN
   RAISE EXCEPTION 'Duplicate, stale or ineligible asset';
 END IF;
 INSERT INTO movement(serial,project,zone,action,dispatch_id)
 SELECT unnest(p_serials),p_project,p_zone,p_action, nullif(current_setting('wms.dispatch_id',true),'')::uuid;
 RETURN affected;
END $$;
