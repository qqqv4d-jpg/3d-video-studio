# How does a microwave work?

A 35-second vertical short synchronized to the supplied voiceover. The 15 shots are defined in `timeline.json` using the narration's original timestamps. The tempo in that file applies to both the cut times and the voiceover. The updated recording plays at 1.044× speed with its pitch preserved.

## Render

From the repository root with the studio's Node and Python dependencies installed:

```sh
kit/.venv/bin/python projects/microwave/prepare_audio.py
node engine/film.mjs render projects/microwave projects/microwave/picture.mp4 0 35
python3 projects/microwave/background_grade.py > /tmp/microwave-sky.cube
ffmpeg -i projects/microwave/picture.mp4 -i projects/microwave/audio/mix.wav \
  -vf "format=rgb24,lut3d=/tmp/microwave-sky.cube,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -crf 15 -preset veryfast \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 256k -movflags +faststart projects/microwave/How-a-Microwave-Works.mp4
```

The picture is rendered natively at 1080 × 1920 and 30 fps. Blue field traces, moving electrons and molecules, and false-color thermal sections are schematic views.
