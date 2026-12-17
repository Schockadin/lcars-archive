BEGIN;
-- Automatische Archiv-Updates: NULL ist Opt-out, sonst Beginn der automatischen Prüfung.
ALTER TABLE archive_entries
  ADD COLUMN IF NOT EXISTS archive_auto_update_since TIMESTAMPTZ DEFAULT NOW();

-- Historie pro öffentlicher Quellfassung und Ziel; auch unveränderte Ergebnisse
-- werden gespeichert, damit periodische Läufe die KI nicht erneut aufrufen.
CREATE TABLE IF NOT EXISTS archive_update_checks (
  archive_entry_id INT NOT NULL REFERENCES archive_entries(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('log', 'synopsis')),
  source_id INT NOT NULL,
  source_hash TEXT NOT NULL,
  processed BOOLEAN NOT NULL DEFAULT false,
  retry_after TIMESTAMPTZ,
  PRIMARY KEY (archive_entry_id, source_type, source_id, source_hash)
);
COMMIT;
