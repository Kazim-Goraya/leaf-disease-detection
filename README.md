# PhytoScan: plant disease detection from a leaf photo

Upload a photo of one leaf and PhytoScan suggests the most likely disease, with a confidence score for
each of the top three matches. A chat assistant answers follow-up questions, and every check is saved
to a history. **CropPulse** is a community board where signed-in farmers share experiences, ask
questions and announce events, with photos, reactions and comments.

| Part | Technology | Folder |
|---|---|---|
| Website | Next.js 16 (App Router), TypeScript, Tailwind CSS v4 | `frontend/` |
| API | FastAPI, PyTorch, Hugging Face Transformers | `backend/` |
| Database | PostgreSQL 17 | Docker volume `pgdata` |
| Post photos | WebP files | Docker volume `uploads` |
| Model | MobileNetV2, fine-tuned on Google Colab | `assets/plant-model/` |
| Chat | Groq (`openai/gpt-oss-20b`) | `backend/app/chat.py` |

## Run it

Requirements: Docker Desktop.

1. **Model files.** Put `config.json`, `model.safetensors` and `preprocessor_config.json` in
   `assets/plant-model/`. They are not in git.
2. **Settings.** Copy `.env.example` to `.env` and fill in your Groq API key and a database password.
3. **Start everything:**

   ```bash
   docker compose up --build --detach
   ```

4. Open **http://localhost:3000**. The API runs on http://localhost:8000 (docs at `/docs`).

`docker compose down` stops everything and keeps the database and photos. `docker compose down --volumes`
also deletes all accounts, posts, photos and history.

## Pages

| Route | Purpose |
|---|---|
| `/` | What the tool does, how to take a good photo, its limits |
| `/diagnose` | Starts a new check and redirects to `/diagnose/[id]` |
| `/diagnose/[id]` | Upload, result, chat and history for one conversation |
| `/about` | Model, dataset, measured accuracy, per-class F1, confusion matrix, limitations |
| `/sign-in`, `/sign-up` | Accounts (email and password) |
| `/crop-pulse` | Community feed: filter by type, search, load more |
| `/crop-pulse/new` | Share an experience, question or event (up to 4 photos) |
| `/crop-pulse/[id]` | One post with photos, reactions and comments |
| `/crop-pulse/[id]/edit` | Edit your post (text, crop and event details) |
| `/crop-pulse/mine` | Your own posts |

Reading CropPulse is open to everyone. Posting, reacting, commenting and reporting need an account.
A signed-in user's Diagnose checks are private to them.

## Accounts and moderation

- Passwords are hashed with Argon2id. The session is a random token in an `HttpOnly`, `SameSite=Lax`
  cookie, valid for 30 days; only its SHA-256 hash is stored.
- The API refuses changes (POST, PUT, PATCH, DELETE) that don't come from `FRONTEND_ORIGIN`, and limits
  sign-in, sign-up, posting, commenting and reporting attempts.
- Reports are stored in the `reports` table. **Admins** can hide any post or comment and delete
  comments. Nobody can make themselves an admin from the site; promote the first admin in the
  database after they have signed up:

  ```bash
  docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "UPDATE users SET role = '"'"'admin'"'"' WHERE email = '"'"'you@example.com'"'"'"'
  ```

  To see open reports: `SELECT * FROM reports ORDER BY created_at DESC;`

**Production:** serve over HTTPS and set `COOKIE_SECURE: "true"` and `FRONTEND_ORIGIN` to the site's
real address in `docker-compose.yml`. The website and API must share a parent domain (for example
`example.com` and `api.example.com`) so the browser sends the session cookie; set `COOKIE_DOMAIN` to
`.example.com` in that case.

## API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/conversations` | Create a conversation |
| GET | `/api/conversations/{id}/messages` | Chat history |
| POST | `/api/conversations/{id}/messages` | Ask a question, returns the reply |
| POST | `/api/conversations/{id}/predictions` | Upload a leaf photo (form field `file`, JPG/PNG, max 10 MB) |
| GET | `/api/conversations/{id}/predictions` | Prediction history |
| GET | `/api/classes` | The 38 supported classes |
| POST | `/api/auth/sign-up`, `/api/auth/sign-in`, `/api/auth/sign-out` | Accounts |
| GET | `/api/auth/me` | The signed-in user |
| GET, POST | `/api/posts` | Feed (`type`, `q`, `cursor`) and new post (form with up to 4 `images`) |
| GET | `/api/posts/mine` | Your posts |
| GET, PATCH, DELETE | `/api/posts/{id}` | One post |
| PUT, DELETE | `/api/posts/{id}/reaction` | Your reaction (`helpful`, `same_problem`, `thanks`) |
| GET, POST | `/api/posts/{id}/comments` | Comments, 20 per page |
| PATCH, DELETE | `/api/comments/{id}` | Edit or delete your comment |
| POST | `/api/reports` | Report a post or comment |
| PATCH | `/api/admin/posts/{id}`, `/api/admin/comments/{id}` | Hide or show (admins only) |

## Model

- MobileNetV2, 224 × 224 input, 38 classes (PlantVillage).
- Fine-tuned with `scripts/finetune_colab.ipynb` on a Colab GPU. The dataset is downloaded from Kaggle
  with `kagglehub`.
- Measured with `scripts/evaluate.py` on the 17,572 validation images: **98.86% accuracy**, average
  F1 0.989. The validation images are augmented copies of the same originals as the training images,
  so real field photos will score lower.
- The low-confidence warning (65%) is chosen from the same evaluation. To update the numbers on the
  About page after retraining:

  ```bash
  python scripts/evaluate.py path/to/data   # data/valid/<class>/*.jpg, optional data/test/*.jpg
  ```

  This writes `frontend/src/data/metrics.json`. Rebuild the frontend afterwards.

## Local development without Docker

```bash
# API (needs a running PostgreSQL and DATABASE_URL)
cd backend
pip install -r requirements.txt
MODEL_DIR=../assets/plant-model DATABASE_URL=postgresql://... uvicorn app.main:app --reload

# Website
cd frontend
npm install
npm run dev
```

## Licence and credits

MIT. Dataset: [New Plant Diseases Dataset (Augmented)](https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset)
on Kaggle, based on PlantVillage. Home page photo by Bernd Dittrich on Unsplash.
