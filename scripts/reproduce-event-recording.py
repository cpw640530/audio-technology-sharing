#!/usr/bin/env python3
"""Reproduce the checked-in YAMNet scores for the event-recording case.

Dependencies: numpy, scipy, tflite-runtime.

Example:
  python scripts/reproduce-event-recording.py \
    --audio public/ai-event/dog-bark-esc50-1-100032-A-0.wav \
    --model /path/to/yamnet.tflite \
    --labels /path/to/yamnet_class_map.csv \
    --output public/ai-event/dog-bark-analysis.json

The model is deliberately not bundled with the site. Use the pinned
MediaPipe/YAMNet URL in public/ai-event/SOURCES.md and verify its SHA-256.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import wave
from pathlib import Path

import numpy as np
from scipy.signal import resample_poly
from tflite_runtime.interpreter import Interpreter


MODEL_SHA256 = "4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf"
MODEL_URL = "https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/latest/yamnet.tflite"
LABEL_INDEX = 70
LABEL_NAME = "Bark"
INPUT_SAMPLE_RATE = 16000
WINDOW_SECONDS = 0.975
HOP_SECONDS = 0.4875
WAVEFORM_BINS = 200


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def read_wav(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as source:
        if source.getnchannels() != 1 or source.getsampwidth() != 2:
            raise ValueError("The case recording must be mono, 16-bit PCM WAV")
        sample_rate = source.getframerate()
        samples = np.frombuffer(source.readframes(source.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    return samples, sample_rate


def read_labels(path: Path) -> list[str]:
    with path.open(newline="", encoding="utf-8") as source:
        rows = list(csv.reader(source))
    if not rows or rows[0] != ["index", "mid", "display_name"]:
        raise ValueError("Expected the YAMNet class-map CSV header")
    return [row[2] for row in rows[1:]]


def waveform_envelope(samples: np.ndarray) -> list[dict[str, float]]:
    peak = max(float(np.max(np.abs(samples))), 1e-12)
    bins: list[dict[str, float]] = []
    for index in range(WAVEFORM_BINS):
        start = index * len(samples) // WAVEFORM_BINS
        end = max(start + 1, (index + 1) * len(samples) // WAVEFORM_BINS)
        chunk = samples[start:end] / peak
        bins.append({"min": round(float(np.min(chunk)), 6), "max": round(float(np.max(chunk)), 6)})
    return bins


def run_model(samples: np.ndarray, sample_rate: int, model_path: Path, labels_path: Path) -> list[dict[str, float]]:
    labels = read_labels(labels_path)
    if LABEL_INDEX >= len(labels) or labels[LABEL_INDEX] != LABEL_NAME:
        raise ValueError(f"Expected YAMNet label {LABEL_NAME!r} at index {LABEL_INDEX}")
    if sample_rate != INPUT_SAMPLE_RATE:
        samples = resample_poly(samples, INPUT_SAMPLE_RATE, sample_rate).astype(np.float32)

    interpreter = Interpreter(model_path=str(model_path))
    interpreter.allocate_tensors()
    input_detail = interpreter.get_input_details()[0]
    output_detail = interpreter.get_output_details()[0]
    window_samples = int(input_detail["shape"][0])
    hop_samples = round(HOP_SECONDS * INPUT_SAMPLE_RATE)
    if window_samples != round(WINDOW_SECONDS * INPUT_SAMPLE_RATE):
        raise ValueError(f"Unexpected YAMNet input length: {window_samples}")

    frames: list[dict[str, float]] = []
    for start in range(0, max(0, len(samples) - window_samples + 1), hop_samples):
        window = samples[start : start + window_samples].astype(np.float32)
        interpreter.set_tensor(input_detail["index"], window)
        interpreter.invoke()
        score = float(interpreter.get_tensor(output_detail["index"])[0, LABEL_INDEX])
        frames.append({
            "startSeconds": round(start / INPUT_SAMPLE_RATE, 6),
            "endSeconds": round((start + window_samples) / INPUT_SAMPLE_RATE, 6),
            "score": round(score, 7),
        })
    return frames


def build_analysis(audio_path: Path, model_path: Path, labels_path: Path) -> dict[str, object]:
    samples, sample_rate = read_wav(audio_path)
    frames = run_model(samples, sample_rate, model_path, labels_path)
    return {
        "schemaVersion": 1,
        "recording": {
            "file": audio_path.name,
            "sampleRate": sample_rate,
            "channels": 1,
            "durationSeconds": round(len(samples) / sample_rate, 6),
            "sha256": sha256(audio_path),
        },
        "classifier": {
            "name": "YAMNet",
            "label": LABEL_NAME,
            "labelIndex": LABEL_INDEX,
            "inputSampleRate": INPUT_SAMPLE_RATE,
            "windowSeconds": WINDOW_SECONDS,
            "hopSeconds": HOP_SECONDS,
            "modelUrl": MODEL_URL,
            "modelSha256": MODEL_SHA256,
        },
        "frames": frames,
        "annotations": [
            {
                "id": "dog-bark",
                "label": "Dog bark",
                "startSeconds": 2.23,
                "endSeconds": 2.56,
                "kind": "manual",
            }
        ],
        "waveformEnvelope": waveform_envelope(samples),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--audio", type=Path, required=True)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--labels", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--check", action="store_true", help="compare generated JSON without writing it")
    args = parser.parse_args()

    actual_model_sha256 = sha256(args.model)
    if actual_model_sha256 != MODEL_SHA256:
        raise SystemExit(f"Unexpected model SHA-256: {actual_model_sha256}")
    analysis = build_analysis(args.audio, args.model, args.labels)
    encoded = json.dumps(analysis, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        expected = args.output.read_text(encoding="utf-8")
        if expected != encoded:
            raise SystemExit(f"{args.output} does not match the reproducible output")
        print(f"verified {args.output}")
        return
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(encoded, encoding="utf-8")
    print(f"wrote {args.output} ({len(analysis['frames'])} frames)")


if __name__ == "__main__":
    main()
