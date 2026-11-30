"""Prepare the supplied voiceover and render the original score and effect cues."""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np

project = Path(__file__).resolve().parent
studio = project.parents[1]
audio = project / "audio"
timing = json.loads((project / "timeline.json").read_text())
native_timing = json.loads((audio / "voice.words.json").read_text())
tempo = timing["tempo"]
duration = timing["duration"]

sys.path.insert(0, str(studio / "engine/audio"))
import mix
from dsp import SR, bp, fades, ns


def ceramic_touch(random):
    t = np.arange(ns(.29)) / SR
    ring = sum(
        gain * np.exp(-t * decay) * np.sin(2 * np.pi * freq * t)
        for freq, gain, decay in [(1080, .35, 38), (2640, .20, 33), (4050, .115, 48)]
    )
    transient = random.standard_normal(len(t)) * np.exp(-t * 265) * .072
    return fades(ring + transient, .001, .04)


def microwave_motor(duration, random):
    t = np.arange(ns(duration)) / SR
    buzz = sum(
        gain * np.sin(2 * np.pi * frequency * t + random.uniform(-np.pi, np.pi))
        for frequency, gain in [(60, .2), (120, .25), (180, .105), (240, .065), (360, .033)]
    )
    flutter = 0.88 + 0.12 * np.sin(2 * np.pi * 8.1 * t)
    return fades(buzz * flutter, .18, .45)


def sizzle_pop(random, duration=.087):
    t = np.arange(ns(duration)) / SR
    a = bp(random.standard_normal(len(t)), 1250, 7300) * np.exp(-t * 118)
    b = bp(random.standard_normal(len(t)), 380, 2100) * np.exp(-t * 67)
    return fades(a * .58 + b * .44, .0011, .013)


def cheese_sizzle(random, duration=1.21):
    t = np.arange(ns(duration)) / SR
    air = bp(random.standard_normal(len(t)), 1200, 8500)
    flutter = .48 + .27 * np.sin(t * 67) + .18 * np.sin(t * 119)
    x = air * flutter * (.08 + .32 * t / duration)
    count = 36
    for i in range(count):
        start = ns((duration - .03) * (i + random.uniform(.05, .95)) / count)
        pop = sizzle_pop(random, random.uniform(.018, .054)) * random.uniform(.12, .58)
        n = min(len(pop), len(x) - start)
        x[start:start + n] += pop[:n]
    return fades(x, .12, .19)


mix.L.SOUNDS["ceramic_touch"] = (ceramic_touch, -8, "event")
mix.L.SOUNDS["microwave_motor"] = (microwave_motor, -29, "bed")
mix.L.SOUNDS["cheese_sizzle"] = (cheese_sizzle, -6, "event")
mix.L.SOUNDS["sizzle_pop"] = (sizzle_pop, -4, "event")

subprocess.run(
    ["ffmpeg", "-v", "error", "-y", "-i", str(audio / "voiceover.mp3"),
     "-af", f"atempo={tempo}", "-ar", "48000", "-c:a", "pcm_s24le", str(audio / "vo.wav")],
    check=True,
)
words = [
    {**word, "s": round(word["s"] / tempo, 3), "e": round(word["e"] / tempo, 3)}
    for word in native_timing
]
(audio / "vo.words.json").write_text(json.dumps(words, indent=2) + "\n")

def shot_start(shot):
    return round(timing["shots"][shot - 1][0] / tempo * 30) / 30


def cue(shot, delay, name, gain=0, pan=0, **options):
    return {"t": round(shot_start(shot) + delay, 3), "name": name, "gain": gain, "pan": pan, "args": options}

cues = {
    "dur": duration,
    "events": [
        cue(1, .10, "whoosh", -4, -.16, dur=1.18),
        cue(1, 1.23, "ceramic_touch", -2, -.09),
        cue(1, 1.87, "car_door", -3, -.12),
        cue(1, 1.96, "camera_beep", -3, .17, n=1, f=1470.0),
        cue(2, .14, "whoosh", -2, .30, dur=.49),
        cue(2, .55, "rewind", -9, .20, dur=.37),
        cue(3, .1, "whoosh", -4, -.35, dur=.47),
        cue(3, 1.12, "pop", -4, .26),
        cue(3, 2.22, "pop", -7, -.21),
        cue(4, .17, "rewind", -7, 0, dur=.60),
        cue(4, .79, "ding", -7),
        cue(5, .15, "whoosh", -1, .25, dur=.69),
        cue(5, 1.54, "pop", -3, -.22),
        cue(6, .25, "pop", -3, -.45),
        cue(6, .67, "pop", -4, .36),
        cue(6, 1.10, "pop", -5, -.27),
        cue(7, .12, "whoosh", -2, 0, dur=.60),
        cue(7, 1.00, "whoosh_soft", -1, .20),
        cue(8, .26, "whoosh_soft", 1, -.19),
        cue(8, .93, "whoosh_soft", 1, .19),
        cue(9, .32, "pop", -2),
        cue(9, .64, "pop", -6, -.35),
        cue(9, .96, "pop", -6, .35),
        cue(10, .25, "cheese_sizzle", 2, duration=1.10),
        cue(10, .39, "sizzle_pop", 0, -.26),
        cue(10, .62, "sizzle_pop", -1, .13),
        cue(10, .82, "sizzle_pop", 1, -.18),
        cue(10, 1.07, "sizzle_pop", 0, .28),
        cue(11, .26, "camera_beep", -3, -.29, n=2, f=1160.0),
        cue(12, .13, "whoosh_soft", 2),
        cue(13, .14, "whoosh", -5, .25, dur=.71),
        cue(14, .20, "whoosh", -4, 0, dur=.85),
        cue(15, .55, "glass_tinkle", -7),
        cue(15, 1.77, "ding", -3),
    ],
    "beds": [
        {"t0": 0, "t1": shot_start(2), "kind": "room", "gain": -4},
        {"t0": shot_start(2) + .03, "t1": shot_start(7) - .13, "kind": "microwave_motor", "gain": -5},
    ],
    "music": {
        "bpm": 111, "seed": 229, "gain": -11,
        "acts": [
            {"t0": 0, "t1": shot_start(7), "mood": "day"},
            {"t0": shot_start(7), "t1": shot_start(11), "mood": "night"},
            {"t0": shot_start(11), "t1": duration, "mood": "day"},
        ],
    },
}
(audio / "cues.json").write_text(json.dumps(cues, indent=2) + "\n")
mix.main(str(project))
