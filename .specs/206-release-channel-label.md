# Spec 206 — Release channel label and dev version guard

## Context

The sidebar update button advertises published production upgrades. A
development instance can have a lower version number than the latest stable
release while still tracking the development channel. Treating that version
comparison as a production upgrade offer points users at the wrong channel.

The development version workflow and post-release sync govern version drift.
The update notice uses the installed channel to decide whether the stable
release lookup applies.

## Glossary

- **Installed channel**: the channel of the running build (`dev` or `prod`),
  derived from the version string.
- **Available channel**: the channel of the advertised release.
- **Protected contexts**: the required status checks configured for `dev`.
- **Drift**: the development version is not ahead of the latest stable version.

## Requirements

### Ubiquitous

- The update notification shall state the channel of the available release.
- The update status shall expose the available channel separately from the
  installed channel.
- The details line shall keep naming the installed channel explicitly.
- The system shall provide a guard that reports when the development version is
  not ahead of the latest stable version.

### Event-driven

- When the latest stable release is newer than an installed production
  version, the notification shall label it with its production channel.
- When the guard runs and the development version is behind, it shall fail with
  an actionable message.
- When the development version is ahead, the guard shall pass without side
  effects.
- When the version-dev workflow finds the protected contexts green, it
  shall merge even if a non-required check is failing.

### State-driven

- While the installed version belongs to the development channel, the lookup
  shall return its installed version and channel with no eligible stable release.

### Unwanted behavior

- If cached release status advertises a production release to a development
  installation, the sidebar shall hide the offer.

- If the latest release is a draft, a prerelease, or an invalid tag, then the
  system shall keep hiding the notification and expose no available channel.
- If the development version is ahead of the stable release, then the guard
  shall not fail or mutate anything.

## Acceptance criteria

- [x] A development instance receives no stable release offer, including when
      a stable result is already cached. The sidebar also ignores a stale
      cross-channel offer.
- [x] An eligible production update still names the available and installed
      channels.
- [x] The update status exposes the available channel as null whenever the
      release is draft, prerelease, or an invalid tag.
- [x] The comparison tests cover the available channel for valid and invalid
      releases.
- [x] The guard fails when the development version is behind the stable
      version and passes when it is ahead.
- [x] The version-dev workflow merges a green version PR even when the merge
      state is `UNSTABLE` because of non-required checks.

## Out of scope

- Dependency upgrades for the failing advisory scans.
- Rewriting past release history.
- Changing which checks are required for `dev`.
