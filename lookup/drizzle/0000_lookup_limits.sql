CREATE TABLE lookup_limits (
  minute INTEGER NOT NULL,
  client_tag TEXT NOT NULL,
  hits INTEGER NOT NULL CHECK (hits > 0),
  PRIMARY KEY (minute, client_tag)
);
