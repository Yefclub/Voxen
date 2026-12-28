# Spec 235 — Multimodal OpenRouter roles

## Context

The owner requested Meta Muse Ember 1.1 as the OpenRouter default across Voxen
roles and a reviewed choice of other models with the same input modalities.
The existing per-user fallback chains, capture boundaries and separate assistant
permissions from specs 220, 221, 223 and 228 remain in effect.

## Requirements

### Ubiquitous

- Voxen shall accept only reviewed provider, model and role combinations and
  deny provider data collection on every OpenRouter generation and transcription.
- The provider settings and documentation shall distinguish advertised text,
  image, audio, video and PDF input with text output from the content Voxen
  sends for each role. The settings shall support English and Brazilian Portuguese.
- Capture shall keep using extracted text, images, sampled video frames and
  prepared audio chunks, without forwarding source URLs or raw video or PDF
  files as model attachments or granting tools to captured content.

### Event-driven

- When a user's OpenRouter key first becomes valid, Voxen shall fill only
  empty fast, standard, vision and transcription chains with Muse Ember 1.1.
- When OpenRouter handles interpretation, vision or the assistant, Voxen
  shall require support for the requested parameters, honor the model's
  minimum reasoning effort and preserve structured output, inline images and
  permitted assistant tools as applicable.
- When a multimodal model transcribes speech, Voxen shall submit one prepared
  MP3 or WAV chunk at a time as chat audio and return the original-language
  transcript in chronological order without generated timestamps.

### State-driven

- While existing chains are configured, Voxen shall preserve their order,
  reasoning settings, direct Gemini selections and dedicated STT options.
- While transcribing with chat audio, Voxen shall enforce the existing entry
  timeout, a 16 MiB audio limit per chunk, a 16,384 token output budget and
  a 256 KiB response limit. Costs shall be unknown without reliable usage.
- While any charge is unknown, the capture job, document and Markdown shall
  show an unknown total, including after fallback, retry or artifact reuse.
  Retry accounting shall retain known failed spend separately.

### Optional

- Where a dedicated OpenRouter transcription model is selected, Voxen shall
  use its supported response format and retain only supplied segment timings.

### Unwanted behavior

- If a chat transcription is truncated, refused, malformed or exceeds a
  limit, then Voxen shall discard that entry's partial text and try the next
  configured model for the entire recording. Caller cancellation shall stop
  the chain. Errors shall not disclose keys, transcripts or audio.

## Acceptance criteria

- [x] First activation, rotation, existing mixed chains, Gemini defaults,
      dedicated models and rejection of arbitrary IDs are covered.
- [x] Mock HTTP verifies structured JSON, image bytes, assistant tools,
      reasoning minima and strict routing without a real provider key.
- [x] Mock HTTP distinguishes chat audio, Whisper and GPT Transcribe, and
      covers silence, chunk ordering, limits, cancellation, failure, cost
      reporting and whole-recording fallback without invented timings.
- [x] Mixed timed and untimed chunks preserve segment-only speech. Excess
      completion tokens trigger fallback with reported charges retained.
- [x] Capture tests verify unknown totals and retained failed spend across
      successful and failed fallbacks, artifact reuse and retries.
- [x] Both locales explain the supported inputs, actual capture path and
      transcription limitations, with usable mobile and desktop selectors.

## Out of scope

Automatic model discovery, migrating existing settings, new capture formats,
new tools, key management changes, paid requests and deployment changes.

## Risks

Provider capabilities, routing availability and prices may change. Review
the [model catalog](https://openrouter.ai/api/v1/models) and
[transcription formats](https://openrouter.ai/api/v1/audio/transcriptions/models)
before extending the list. Generative transcription may omit or mishear speech.
