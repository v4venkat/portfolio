#!/usr/bin/env python3
"""
Lightweight Flask server that:
- Serves the portfolio (index.html, style.css, etc.)
- Proxies ElevenLabs TTS requests so the API key stays server-side
- Rate-limits TTS to avoid burning free-tier credits

Usage:
    pip install -r requirements.txt
    python voice_server.py
"""

import os
import time
import json
from functools import wraps
from threading import Lock

from flask import Flask, request, Response, send_from_directory, jsonify
import requests
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__, static_folder=".")

ELEVENLABS_BASE = "https://api.elevenlabs.io/v1"
API_KEY = os.getenv("ELEVENLABS_API_KEY", "")
VOICE_ID = os.getenv("ELEVENLABS_VOICE_ID", "")
MAX_CHARS = int(os.getenv("TTS_MAX_CHARS", "500"))

# Simple in-memory rate limiter: max 5 requests per minute per IP
_rate_store: dict[str, list[float]] = {}
_rate_lock = Lock()
RATE_LIMIT = 5
RATE_WINDOW = 60


def rate_limited(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        ip = request.remote_addr
        now = time.time()
        with _rate_lock:
            timestamps = [t for t in _rate_store.get(ip, []) if now - t < RATE_WINDOW]
            if len(timestamps) >= RATE_LIMIT:
                return jsonify({"error": "Rate limit exceeded. Please wait a moment."}), 429
            timestamps.append(now)
            _rate_store[ip] = timestamps
        return f(*args, **kwargs)
    return decorated


@app.route("/")
def index():
    return send_from_directory(".", "index.html")


@app.route("/<path:filename>")
def static_files(filename):
    return send_from_directory(".", filename)


@app.route("/api/tts", methods=["POST"])
@rate_limited
def text_to_speech():
    if not API_KEY or not VOICE_ID:
        return jsonify({"error": "Voice not configured. Run voice_clone_setup.py first."}), 503

    data = request.get_json(silent=True) or {}
    text = data.get("text", "").strip()

    if not text:
        return jsonify({"error": "No text provided."}), 400

    if len(text) > MAX_CHARS:
        return jsonify({"error": f"Text too long. Maximum {MAX_CHARS} characters."}), 400

    headers = {
        "xi-api-key": API_KEY,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
    }
    payload = {
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
            "style": 0.0,
            "use_speaker_boost": True,
        },
    }

    try:
        resp = requests.post(
            f"{ELEVENLABS_BASE}/text-to-speech/{VOICE_ID}",
            headers=headers,
            json=payload,
            stream=True,
            timeout=30,
        )
    except requests.RequestException as e:
        return jsonify({"error": f"TTS request failed: {e}"}), 502

    if resp.status_code != 200:
        try:
            detail = resp.json()
        except Exception:
            detail = resp.text
        return jsonify({"error": "ElevenLabs error", "detail": detail}), resp.status_code

    def generate():
        for chunk in resp.iter_content(chunk_size=4096):
            if chunk:
                yield chunk

    return Response(generate(), mimetype="audio/mpeg")


@app.route("/api/voice-status")
def voice_status():
    configured = bool(API_KEY and VOICE_ID)
    return jsonify({"configured": configured, "max_chars": MAX_CHARS})


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    print(f"Portfolio server running at http://localhost:{port}")
    if not API_KEY or not VOICE_ID:
        print("WARNING: Voice not configured. Run voice_clone_setup.py to set up your cloned voice.")
    app.run(host="0.0.0.0", port=port, debug=False)
