#!/usr/bin/env python3
"""Generate offline 48kbps mono Neural TTS MP3 clips from scripts/hero-tts-script.ko.json."""

from __future__ import annotations

import asyncio
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import edge_tts

VOICE = "ko-KR-InJoonNeural"
RATE = "+4%"
BITRATE = "48k"
SAMPLE_RATE = "24000"


def load_clips(script_path: Path) -> list[tuple[str, str]]:
    entries = json.loads(script_path.read_text(encoding="utf-8"))
    return [(item["id"], item["speech"]) for item in entries]


def probe_duration_ms(path: Path) -> int:
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        return 0
    proc = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return int(round(float(proc.stdout.strip()) * 1000))


async def synthesize_one(clip_id: str, text: str, out_dir: Path, tmp_dir: Path) -> dict[str, int | str]:
    raw_mp3 = tmp_dir / f"{clip_id}.raw.mp3"
    final_mp3 = out_dir / f"{clip_id}.mp3"

    communicate = edge_tts.Communicate(text=text, voice=VOICE, rate=RATE)
    await communicate.save(str(raw_mp3))

    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(raw_mp3),
                "-ac",
                "1",
                "-ar",
                SAMPLE_RATE,
                "-b:a",
                BITRATE,
                "-map_metadata",
                "-1",
                str(final_mp3),
            ],
            check=True,
            capture_output=True,
        )
    else:
        shutil.copyfile(raw_mp3, final_mp3)

    return {
        "id": clip_id,
        "bytes": final_mp3.stat().st_size,
        "durationMs": probe_duration_ms(final_mp3),
    }


async def main() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    script_path = repo_root / "scripts" / "hero-tts-script.ko.json"
    out_dir = repo_root / "site" / "assets" / "audio" / "hero" / "ko"
    out_dir.mkdir(parents=True, exist_ok=True)

    clips = load_clips(script_path)
    results: list[dict[str, int | str]] = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for clip_id, text in clips:
            info = await synthesize_one(clip_id, text, out_dir, tmp_dir)
            results.append(info)

    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
