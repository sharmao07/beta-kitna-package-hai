#!/usr/bin/env python3
"""
Pre-render every built-in spoken line with Chotu-TTS v0.3.

Why pre-render?
  Chotu-TTS v0.3 is tiny (0.97 MB INT8 ONNX / 3.7 MB FP32 GGUF) but it is a
  native/CPU model (GGUF via audio.cpp, or ONNX in Python). This project is a
  static Vite + Vercel game, so the smallest, fastest, most reliable way to ship
  the Chotu voice is to bake the fixed scripted lines to small MP3 files at
  build time. Live LLM lines (which are not known ahead of time) fall back to
  the browser voice.

Model sources:
  - User-requested GGUF port: https://huggingface.co/estebanstifli/Chotu-TTS-v0.3-GGUF
  - Upstream checkpoint / voices / ONNX: https://huggingface.co/KingNish/Chotu-TTS-v0.3

The reference ONNX backend is used here because it runs on macOS/Linux/Windows
with pip, and uses the same checkpoint weights and 8 voice vectors embedded in
the GGUF. Output is 24 kHz mono.

Setup:
  python -m venv .venv-voices
  . .venv-voices/bin/activate
  pip install "chotu-tts[onnx]"
  # macOS python.org builds may need SSL_CERT_FILE=/etc/ssl/cert.pem
  node scripts/export_voice_lines.mjs > scripts/voice-lines.json
  python scripts/generate_chotu_voices.py

Outputs:
  public/voices/<npc>-<hash>.mp3
  public/voices/manifest.json
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINES_FILE = ROOT / "scripts" / "voice-lines.json"
OUT_DIR = ROOT / "public" / "voices"

SAMPLE_RATE = 24000
# Per-character speeds keep each relative's cadence distinct and natural.
SPEEDS = {
    "meera": 0.97,
    "rajesh": 0.95,
    "sharma": 0.97,
    "sushma": 0.94,
    "riya": 1.05,
}
# Characters the model handles well are split into sentences; this avoids the
# fast-talk artifacts small TTS models show on long unbroken lines.
MAX_CHUNK_CHARS = 150
SENTENCE_GAP_SEC = 0.14


def split_for_tts(text: str) -> list[str]:
    text = (
        text.replace("…", "...")
        .replace("“", '"')
        .replace("”", '"')
        .replace("’", "'")
        .replace("—", " - ")
    )
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= MAX_CHUNK_CHARS:
        return [text]

    # First split into sentences, keeping punctuation.
    sentences = re.split(r"(?<=[.!?])\s+", text)
    chunks: list[str] = []
    current = ""
    for sentence in sentences:
        if not sentence:
            continue
        candidate = f"{current} {sentence}".strip()
        if len(candidate) <= MAX_CHUNK_CHARS or not current:
            current = candidate
        else:
            chunks.append(current)
            current = sentence
    if current:
        chunks.append(current)

    # A single sentence can still be long; split at commas / semicolons.
    final: list[str] = []
    for chunk in chunks:
        if len(chunk) <= MAX_CHUNK_CHARS:
            final.append(chunk)
            continue
        parts = re.split(r"(?<=[,;:])\s+", chunk)
        buf = ""
        for part in parts:
            candidate = f"{buf} {part}".strip()
            if len(candidate) <= MAX_CHUNK_CHARS or not buf:
                buf = candidate
            else:
                final.append(buf)
                buf = part
        if buf:
            final.append(buf)
    return final


def write_wav(path: Path, samples) -> None:
    import numpy as np

    pcm = (np.clip(samples, -1.0, 1.0) * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())


def main() -> int:
    if not LINES_FILE.exists():
        print(f"Missing {LINES_FILE}. Run: node scripts/export_voice_lines.mjs > scripts/voice-lines.json", file=sys.stderr)
        return 1
    if not shutil.which("ffmpeg"):
        print("ffmpeg is required on PATH to encode MP3 clips.", file=sys.stderr)
        return 1

    data = json.loads(LINES_FILE.read_text(encoding="utf-8"))
    voice_map: dict[str, str] = data["voices"]
    lines: list[dict] = data["lines"]

    try:
        import numpy as np
        from chotu_tts import OnnxBackend, get_onnx_model_path, get_vocab_path, get_voice_path
    except Exception as exc:  # pragma: no cover - setup helper
        print(f"Install the voice dependencies first: pip install 'chotu-tts[onnx]'\n{exc}", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    backend = OnnxBackend(model_path=get_onnx_model_path("int8_mm"), vocab_path=get_vocab_path())
    voice_paths = {voice: get_voice_path(voice) for voice in sorted(set(voice_map.values()))}
    silence = np.zeros(int(SAMPLE_RATE * SENTENCE_GAP_SEC), dtype=np.float32)

    manifest: dict[str, dict] = {}
    exported_entries = []
    queued = set()
    for entry in lines:
        if entry["key"] in queued:
            continue
        queued.add(entry["key"])
        exported_entries.append(entry)

    print(f"Rendering {len(exported_entries)} clips...")

    t0 = time.time()
    for index, entry in enumerate(exported_entries, 1):
        npc_id = entry["npcId"]
        text = entry["text"]
        voice = voice_map[npc_id]
        key = entry["key"]
        out_path = OUT_DIR / entry["file"]

        chunks = split_for_tts(text)
        pieces = []
        for chunk in chunks:
            audio = backend.synthesize(chunk, voice=voice, voice_path=voice_paths[voice], speed=SPEEDS.get(npc_id, 1.0))
            audio = np.asarray(audio, dtype=np.float32).reshape(-1)
            # Trim leading/trailing near-silence so clips start snappy.
            peak = float(np.max(np.abs(audio))) if audio.size else 0.0
            if peak > 0:
                thresh = peak * 0.012
                nz = np.flatnonzero(np.abs(audio) > thresh)
                if nz.size:
                    start = max(0, int(nz[0]) - int(SAMPLE_RATE * 0.025))
                    end = min(audio.size, int(nz[-1]) + int(SAMPLE_RATE * 0.06))
                    audio = audio[start:end]
            if pieces:
                pieces.append(silence)
            pieces.append(audio)

        combined = np.concatenate(pieces) if pieces else np.zeros(1, dtype=np.float32)
        duration = round(float(combined.size) / SAMPLE_RATE, 3)

        with tempfile.TemporaryDirectory() as tmp:
            wav_path = Path(tmp) / "clip.wav"
            write_wav(wav_path, combined)
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path),
                    "-ar", str(SAMPLE_RATE), "-ac", "1", "-codec:a", "libmp3lame",
                    "-b:a", "48k", str(out_path),
                ],
                check=True,
            )

        manifest[key] = {"npcId": npc_id, "file": entry["file"], "duration": duration, "voice": voice}
        if index % 10 == 0 or index == len(exported_entries):
            elapsed = time.time() - t0
            print(f"  [{index}/{len(exported_entries)}] {npc_id} {duration:.2f}s  ({elapsed:.0f}s elapsed)")

    # Remove stale clips from earlier runs.
    keep = {entry["file"] for entry in exported_entries}
    for old in OUT_DIR.glob("*.mp3"):
        if old.name not in keep:
            old.unlink()

    (OUT_DIR / "manifest.json").write_text(
        json.dumps(
            {
                "model": "Chotu-TTS-v0.3",
                "modelUrl": "https://huggingface.co/KingNish/Chotu-TTS-v0.3",
                "ggufPort": "https://huggingface.co/estebanstifli/Chotu-TTS-v0.3-GGUF",
                "sampleRate": SAMPLE_RATE,
                "voices": voice_map,
                "clips": manifest,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(manifest)} clips + public/voices/manifest.json in {time.time() - t0:.0f}s")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
