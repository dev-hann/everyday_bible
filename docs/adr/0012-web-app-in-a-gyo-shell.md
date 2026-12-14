# ADR-0012: A web app in a gyo WebView shell

- Status: Accepted
- Date: 2026-12-14

## Context

Until this date the app was a Flutter app (its last version is the tag `v3.3.1`).
It worked, and it was small (about 4.7k lines of Dart), but each change to it
cost a release: an APK of about 44 MB, built, signed and installed by every
reader by hand, since the app is not in a store.

The owner's other app, keek-news, had moved the other way: a web app (React,
TypeScript) shown by a thin Android WebView shell built with the owner's own
framework, gyo. There a change to the app is a deploy: every installed app
loads it at its next launch, and the APK is rebuilt only when the shell or a
plugin changes. The same was wanted here.

What stood against it, in this app:

- **Offline reading.** The Bible was bundled with the app (ADR-0002), and the
  app opened with no network. A web app is served.
- **Audio in the background.** The meditation of a day was played by
  `just_audio`. A page's own audio element is stopped with the app once
  Android counts it as cached.
- **Three things outside the WebView**: the Quiet Time API, the releases of
  the app on GitHub, and the installer of an APK.

## Decision

Rewrite the app as a web app in `web/` (React 19, Vite, TypeScript, Tailwind 4,
shadcn/ui), shown by a gyo shell in `shell/`, and remove the Flutter app. The
layered shape stays (ADR-0001): `view → provider → use_case → repo → data`,
with a `StateNotifier` where a bloc was and a `Result` where an `Either` was.

- **Offline: a service worker.** The built app and the Bible are kept as a
  precache (`vite-plugin-pwa`). The first visit needs a network; from then on
  the app and the Bible open with none. The Bible is the file the Flutter app
  bundled, byte for byte, served with the web app.
- **Audio: a gyo plugin.** `@gyo-community/audio` has a Media3 player in a
  `MediaSessionService` do the playing, so the meditation goes on behind
  another app and with the screen off, and follows the system's media
  controls. The page gives the orders and is told the state.
- **Outside the WebView: the relay and the plugins of gyo.** The Quiet Time
  API and the GitHub API are asked through `@gyo-community/http`; the update
  of the app uses `@gyo-community/device-info` and `@gyo-community/app-launcher`
  (ADR-0011, as keek-news wrote it).
- **The same identity.** Package `com.example.everyday_bible`, the same signing
  key, version 4.0.0 (`versionCode` 40000): the Flutter app's own updater
  offers it, and it installs over the Flutter app.
- **Android only.** iOS is not built: gyo's plugins have no Swift yet. The
  page reaches the device only through plugin packages and gives way where
  one is missing, so iOS stays an add-on of the shell and the plugins and
  needs nothing of the page.
- **The AI chat is not carried over.** On hold by the owner's decision: it
  comes back when a way is chosen for a web app to reach Gemini (ADR-0008
  stays the record of the Flutter way).
- **What the Flutter app stored is not moved over.** The web app keeps the
  reader's choices in the storage of its page and starts empty: no memo, no
  chat, no setting of the Flutter app is read. The memo screen was not
  reachable in the Flutter app.
- **Deployed on Cloudflare**, a static site under a Worker that runs no code;
  a changeset with every change to what ships, as keek-news does.

## Consequences

- (+) A change to the app is a deploy, and reaches every reader at the next
  launch. The APK is 3 MB, and is rebuilt only for the shell and the plugins.
- (+) The text is the page's: selected, copied, found, and scaled by the
  reader's text size, with the system's fonts and screen reader.
- (+) The owner's two apps share a stack, a design system and a shell.
- (−) The first visit needs a network, and a launch with none depends on the
  service worker having kept everything ([ARCHITECTURE.md](../ARCHITECTURE.md),
  The App Without a Network). The Quiet Time and the meditation audio are
  asked for live, as they always were.
- (−) What the Flutter app kept on a device stays there, unread.
- (−) The AI chat is gone until it is decided how a web app reaches Gemini.
- (−) `@gyo-community/audio` is not on npm yet: the app carries a packed copy
  (`web/vendor/audio/`) until it is.
- This supersedes ADR-0002 (bundled Bible), 0004 (drift), 0005 (fpdart), 0006
  (very_good_analysis), 0007 (the test foundation), 0009 (forui) and 0010 (the
  release pipeline as it was); it amends ADR-0001 (the layers stay, a
  `StateNotifier` for a bloc), 0003 (Android only, for now) and 0011 (the
  update, over the plugins of gyo).
