-- Diagnose: conversations, chat messages and predictions (the tables the site started with)
CREATE TABLE IF NOT EXISTS conversations (
    id         uuid PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS messages (
    id              bigserial PRIMARY KEY,
    conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role            text NOT NULL CHECK (role IN ('user', 'assistant')),
    content         text NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS predictions (
    id              bigserial PRIMARY KEY,
    conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    image           text NOT NULL,
    label           text NOT NULL,
    confidence      real NOT NULL,
    top3            jsonb NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_conversation_idx    ON messages (conversation_id, id);
CREATE INDEX IF NOT EXISTS predictions_conversation_idx ON predictions (conversation_id, id);
