# 🛡️ DeepGuard — Deepfake Detector

A Firefox browser extension + FastAPI backend that lets you right-click any image or video on the web and instantly scan it for AI/deepfake manipulation.

## How it works

1. Right-click any image or video in Firefox → **"Scan with DeepGuard"**
2. The extension fetches the media in-browser and sends it to the backend
3. The backend runs it through the [`umm-maybe/AI-image-detector`](https://huggingface.co/umm-maybe/AI-image-detector) model on HuggingFace
4. Google Gemini generates a plain-English forensic explanation
5. A notification pops up with the verdict: `FAKE`, `LIKELY FAKE`, `UNCERTAIN`, or `LIKELY REAL`

---

## Project Structure

```
deepguard/
├── backend/
│   ├── main.py          # FastAPI backend
│   ├── requirements.txt
│   └── .env.example     # Copy to .env and fill in your keys
└── extension/
    ├── manifest.json
    ├── background.js
    └── icon.png
```

---

## Setup

### 1. Backend

```bash
cd backend
pip install -r requirements.txt

# Copy and fill in your API keys
copy .env.example .env
# Edit .env with your HUGGING_FACE_TOKEN and GEMINI_API_KEY

python main.py
```

The server starts at `http://localhost:8000`.  
Use [ngrok](https://ngrok.com/) to expose it publicly:
```bash
ngrok http 8000
```

### 2. Firefox Extension

1. Open Firefox → `about:debugging` → **This Firefox**
2. Click **Load Temporary Add-on**
3. Select `extension/manifest.json`
4. Update `BACKEND_URL` in `extension/background.js` to your ngrok URL

---

## API Keys Required

| Key | Where to get |
|-----|-------------|
| `HUGGING_FACE_TOKEN` | [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) |
| `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com/app/apikey) |

---

## Tech Stack

- **Extension**: Firefox WebExtension (Manifest V3)
- **Backend**: Python, FastAPI, uvicorn
- **AI Models**: HuggingFace Inference API, Google Gemini
