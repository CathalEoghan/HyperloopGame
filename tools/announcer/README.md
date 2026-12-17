# Station announcer recordings

The voice clips in `hyperloop-ui/public/announcer/<voice>/` are made here, offline, with
[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) through
[kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx).

1. `pip install kokoro-onnx soundfile numpy librosa pyloudnorm` (and have ffmpeg)
2. Put `kokoro-v1.0.onnx` and `voices-v1.0.bin` (kokoro-onnx's releases page) in `models/`
3. `python record.py` records every clip for every voice into `raw/` (skipping any already there)
4. `python pack.py emma george nova liam` loudness-matches them and writes the MP3s into the game
5. Bump `CLIP_VERSION` in `hyperloop-ui/src/utils/announcer.js` so browsers fetch the new ones

A new city is picked up from `cityCoordinates.js` automatically. Listen to it: if a voice gets it wrong, add its
pronunciation to `FIXES` in `script.py` (British and American, or one for both), delete its WAVs from `raw/` and
record again. `npm test` checks every city, phrase, number, letter and wish has a clip in every voice.

Each piece (a city, an hour, a minute, a gate, "service to"...) is cut out of a whole sentence the voice says, found by
lining the sentence up with the pieces said on their own, so it keeps the pitch and pace it has mid-sentence and the joins
in the game don't jump. A cut that comes out much shorter or longer than the piece said alone is logged in
`raw/<voice>.log` and the piece said alone is used instead. Delays, "and N other destinations" and the greetings are
whole sentences of their own.

Each city is recorded with the word before it, and cut where that word starts, so nothing of "to" is left on the
front of the city: `to-` "to Helsinki." (from "Final call for passengers travelling to Helsinki."). Lists use `lt-`
"to Helsinki," (from "...travelling to Helsinki, Tokyo, and Paris."), `lm-` "Helsinki," (from "...to Lagos, Helsinki,
Tokyo, and Paris.") and `la-` "and Helsinki." (from "...to Lagos, Beirut, and Helsinki."): each is cut where a "t" or a
pause leaves a clean gap, so no piece carries the start or end of its neighbour.

Clips are recorded dry, with no echo: the game adds the PA speaker, the hall, the chime and the crowd as it plays.
