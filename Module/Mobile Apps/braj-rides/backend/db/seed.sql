INSERT INTO fare_rules VALUES
 ('bike',      1000, 700, 50, 2500),
 ('erickshaw', 1000, 800, 40, 3000),
 ('auto',      2000,1100, 60, 4000),
 ('cab',       5000,1500,100,10000)
ON CONFLICT DO NOTHING;

-- Fixed fare cards: coordinates are approximate and fares are STARTING POINTS.
-- Confirm both with local drivers before launch.
INSERT INTO fixed_fares (from_name,to_name,from_point,to_point,vehicle_type,fare_paise)
SELECT * FROM (VALUES
 ('Mathura Junction','Banke Bihari Temple, Vrindavan', ST_MakePoint(77.6730,27.4790)::geography, ST_MakePoint(77.6998,27.5810)::geography,'erickshaw',15000),
 ('Mathura Junction','Banke Bihari Temple, Vrindavan', ST_MakePoint(77.6730,27.4790)::geography, ST_MakePoint(77.6998,27.5810)::geography,'bike',9000),
 ('Mathura Junction','Krishna Janmabhoomi', ST_MakePoint(77.6730,27.4790)::geography, ST_MakePoint(77.6710,27.5043)::geography,'erickshaw',6000),
 ('Vrindavan','Govardhan', ST_MakePoint(77.6998,27.5810)::geography, ST_MakePoint(77.4630,27.4960)::geography,'auto',70000)
) AS v(a,b,c,d,e,f)
WHERE NOT EXISTS (SELECT 1 FROM fixed_fares);

INSERT INTO packages (name,name_hi,vehicle_type,hours,fare_paise)
SELECT * FROM (VALUES
 ('Govardhan Parikrama (full)','गोवर्धन परिक्रमा','erickshaw',5,60000),
 ('Mathura-Vrindavan darshan (4 hrs)','मथुरा-वृंदावन दर्शन','erickshaw',4,80000),
 ('Full-day temple tour','पूरे दिन का दर्शन','auto',10,200000)
) AS v(a,b,c,d,e)
WHERE NOT EXISTS (SELECT 1 FROM packages);

INSERT INTO services (name,name_hi,description)
SELECT * FROM (VALUES
 ('Luggage helper','सामान सहायक','Porter pickup from station or hotel'),
 ('Hourly e-rickshaw','घंटे पर ई-रिक्शा','Hire an e-rickshaw by the hour'),
 ('Local guide','स्थानीय गाइड','Verified temple guide')
) AS v(a,b,c)
WHERE NOT EXISTS (SELECT 1 FROM services);
