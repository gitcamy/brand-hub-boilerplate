-- One row per brand. config is the brand's settings (what brand.config.js holds), as JSON.
-- Codes are never stored: only an HMAC of each. Raising a *_rev signs out everyone who used the old code.
CREATE TABLE brands (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  config TEXT NOT NULL DEFAULT '{}',
  public INTEGER NOT NULL DEFAULT 0,
  view_hash TEXT,
  view_rev INTEGER NOT NULL DEFAULT 1,
  edit_hash TEXT,
  edit_rev INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Wrong code attempts, per brand and IP address, so codes cannot be guessed.
CREATE TABLE attempts (
  key TEXT PRIMARY KEY,
  start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
