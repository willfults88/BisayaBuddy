"""
Generate native Cebuano (Bisaya) MP3 pronunciation clips for BisayaBuddy.

Defaults to Google Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`) via the
official `google-genai` Interactions API (v1beta), converting the returned
24 kHz WAV directly to compact MP3 files via ffmpeg (`imageio-ffmpeg` or PATH).

Progress is checkpointed after every clip in `src/data/audioMeta.json` so runs
can safely stop and resume without regenerating completed Gemini clips.

API Key (local only — NEVER commit `.env.local` to GitHub):
    GEMINI_API_KEY=... in `.env.local`

Usage:
    python scripts/generate_audio.py                     # Resume / generate missing or non-Gemini clips
    python scripts/generate_audio.py --force             # Regenerate all clips with Gemini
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
import tempfile
import time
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


class DailyQuotaExceededError(RuntimeError):
    """Raised when the Gemini API reports a daily quota limit."""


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


def voice_label_for(voice: str) -> str:
    if voice == "fil-ph-assistant-1":
        return "Philippine Female (fil-ph-assistant-1)"
    if voice == "fil-ph-assistant-2":
        return "Philippine Male (fil-ph-assistant-2)"
    return voice


def load_existing_meta() -> set[str]:
    if not AUDIO_META_PATH.exists():
        return set()
    try:
        meta = json.loads(AUDIO_META_PATH.read_text(encoding="utf-8"))
        clips = meta.get("geminiClips", [])
        return set(clips) if isinstance(clips, list) else set()
    except Exception:  # noqa: BLE001
        return set()


def write_meta(model: str, voice: str, gemini_clips: set[str]) -> None:
    total_files = len(list(WORDS_AUDIO_DIR.glob("*.mp3"))) + len(
        list(EXAMPLES_AUDIO_DIR.glob("*.mp3"))
    )
    AUDIO_META_PATH.parent.mkdir(parents=True, exist_ok=True)
    AUDIO_META_PATH.write_text(
        json.dumps(
            {
                "provider": "Google Gemini TTS",
                "model": model,
                "voice": voice,
                "voiceLabel": voice_label_for(voice),
                "clipCount": total_files,
                "geminiClips": sorted(gemini_clips),
            },
            indent=2,
            ensure_ascii=False,
        )
        + "\n",
        encoding="utf-8",
    )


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
            raw_msg = str(err)
            msg = raw_msg.lower()
            if "perday" in msg or "per_day" in msg or "requests per day" in msg:
                raise DailyQuotaExceededError(raw_msg) from err

            is_rate_limit = (
                "429" in msg
                or "rate" in msg
                or "quota" in msg
                or "resource_exhausted" in msg
            )
            wait_s = min(65.0, (18.0 * attempt) if is_rate_limit else (2.5 * attempt))
            print(
                f"  [retry {attempt}/{max_retries}] {out_path.name}: "
                f"{type(err).__name__}: {raw_msg[:180]} — waiting {wait_s:.0f}s",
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
        default=1.0,
        help="Delay (seconds) after each API request (default 1.0s)",
    )
    parser.add_argument(
        "--timeout-ms",
        type=int,
        default=30000,
        help="Per-request HTTP timeout in milliseconds (default 30000)",
    )
    parser.add_argument(
        "--force", action="store_true", help="Regenerate even already-checkpointed Gemini clips"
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

    client = genai.Client(
        http_options={
            "api_version": "v1beta",
            "timeout": args.timeout_ms,
            "retry_options": {"attempts": 1},
        }
    )
    only_set = set(args.only) if args.only else None
    gemini_clips = set() if args.force else load_existing_meta()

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
        word_key = f"words:{word_id}"
        example_key = f"examples:{word_id}"

        if args.force or not word_file.exists() or word_key not in gemini_clips:
            jobs.append((word_key, tts_word, WORD_STYLE, word_file))
        if args.force or not example_file.exists() or example_key not in gemini_clips:
            jobs.append((example_key, example_text, EXAMPLE_STYLE, example_file))

    for slug, phrase in EXTRA_PHRASES.items():
        extra_file = EXAMPLES_AUDIO_DIR / f"{slug}.mp3"
        audio_map[phrase.strip().lower()] = f"/audio/examples/{slug}.mp3"
        extra_key = f"examples:{slug}"
        if not only_set and (
            args.force or not extra_file.exists() or extra_key not in gemini_clips
        ):
            jobs.append((extra_key, phrase, EXAMPLE_STYLE, extra_file))

    # Persist audioMap up front so it's always in sync with curriculum.ts
    AUDIO_MAP_PATH.parent.mkdir(parents=True, exist_ok=True)
    AUDIO_MAP_PATH.write_text(
        json.dumps(audio_map, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    total_jobs = len(jobs)
    print(
        f"Parsed {len(entries)} words. Generating {total_jobs} MP3 clip(s) "
        f"with {args.model} ({args.voice}) [{len(gemini_clips)} already checkpointed]...",
        flush=True,
    )

    try:
        for idx, (clip_key, text, style, out_path) in enumerate(jobs, start=1):
            size = synthesize_gemini_clip(
                client=client,
                text=text,
                style=style,
                out_path=out_path,
                ffmpeg_exe=ffmpeg_exe,
                model=args.model,
                voice=args.voice,
            )
            gemini_clips.add(clip_key)
            write_meta(args.model, args.voice, gemini_clips)
            print(
                f"  [{idx}/{total_jobs}] {clip_key} -> {out_path.name} ({size / 1024:.1f} KB)",
                flush=True,
            )
            if args.delay > 0 and idx < total_jobs:
                time.sleep(args.delay)
    except DailyQuotaExceededError as exc:
        write_meta(args.model, args.voice, gemini_clips)
        remaining = total_jobs - len(
            [k for k, _, _, _ in jobs if k in gemini_clips]
        )
        print(
            f"\nDaily Gemini quota reached ({exc}). "
            f"Checkpointed {len(gemini_clips)} Gemini clips; {remaining} remaining. "
            "Re-run `python scripts/generate_audio.py` after quota resets (or pass --model gemini-3.8-flash-lite-tts).",
            flush=True,
        )
        return

    write_meta(args.model, args.voice, gemini_clips)
    total_files = len(list(WORDS_AUDIO_DIR.glob("*.mp3"))) + len(
        list(EXAMPLES_AUDIO_DIR.glob("*.mp3"))
    )
    total_bytes = sum(
        p.stat().st_size
        for d in (WORDS_AUDIO_DIR, EXAMPLES_AUDIO_DIR)
        for p in d.glob("*.mp3")
    )
    print(
        f"Done! {total_files} MP3 files stored ({total_bytes / 1024:.1f} KB total; "
        f"{len(gemini_clips)} generated with Gemini).",
        flush=True,
    )


if __name__ == "__main__":
    main()
