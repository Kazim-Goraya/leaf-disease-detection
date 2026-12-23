-- Accounts and CropPulse (FEATURES.md section 4)
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(80)  NOT NULL,
  email         VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash CHAR(64)    PRIMARY KEY,
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

ALTER TABLE conversations
  ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX conversations_user_idx ON conversations (user_id);

CREATE TABLE posts (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type           VARCHAR(12)  NOT NULL CHECK (type IN ('experience', 'question', 'event')),
  title          VARCHAR(120) NOT NULL,
  body           TEXT         NOT NULL CHECK (char_length(body) BETWEEN 20 AND 5000),
  crop           VARCHAR(60),
  event_at       TIMESTAMPTZ,
  event_location VARCHAR(160),
  hidden         BOOLEAN      NOT NULL DEFAULT false,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ,
  CHECK (type <> 'event' OR (event_at IS NOT NULL AND event_location IS NOT NULL))
);
CREATE INDEX posts_author_idx ON posts (author_id);

CREATE TABLE post_images (
  id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id  BIGINT       NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  filename VARCHAR(80)  NOT NULL UNIQUE,
  alt_text VARCHAR(200),
  position SMALLINT     NOT NULL CHECK (position BETWEEN 0 AND 3),
  UNIQUE (post_id, position)
);

CREATE TABLE comments (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id    BIGINT        NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id  UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body       VARCHAR(1000) NOT NULL,
  hidden     BOOLEAN       NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);
CREATE INDEX comments_post_idx ON comments (post_id, id);

CREATE TABLE reactions (
  post_id BIGINT      NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type    VARCHAR(12) NOT NULL CHECK (type IN ('helpful', 'same_problem', 'thanks')),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE reports (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reporter_id UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id     BIGINT      REFERENCES posts(id) ON DELETE CASCADE,
  comment_id  BIGINT      REFERENCES comments(id) ON DELETE CASCADE,
  reason      VARCHAR(20) NOT NULL CHECK (reason IN ('spam', 'harmful_advice', 'abuse', 'other')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(post_id, comment_id) = 1),
  UNIQUE (reporter_id, post_id),
  UNIQUE (reporter_id, comment_id)
);
