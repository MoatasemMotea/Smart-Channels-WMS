INSERT INTO zone VALUES ('RUH','Riyadh','A'),('JED','Jeddah','B');
INSERT INTO project VALUES ('F','Falcons Exhibition','معرض الصقور'),('S','Riyadh Season','موسم الرياض'),('A','AFC','كأس آسيا');
INSERT INTO product VALUES ('RAD','Two-way radio','جهاز لاسلكي راديو'),('CAM','Bullet camera','كاميرا مراقبة'),('SW','Network switch','سويتش شبكة');
INSERT INTO asset(serial,sku,imei,zone,condition)
SELECT 'SC-'||lpad(n::text,6,'0'),CASE WHEN n<=250 THEN 'RAD' WHEN n<=320 THEN 'CAM' ELSE 'SW' END,
 CASE WHEN n<=250 THEN (350000000000000+n)::text END,
 CASE WHEN n BETWEEN 201 AND 240 OR n>300 THEN 'JED' ELSE 'RUH' END,
 CASE WHEN n BETWEEN 241 AND 250 THEN 'repair' ELSE 'ready' END
FROM generate_series(1,350) n;
SELECT move_batch(array_agg(serial),'F','RUH','issue') FROM asset WHERE serial<='SC-000050';
SELECT move_batch(array_agg(serial),'S','RUH','issue') FROM asset WHERE serial BETWEEN 'SC-000051' AND 'SC-000120';
SELECT move_batch(array_agg(serial),'A','RUH','issue') FROM asset WHERE serial BETWEEN 'SC-000121' AND 'SC-000140';
