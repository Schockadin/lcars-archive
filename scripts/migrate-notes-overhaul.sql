
-- Kommentare gehören ausschließlich zu freigegebenen Notizen.
CREATE TABLE IF NOT EXISTS content_note_comments (
  id SERIAL PRIMARY KEY,
  note_id INT NOT NULL REFERENCES content_notes(id) ON DELETE CASCADE,
  author_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_content_note_comments_note ON content_note_comments(note_id, id);

-- Anhänge liegen in der Datenbank und werden mit der Notiz gelöscht.
CREATE TABLE IF NOT EXISTS content_note_attachments (
  id SERIAL PRIMARY KEY,
  note_id INT NOT NULL REFERENCES content_notes(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  data BYTEA NOT NULL,
  size_bytes INT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_content_note_attachments_note ON content_note_attachments(note_id, id);
