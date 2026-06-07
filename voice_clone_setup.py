#!/usr/bin/env python3
"""
Voice cloning setup using ElevenLabs API (free tier).

Steps:
1. Sign up at https://elevenlabs.io (free)
2. Get your API key from Profile > API Key
3. Record 1+ minutes of clean audio (WAV or MP3, no background noise)
4. Run: python voice_clone_setup.py --api-key YOUR_KEY --samples your_voice.mp3
5. Copy the printed VOICE_ID into your .env file
"""

import argparse
import os
import sys
import json
import requests


ELEVENLABS_BASE = "https://api.elevenlabs.io/v1"


def clone_voice(api_key: str, name: str, sample_paths: list[str], description: str = "") -> str:
    headers = {"xi-api-key": api_key}
    files = [("files", (os.path.basename(p), open(p, "rb"), "audio/mpeg")) for p in sample_paths]
    data = {"name": name, "description": description}

    print(f"Uploading {len(sample_paths)} sample(s) to ElevenLabs...")
    resp = requests.post(f"{ELEVENLABS_BASE}/voices/add", headers=headers, data=data, files=files)

    if resp.status_code != 200:
        print(f"Error: {resp.status_code} — {resp.text}")
        sys.exit(1)

    voice_id = resp.json()["voice_id"]
    print(f"\nVoice cloned successfully!")
    print(f"VOICE_ID={voice_id}")
    return voice_id


def test_voice(api_key: str, voice_id: str, text: str = "Hello! This is my cloned voice on my portfolio.") -> None:
    headers = {"xi-api-key": api_key, "Content-Type": "application/json"}
    payload = {
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
    }

    print(f"\nGenerating test audio...")
    resp = requests.post(
        f"{ELEVENLABS_BASE}/text-to-speech/{voice_id}",
        headers=headers,
        json=payload,
        stream=True,
    )

    if resp.status_code != 200:
        print(f"TTS error: {resp.status_code} — {resp.text}")
        return

    out_path = "test_voice_output.mp3"
    with open(out_path, "wb") as f:
        for chunk in resp.iter_content(chunk_size=4096):
            f.write(chunk)

    print(f"Test audio saved to: {out_path}")


def save_env(api_key: str, voice_id: str) -> None:
    env_path = ".env"
    lines = []
    if os.path.exists(env_path):
        with open(env_path) as f:
            lines = [l for l in f.readlines() if not l.startswith("ELEVENLABS_")]

    lines += [
        f"ELEVENLABS_API_KEY={api_key}\n",
        f"ELEVENLABS_VOICE_ID={voice_id}\n",
    ]

    with open(env_path, "w") as f:
        f.writelines(lines)

    print(f"\nSaved credentials to {env_path}")


def list_voices(api_key: str) -> None:
    headers = {"xi-api-key": api_key}
    resp = requests.get(f"{ELEVENLABS_BASE}/voices", headers=headers)
    if resp.status_code != 200:
        print(f"Error listing voices: {resp.text}")
        return
    voices = resp.json().get("voices", [])
    print("\nAvailable voices:")
    for v in voices:
        print(f"  {v['voice_id']}  {v['name']}  ({v.get('category', 'unknown')})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Clone your voice with ElevenLabs")
    parser.add_argument("--api-key", required=True, help="ElevenLabs API key")
    parser.add_argument("--samples", nargs="+", help="Audio sample file paths (WAV/MP3)")
    parser.add_argument("--name", default="My Cloned Voice", help="Name for the cloned voice")
    parser.add_argument("--description", default="", help="Optional description")
    parser.add_argument("--list", action="store_true", help="List existing voices and their IDs")
    parser.add_argument("--test-voice-id", help="Test an existing voice ID without cloning")
    parser.add_argument("--test-text", default="Hello! This is my cloned voice on my portfolio.", help="Text for voice test")
    args = parser.parse_args()

    if args.list:
        list_voices(args.api_key)
        return

    if args.test_voice_id:
        test_voice(args.api_key, args.test_voice_id, args.test_text)
        return

    if not args.samples:
        parser.error("--samples is required unless using --list or --test-voice-id")

    for path in args.samples:
        if not os.path.exists(path):
            print(f"Sample file not found: {path}")
            sys.exit(1)

    voice_id = clone_voice(args.api_key, args.name, args.samples, args.description)
    test_voice(args.api_key, voice_id, args.test_text)
    save_env(args.api_key, voice_id)


if __name__ == "__main__":
    main()
