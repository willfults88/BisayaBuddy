"""
Generate native Cebuano (Bisaya) MP3 pronunciation clips for BisayaBuddy.

Defaults to Google Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`) via the
official `google-genai` Interactions API (v1beta), converting the returned
24 kHz WAV directly to compact MP3 files via ffmpeg (`imageio-ffmpeg` or PATH).

API Key (local only — NEVER commit `.env.local` to GitHub):
    GEMINI_API_KEY=... in `.env.local`

Usage:
    python scripts/generate_audio.py --force             # Regenerate all clips with Gemini
    python scripts/generate_audio.py                     # Generate only missing/new words
    python scripts/generate_audio.py --only oo ug --force
    python scripts/generate_audio.py --voice fil-ph-assistant-2 --force
    python scripts/generate_audio.py --model gemini-3.8-flash-lite-tts
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from dotenv import load_dotenv
from google import genai

ROOT = Path(__file__).resolve().parent.parent
ENV_LOCAL = ROOT / ".env.local"
CURRICULUM_PATH = ROOT / "src" / "data" / "curriculum.ts"
WORDS_AUDIO_DIR = ROOT / "public" / "audio" / "words"
EXAMPLES_AUDIO_DIR = ROOT / "public" / "audio" / "examples"
AUDIO_MAP_PATH = ROOT / "src" / "data" / "audioMap.json"
AUDIO_META_PATH = ROOT / "src" / "data" / "audioMeta.json"

DEFAULT_MODEL = "gemini-3.8-flash-tts"
DEFAULT_VOICE = "fil-ph-assistant-1"  # Warm, clear Philippine female voice

WORD_STYLE = (
    "clear, warm, natural Cebuano (Bisaya) pronunciation of a single vocabulary "
    "word, spoken cleanly at a relaxed pace for a language learner"
)
EXAMPLE_STYLE = (
    "warm, clear, natural conversational Cebuano (Bisaya) pronunciation at a "
    "gentle learner-friendly pace"
)

# Optional spoken-text overrides if any specific word ever needs a spelling nudge.
WORD_TTS_OVERRIDES: dict[str, str] = {
    "oo": "Oh-oh",  # Clear two-beat Cebuano "yes" pronunciation
}

EXTRA_PHRASES: dict[str, str] = {
    "profile-test": "Maayong buntag! Kumusta ka?",
}


def find_ffmpeg() -> str:
    """Locate ffmpeg on PATH or via imageio-ffmpeg's bundled binary."""
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    try:
        import imageio_ffmpeg  # type: ignore[import-untyped]

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception as exc:  # noqa: BLE001
        raise SystemExit(
            "ffmpeg not found. Install imageio-ffmpeg (`pip install imageio-ffmpeg`) "
            "or install ffmpeg on your PATH."
        ) from exc


def parse_curriculum_words(ts_path: Path) -> list[dict[str, str]]:
    """Extract {id, word, exampleBisaya} entries directly from src/data/curriculum.ts."""
    source = ts_path.read_text(encoding="utf-8")
    start = source.find("export const WORDS:")
    end = source.find("export const WORDS_BY_ID:")
    block = source[start:end] if start != -1 and end != -1 else source

    pattern = re.compile(
        r'\{\s*id:\s*"([^"]+)"[\s\S]*?word:\s*"([^"]+)"[\s\S]*?exampleBisaya:\s*"([^"]+)"',
        re.MULTILINE,
    )
    return [
        {"id": m.group(1), "word": m.group(2), "exampleBisaya": m.group(3)}
        for m in pattern.finditer(block)
    ]


