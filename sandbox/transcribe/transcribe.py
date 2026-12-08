"""
Transcribes an audio file with Cohere Transcribe 2 Nano and prints the words
with their times as JSON: {"text": "...", "words": [{"word", "start", "end"}]}.

The Folio sandbox runs this in place of Amazon Transcribe. MLX needs Apple
silicon. The model (about 1.7 GB) downloads to the Hugging Face cache on first
use.

    python transcribe.py audio.wav [--language en]
    python transcribe.py --download    # fetch the model ahead of time
"""

import argparse
import json
import sys

MODEL = "CohereLabs/cohere-transcribe-2.0-nano"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("audio", nargs="?")
    parser.add_argument("--language", default="en", help='a language code, or "auto"')
    parser.add_argument("--download", action="store_true", help="download the model and exit")
    args = parser.parse_args()
    if not args.audio and not args.download:
        parser.error("give an audio file, or --download")

    from mlx_audio.stt import load

    model = load(MODEL)
    if args.download:
        print(f"{MODEL} is ready.")
        return
    language = None if args.language == "auto" else args.language
    result = model.generate(
        args.audio, language=language, transcript_mode="clean", word_timestamps=True
    )
    words = [
        {"word": word["word"], "start": round(float(word["start"]), 3), "end": round(float(word["end"]), 3)}
        for segment in result.segments
        for word in segment.get("words", [])
    ]
    json.dump({"text": result.text.strip(), "words": words}, sys.stdout)


if __name__ == "__main__":
    main()
