# Spec 234 — Bounded AI capture and diagnostics

## Context

Long text and vision calls, nested retries and one occupied capture slot can delay
unrelated submissions. This amends the single-slot and retry budgets in specs
220 and 221. Existing user model choices, permissions and publication guarantees
remain in effect.

## Requirements

### Ubiquitous

- The system shall preserve workspace isolation, lease fencing, cancellation,
  source evidence, failed-attempt accounting and ordered model fallback.
- The system shall record provider, catalog model, role, elapsed milliseconds,
  attempt position, outcome, error category and available HTTP status for
  structured generation attempts, assistant streams and speech chunks. Diagnostics shall exclude
  credentials, prompts, source content, generated content and upstream messages.

### Event-driven

- When independent capture jobs become ready, each web process shall fill up
  to two available slots in queue order and reuse a free slot while another
  job is still running. Overlapping wakeups shall respect the same bound.
- When a capture retries automatically, it shall use at most two total job
  attempts and preserve reusable intermediate work.
- From the first claim until publication begins, capture processing shall have
  one 60-minute upper bound including automatic retries and recovery of an
  expired lease. Once extraction identifies a short, single-section source
  without audio or video, the limit shall narrow to five minutes from that
  same claim. Time spent waiting for the initial claim is excluded. A manual
  retry starts a new budget. Exhaustion shall be terminal for automatic retries.

### State-driven

- While generating structured content, each model shall share one time budget
  across output validation retries, without additional SDK transport retries.
  Each model gets at most 60 seconds for text or 20 seconds for vision.
  A structured request, including fallbacks, shall take at most 120 seconds for
  text or 40 seconds for vision. Earlier caller deadlines take precedence.
- While processing long sources or speech, the system shall preserve complete
  section processing and dedicated speech limits.
- While the assistant is streaming, it shall allow at most 60 seconds per step
  and preserve tool-effect and partial-output safeguards on interruption.

### Unwanted behavior

- If optional vision exceeds the budget or fails, the system shall publish with
  a warning where usable source evidence remains and reject empty captures.
- If a provider stalls, reports an error or returns invalid output, the system
  shall respect remaining time and cancellation before any subsequent attempt.
  If a compatible fallback succeeds, its model shall be attributed correctly.
- If provider DNS or transport fails transiently, automatic recovery shall use
  bounded retries. After a restart, the capture consumer shall allow external
  connectivity to recover before contacting external sources, without blocking the web app.
- If a media source rejects a range with HTTP 416, the worker shall recover
  with at most one fresh download where possible, preserve isolation, timeout
  and size limits, and classify a persistent refusal instead of returning UNKNOWN.

## Acceptance criteria

- [x] A recovered or requeued capture cannot reset its deadline. Media and
      long documents retain the full window. A manual retry starts afresh.
- [x] Two simultaneous captures, a new arrival during a slow capture, repeated
      wakeups, and a third queued job demonstrate bounded work and progress.
- [x] Expiry, schema retry, cancellation, provider fallback and cost tests
      exercise the reduced limits. A second transient job failure is terminal.
- [x] Successful and failed generation and speech operations emit bounded,
      content-free diagnostics, including timeouts and upstream HTTP failures.
- [x] Optional vision failure, long sources, and existing model settings remain covered.
- [x] An interrupted assistant stream never completes as a successful empty reply.
- [x] Worker tests cover rejected ranges and the bounded fallback.

## Scope and risks

Reducing deadlines can increase partial captures during provider incidents.
Speech, extraction, and long-source synthesis retain separate overall limits.
The changes do not modify user chains, migrate data, or enable another provider.
Host network recovery is an operational adjustment outside the application.
