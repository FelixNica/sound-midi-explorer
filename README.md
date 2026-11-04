SOUND & PATTERN STUDIO — PORTABLE SOURCE EDITION

Complete editable source, live audio engine, MIDI parser, local server, MCP
adapter, launcher, configuration, documentation and an isolated smoke test.
No audio recordings, MIDI library, analysis cache, personal selections,
browser profiles, extension credentials, or Node runtime are included.
The built-in single C3 note is generated from code; no MIDI files are bundled.

QUICK START
1. Extract the whole ZIP to a writable folder.
2. Install Node.js if `node --version` does not work in a terminal.
   Only built-in Node modules are used. No npm install or build step is needed.
3. Put your own audio in samples/ and .mid/.midi files in midi/ (subfolders OK).
   Or edit config.json to reference existing library folders.
   Example Windows JSON path: "sampleRoot": "D:/Music/Samples"
   Paths may be absolute or relative to the app folder.
4. Windows: double-click Launch.cmd. It prefers Chrome when installed.
   Any platform: run `node server.cjs` from this folder in a terminal, then
   open http://127.0.0.1:42741/ in Chrome.
5. Select a sound and MIDI, then use the top Play control. Single note plays
   the full sample; Loop off triggers once, Loop on repeats. Space saves the
   combination in the history at the bottom.

The default libraries are empty apart from the code-generated single note.
Files are read in place. MIDI is indexed when the server starts. After changing
config or adding library files, restart the server and refresh Chrome.
For easy server lifecycle control, run node server.cjs in a terminal rather
than the hidden launcher; Ctrl+C stops that terminal's server.
Port 42741 separates this portable copy from the original studio on 42731.

SAVED DATA
selection-state.json is created beside server.cjs when selections are saved.
It contains favorites, saved pairs and settings, not audio. Back it up to keep
your finds. When moving library roots, keep relative filenames and subfolder
names unchanged so saved pairs still resolve. The app folder must be writable.
Extract the archive before launching; do not run it from inside the ZIP.

CONFIGURATION
config.json: sampleRoot, midiRoot, port.
Environment overrides: SAMPLE_ROOT, MIDI_ROOT, PORT.
After changing the port, update STUDIO_URL in your MCP client too.
The server binds only to 127.0.0.1. Each machine runs its own local instance.

FORMATS AND LIMITS
Audio decoding depends on the browser and encoding. Common WAV, MP3, FLAC,
M4A and OGG files are supported by the app's scanner.
MIDI: standard formats 0 and 1 with musical tick timing. Format 2, SMPTE,
malformed files and MIDI files over 16 MB are skipped with a log message.
Playback uses notes/parts; pedal, pitch bend, program changes and automation
are not reproduced. This is a selection tool, not a complete MIDI instrument.
Waveforms: up to 24 MB. Decoded MIDI sample playback: up to 80 MB.
Each triggered voice is capped at 30 seconds. There is no WAV export.

MCP AND TESTING
MCP-SETUP.txt explains connection, named controls and live audio testing.
studio-mcp.cjs is the actual MCP adapter source. The configuration example
is a template; extracting this ZIP does not install it in an AI client.
Run `node smoke-test.cjs` or `npm test` for isolated automated checks.
Those tests generate temporary fixtures; they do not use your library.
SOURCE-MAP.txt explains the source files. Studio-Guide.txt covers the workflow.
