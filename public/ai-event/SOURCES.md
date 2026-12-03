# Event recording case provenance

## Recording

- File: `dog-bark-esc50-1-100032-A-0.wav`
- Source dataset: [ESC-50](https://github.com/karolpiczak/ESC-50), commit `33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6`, file [`audio/1-100032-A-0.wav`](https://github.com/karolpiczak/ESC-50/blob/33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6/audio/1-100032-A-0.wav)
- Dataset metadata marks this item as `dog`, `esc10=True`. The ESC-10 subset is distributed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- Clip-level source attribution from the dataset license: `rose_bark.wav` by [nfrae on Freesound](https://freesound.org/people/nfrae/sounds/100032/), marked CC0 in the ESC-50 attribution list.
- Format: 44.1 kHz, mono, signed 16-bit PCM, 5.000 s.
- SHA-256: `f40a849a2375c8c63312a73dd2dd6c74007301fcc21b4be2ece29a642831e3d8`

## Offline classifier output

- Classifier: [YAMNet](https://www.tensorflow.org/hub/tutorials/yamnet), the float32 TFLite model served by [Google MediaPipe](https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/latest/yamnet.tflite).
- Model SHA-256: `4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf`
- Input: mono PCM resampled to 16 kHz; 15,600 samples per 0.975 s window; 0.4875 s hop.
- Displayed class: AudioSet `Bark`, class index 70. The AudioSet class ontology is [CC BY-SA 4.0](https://research.google.com/audioset/dataset.html); the YAMNet model is distributed under the model's Apache 2.0 terms.
- `dog-bark-analysis.json` contains the actual YAMNet output for each aligned window. It is not a synthetic score preset and the web page does not run or download model weights.
- The `[2.23, 2.56)` s annotation is a manual time annotation made for this teaching case from the checked-in recording. It is not an ESC-50 frame-level ground-truth annotation. Model windows are shown separately so their coarser timing is visible.

## Reproduction

Install `numpy`, `scipy`, and `tflite-runtime`, download the pinned model and class map, verify the model hash above, then run:

```sh
python scripts/reproduce-event-recording.py \
  --audio public/ai-event/dog-bark-esc50-1-100032-A-0.wav \
  --model /path/to/yamnet.tflite \
  --labels /path/to/yamnet_class_map.csv \
  --output public/ai-event/dog-bark-analysis.json
```

Use `--check` instead of writing to verify the checked-in JSON byte-for-byte. The script's constants pin the class index, window/hop, model URL and model hash.
