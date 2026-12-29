"""
Generate crisp MP3 pronunciation clips for BisayaBuddy using Microsoft Edge Neural TTS
(Philippine voices: fil-PH-BlessicaNeural or fil-PH-AngeloNeural).

Usage:
    python scripts/generate_audio.py
    python scripts/generate_audio.py --voice fil-PH-AngeloNeural --force
    python scripts/generate_audio.py --only kumusta salamat

Requirements:
    pip install edge-tts
"""

from __future__ import annotations

import argparse
import asyncio
import json
import re
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CURRICULUM_PATH = ROOT / "src" / "data" / "curriculum.ts"
WORDS_AUDIO_DIR = ROOT / "public" / "audio" / "words"
EXAMPLES_AUDIO_DIR = ROOT / "public" / "audio" / "examples"
AUDIO_MAP_PATH = ROOT / "src" / "data" / "audioMap.json"

DEFAULT_VOICE = "fil-PH-BlessicaNeural"

# Optional spoken-text overrides for words where TTS reads spelling awkwardly.
# Key = word id, Value = TTS-friendly phonetic text.
WORD_TTS_OVERRIDES: dict[str, str] = {
    "oo": "oh-oh",
    "ug": "oog",
}

EXTRA_PHRASES: dict[str, str] = {
    "profile-test": "Maayong buntag! Kumusta ka?",
}


def parse_curriculum_words(ts_path: Path) -> list[dict[str, str]]:
    """Extract {id, word, exampleBisaya} entries directly from src/data/curriculum.ts."""
    source = ts_path.read_text(encoding="utf-8")
    # Narrow to WORDS array block so units/roadmap aren't scanned
    start = source.find("export const WORDS:")
    end = source.find("export const WORDS_BY_ID:")
    block = source[start:end] if start != -1 and end != -1 else source

    pattern = re.compile(
        r'\{\s*id:\s*"([^"]+)"[\s\S]*?word:\s*"([^"]+)"[\s\S]*?exampleBisaya:\s*"([^"]+)"',
        re.MULTILINE,
    )
    entries = []
    for match in pattern.finditer(block):
        word_id, word, example = match.groups()
        entries.append(
            {
                "id": word_id,
                "word": word,
                "exampleBisaya": example,
            }
        )
    return entries


async def synthesize(
    text: str,
    out_path: Path,
    voice: str,
    rate: str,
    semaphore: asyncio.Semaphore,
    retries: int = 3,
) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    async with semaphore:
        last_err: Exception | None = None
        for attempt in range(1, retries + 1):
            try:
                communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                await communicate.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 0:
                    return
                raise RuntimeError("Generated empty MP3 file")
            except Exception as err:  # noqa: BLE001
                last_err = err
                await asyncio.sleep(0.8 * attempt)
        raise RuntimeError(f"Failed to generate {out_path.name} for '{text}': {last_err}")


async def main() -> None:
    parser = argparse.ArgumentParser(description="Generate BisayaBuddy MP3 audio clips.")
    parser.add_argument("--voice", default=DEFAULT_VOICE, help="Edge TTS voice name")
    parser.add_argument("--word-rate", default="-8%", help="Rate for single words")
    parser.add_argument("--example-rate", default="-5%", help="Rate for example sentences")
    parser.add_argument("--force", action="store_true", help="Regenerate existing MP3s")
    parser.add_argument("--only", nargs="*", help="Only generate specific word IDs")
    args = parser.parse_args()

    entries = parse_curriculum_words(CURRICULUM_PATH)
    if not entries:
        raise SystemExit("No vocabulary entries parsed from curriculum.ts")

    only_set = set(args.only) if args.only else None
    semaphore = asyncio.Semaphore(4)
    tasks: list[asyncio.Task[None]] = []
    audio_map: dict[str, str] = {}

    for entry in entries:
        word_id = entry["id"]
        word_text = entry["word"]
        example_text = entry["exampleBisaya"]

        word_file = WORDS_AUDIO_DIR / f"{word_id}.mp3"
        example_file = EXAMPLES_AUDIO_DIR / f"{word_id}.mp3"

        word_url = f"/audio/words/{word_id}.mp3"
        example_url = f"/audio/examples/{word_id}.mp3"
        audio_map[word_text.strip().lower()] = word_url
        audio_map[example_text.strip().lower()] = example_url

        if only_set and word_id not in only_set:
            continue

        tts_word = WORD_TTS_OVERRIDES.get(word_id, word_text)
        if args.force or not word_file.exists():
            tasks.append(
                asyncio.create_task(
                    synthesize(tts_word, word_file, args.voice, args.word_rate, semaphore)
                )
            )
        if args.force or not example_file.exists():
            tasks.append(
                asyncio.create_task(
                    synthesize(example_text, example_file, args.voice, args.example_rate, semaphore)
                )
            )

    for slug, phrase in EXTRA_PHRASES.items():
        extra_file = EXAMPLES_AUDIO_DIR / f"{slug}.mp3"
        audio_map[phrase.strip().lower()] = f"/audio/examples/{slug}.mp3"
        if not only_set and (args.force or not extra_file.exists()):
            tasks.append(
                asyncio.create_task(
                    synthesize(phrase, extra_file, args.voice, args.example_rate, semaphore)
                )
            )

    print(
        f"Parsed {len(entries)} words. Generating {len(tasks)} MP3 clip(s) with {args.voice}..."
    )
    if tasks:
        await asyncio.gather(*tasks)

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
    print(
        f"Done! {total_files} MP3 files stored ({total_bytes / 1024:.1f} KB total)."
    )
    print(f"Updated lookup map: {AUDIO_MAP_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    asyncio.run(main())
