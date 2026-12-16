CREATE TABLE files (
  id TEXT PRIMARY KEY, -- also the object key in B2
  version_id TEXT NOT NULL,
  name TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER -- unix ms, NULL = never
);
CREATE INDEX files_expires_at ON files (expires_at);