def convert_wav_to_mp3(
    wav_bytes: bytes, out_path: Path, ffmpeg_exe: str, bitrate: str = "48k"
) -> None:
    """Transcode 24 kHz mono WAV bytes to a compact web-ready MP3."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(wav_bytes)
        tmp_wav = Path(tmp.name)

    try:
        cmd = [
            ffmpeg_exe,
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(tmp_wav),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-codec:a",
            "libmp3lame",
            "-b:a",
            bitrate,
            str(out_path),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if res.returncode != 0:
            raise RuntimeError(f"ffmpeg failed for {out_path.name}: {res.stderr.strip()}")
        if not out_path.exists() or out_path.stat().st_size < 1000:
            raise RuntimeError(f"Generated MP3 too small: {out_path.name}")
    finally:
        tmp_wav.unlink(missing_ok=True)


def synthesize_gemini_clip(
    client: genai.Client,
    text: str,
    style: str,
    out_path: Path,
    ffmpeg_exe: str,
    model: str,
    voice: str,
    max_retries: int = 5,
) -> int:
    """Call Gemini TTS and save transcoded MP3; returns file size in bytes."""
    last_err: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            interaction = client.interactions.create(
                model=model,
                input=[
                    {
                        "type": "user_input",
                        "content": [
                            {
                                "type": "text",
                                "text": text,
                                "annotations": [
                                    {
                                        "type": "speech_metadata",
                                        "style": style,
                                    }
                                ],
                            }
                        ],
                    }
                ],
                response_format={"type": "audio"},
                generation_config={
                    "speech_config": [{"voice": voice}],
                },
            )
            audio = interaction.output_audio
            if not audio or not audio.data:
                raise RuntimeError("Empty audio response from Gemini TTS")
            wav_bytes = base64.b64decode(audio.data)
            if len(wav_bytes) < 2000:
                raise RuntimeError(f"Suspiciously short WAV ({len(wav_bytes)} bytes)")
            convert_wav_to_mp3(wav_bytes, out_path, ffmpeg_exe)
            return out_path.stat().st_size
        except Exception as err:  # noqa: BLE001
            last_err = err
            msg = str(err).lower()
            is_rate_limit = "429" in msg or "rate" in msg or "quota" in msg or "resource_exhausted" in msg
            wait_s = min(30.0, (2.5 ** attempt) if is_rate_limit else (1.5 * attempt))
            print(
                f"  [retry {attempt}/{max_retries}] {out_path.name}: {type(err).__name__} — waiting {wait_s:.1f}s",
                flush=True,
            )
            time.sleep(wait_s)

    raise RuntimeError(f"Failed generating {out_path.name} for '{text}': {last_err}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate BisayaBuddy Cebuano MP3 clips using Gemini 3.8 TTS."
    )
    parser.add_argument("--model", default=DEFAULT_MODEL, help="Gemini TTS model name")
    parser.add_argument("--voice", default=DEFAULT_VOICE, help="Gemini voice ID")
    parser.add_argument(
        "--delay",
        type=float,
        default=0.15,
        help="Delay (seconds) after each API request to stay friendly with rate limits",
    )
    parser.add_argument(
        "--workers",
        type=int,
        default=4,
        help="Concurrent TTS requests (default 4)",
    )
    parser.add_argument(
        "--force", action="store_true", help="Regenerate existing MP3 clips"
    )
    parser.add_argument(
        "--only", nargs="*", help="Only generate specific word IDs (e.g. oo ug)"
    )
    args = parser.parse_args()

    if ENV_LOCAL.exists():
        load_dotenv(ENV_LOCAL)
    if not os.environ.get("GEMINI_API_KEY"):
        raise SystemExit(
            "GEMINI_API_KEY not found. Add `GEMINI_API_KEY=...` to `.env.local` "
            "(get a free key at https://aistudio.google.com)."
        )

    ffmpeg_exe = find_ffmpeg()
    entries = parse_curriculum_words(CURRICULUM_PATH)
    if not entries:
        raise SystemExit("No vocabulary entries parsed from src/data/curriculum.ts")

    client = genai.Client(http_options={"api_version": "v1beta"})
    only_set = set(args.only) if args.only else None

    audio_map: dict[str, str] = {}
    jobs: list[tuple[str, str, str, Path]] = []

    for entry in entries:
        word_id = entry["id"]
        word_text = entry["word"]
        example_text = entry["exampleBisaya"]

        word_file = WORDS_AUDIO_DIR / f"{word_id}.mp3"
        example_file = EXAMPLES_AUDIO_DIR / f"{word_id}.mp3"

        audio_map[word_text.strip().lower()] = f"/audio/words/{word_id}.mp3"
        audio_map[example_text.strip().lower()] = f"/audio/examples/{word_id}.mp3"

        if only_set and word_id not in only_set:
            continue

        tts_word = WORD_TTS_OVERRIDES.get(word_id, word_text)
        if args.force or not word_file.exists():
            jobs.append((f"word:{word_id}", tts_word, WORD_STYLE, word_file))
        if args.force or not example_file.exists():
            jobs.append((f"example:{word_id}", example_text, EXAMPLE_STYLE, example_file))

    for slug, phrase in EXTRA_PHRASES.items():
        extra_file = EXAMPLES_AUDIO_DIR / f"{slug}.mp3"
        audio_map[phrase.strip().lower()] = f"/audio/examples/{slug}.mp3"
        if not only_set and (args.force or not extra_file.exists()):
            jobs.append((f"extra:{slug}", phrase, EXAMPLE_STYLE, extra_file))

    print(
        f"Parsed {len(entries)} words. Generating {len(jobs)} MP3 clip(s) "
        f"with {args.model} ({args.voice})...",
        flush=True,
    )

    total_jobs = len(jobs)
    done_count = 0

    def run_job(job: tuple[str, str, str, Path]) -> tuple[str, str, int]:
        label, text, style, out_path = job
        size = synthesize_gemini_clip(
            client=client,
            text=text,
            style=style,
            out_path=out_path,
            ffmpeg_exe=ffmpeg_exe,
            model=args.model,
            voice=args.voice,
        )
        if args.delay > 0:
            time.sleep(args.delay)
        return label, out_path.name, size

    workers = max(1, min(args.workers, total_jobs or 1))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(run_job, job) for job in jobs]
        for fut in as_completed(futures):
            label, fname, size = fut.result()
            done_count += 1
            print(
                f"  [{done_count}/{total_jobs}] {label} -> {fname} ({size / 1024:.1f} KB)",
                flush=True,
            )

    AUDIO_MAP_PATH.parent.mkdir(parents=True, exist_ok=True)
    AUDIO_MAP_PATH.write_text(
        json.dumps(audio_map, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    total_files = len(list(WORDS_AUDIO_DIR.glob("*.mp3"))) + len(
        list(EXAMPLES_AUDIO_DIR.glob("*.mp3"))
    )
    total_bytes = sum(
        p.stat().st_size
        for d in (WORDS_AUDIO_DIR, EXAMPLES_AUDIO_DIR)
        for p in d.glob("*.mp3")
    )

    AUDIO_META_PATH.write_text(
        json.dumps(
            {
                "provider": "Google Gemini TTS",
                "model": args.model,
                "voice": args.voice,
                "voiceLabel": (
                    "Philippine Female (fil-ph-assistant-1)"
                    if args.voice == "fil-ph-assistant-1"
                    else "Philippine Male (fil-ph-assistant-2)"
                    if args.voice == "fil-ph-assistant-2"
                    else args.voice
                ),
                "clipCount": total_files,
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )

    print(
        f"Done! {total_files} MP3 files stored ({total_bytes / 1024:.1f} KB total).",
        flush=True,
    )
    print(f"Updated {AUDIO_MAP_PATH.relative_to(ROOT)} and {AUDIO_META_PATH.relative_to(ROOT)}", flush=True)


if __name__ == "__main__":
    main()
