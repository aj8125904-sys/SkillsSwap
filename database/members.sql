BEGIN TRANSACTION;
CREATE TABLE exchange(id INTEGER PRIMARY KEY,body TEXT);
INSERT INTO "exchange" VALUES(1,'{"live":true,"offers":[],"sessions":[],"entries":[],"saved":[],"retained":0,"next":1001,"revision":0}');
CREATE TABLE sessions(token TEXT PRIMARY KEY,owner INTEGER,expires INTEGER);
CREATE TABLE study(owner INTEGER PRIMARY KEY,version INTEGER,body TEXT);
CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT COLLATE NOCASE UNIQUE,salt TEXT,pass TEXT,picture TEXT,bio TEXT DEFAULT '',created INTEGER);
COMMIT;
