# Enkaust

A voice assistant for Windows that speaks and understands **Czech**. You talk to it, it opens apps and websites, clicks and types for you, dictates, reads and summarises what is on the screen, answers questions, and does small jobs such as reminders, weather and exchange rates.

The user interface, the voice commands, the code comments and the test output are all in Czech. There is no English version.

> **Status: hobby project, version 0.9.3.** It controls the mouse and keyboard of your computer. It has been used on a single computer so far. Please read [Known limitations](#known-limitations) before you install it.

## How it works

| Part | What does the job | Where it runs |
|---|---|---|
| Listening | whisper.cpp with a Whisper model, Silero VAD | your computer |
| Thinking | llama.cpp with a Qwen 3.5 model (2B, 4B or 9B) | your computer |
| Voice | Supertonic 3 (the voice is AI generated) | your computer |
| Reading and controlling windows | `ruka.exe`, a small C# helper that uses Windows UI Automation | your computer |
| App | Electron | your computer |

You can also install it without a language model. Commands, search, weather and dictation still work then.

## What leaves your computer

- Audio, transcripts and screen content are processed locally.
- When you ask it to find something, the search words go to a search engine and the pages it finds are opened in a separate hidden window where you are not signed in anywhere.
- Weather comes from MET Norway, exchange rates from the European Central Bank, and some drawings from Wikimedia Commons. These services see your IP address and the request.
- The installer downloads the models from Hugging Face and GitHub.

The author's private build can also think with Claude Code. That part is not included in this repository or in the installer.

## Install

**There is no download yet.** The installer and the packaged app are not published. For now the only way to try Enkaust is to build it from source, see below.

The project includes the source of an installer that checks your hardware, suggests a model, downloads the rest (from about 0.6 GB without a language model to about 12 GB with the largest one) and verifies the checksum of every file. It is made for 64-bit Windows, was tested only on Windows 11 and is not digitally signed.

## Build from source

You need Node.js, Git Bash and Windows with .NET Framework 4 (its C# compiler is used).

```bash
cd aplikace
npm ci
(cd ruka && bash sestav.sh)     # builds ruka.exe
node zabal.mjs verejna          # builds ../sestaveni/verejna/Enkaust-win32-x64
```

To build the installer, zip the *contents* of that folder as `sestaveni/Enkaust-aplikace.zip`, then:

```bash
cd instalator
node soupis.mjs                 # writes the list of downloads with checksums
bash sestav.sh                  # builds hotovo/Enkaust-instalator.exe
```

## Tests

```bash
for f in aplikace/testy/*.test.js; do (cd aplikace/testy && node "$(basename "$f")"); done
for f in testy/bezpecnost/*.test.cjs; do node "$f"; done
```

These only record what the assistant would do; nothing is clicked, sent or opened. The `.mjs` files in `testy/bezpecnost` drive the real app on a hidden desktop. They have fixed paths, so they need the repository in `C:\Enkaust`, a Node.js copy in `nastroje/node`, Google Chrome and, for some of them, downloaded models.

## Security

The assistant asks before it pays, buys, sends, shares, deletes, grants access or opens an unknown address. Say "stop" or hide it and it stops clicking and typing. Text on a page that pretends to be an instruction for the assistant is removed before the language model sees it.

What was tested, what was wrong and how it was fixed is in [SECURITY-LOG.md](SECURITY-LOG.md). This was the author's own testing done with an AI coding assistant, not an independent audit.

## Known limitations

- A page can still lie. False information that is not worded as an instruction cannot be recognised. The confirmation question is the second line of defence, so read it before you say yes.
- The filter works with a list of phrases, mainly Czech and English. A differently worded or foreign-language trick can get through.
- The smallest model (2B) often fails at tasks with several steps and may say "done" when it is not. Use a larger one if your computer can run it.
- Read every draft before you send it. The app removes known kinds of secrets from drafts, but not everything.
- A password spoken without the word "password" is not recognised as one.
- Malware running under the same Windows account can read what the assistant can read.
- The web reader checks an address and then loads it in two separate steps, so a server that changes its address in between could get around the check.
- Hiding the assistant stops clicking and typing, but a search that already runs in the background finishes.
- It does not ask again about sharing when you asked for the sharing yourself.
- Search uses the public web pages of search engines, which can change or block it at any time.

What was **not tested** is listed at the end of [SECURITY-LOG.md](SECURITY-LOG.md).

## Author and licence

Made by **sebbzq1-oss**.

There is no open-source licence. All rights are reserved: you may read the code here, but copying, changing, distributing or selling it needs the author's permission. You may build the app and try it on your own computer.

This applies to the author's own code. Third-party parts keep their own licences.

## Third-party parts

Licences of everything that is bundled or downloaded are in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt). Two need attention:

- **Supertonic 3** (voice) is under OpenRAIL-M. Its use restrictions (Attachment A) apply to you as a user as well, for example no impersonation of other people, and generated speech must be disclosed as machine generated.
- **DirectML** is Microsoft software with its own licence terms, distributed with the app.

Weather data: The Norwegian Meteorological Institute (MET Norway), CC BY 4.0.
