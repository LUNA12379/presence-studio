# Extension 1.4.1 / desktop 2.9.1 verification

- 91 Node tests passed, including an isolated HTTP pairing session using the packaged worker source with a simulated browser API, stale-code and restart cases, media state isolation, popup guidance and Discord reconnection.
- The native WebView2 verifier passed both languages, startup preferences, troubleshooting, diagnostics filtering, sharing confirmation, rapid preset changes, independent images and installation controls against an isolated local bridge.
- The existing Edge store extension 1.4.0 reconnected to the updated Windows app without pairing again. Discord desktop also reconnected. This verifies compatibility while the browser rollout is pending. Web Store 1.4.1 installation and remote profile visibility have not been verified here.
- Manifest changes are limited to the version number. No additional permissions or hosts are requested.

### Release checks on December 22, 2026 (Asia/Seoul)

- The [2.9.1 release](https://github.com/LUNA12379/presence-studio-releases/releases/tag/v2.9.1) was built from [the tagged source](https://github.com/LUNA12379/presence-studio/tree/v2.9.1). The isolated installer passed install, upgrade, rollback, uninstall, language and data-preservation checks. The installer payload and source ZIP matched their digests and passed the local private-value scan.
- The updater running as 2.9.0 found and verified the published installer without credentials. The 2.9.1 check reported current. The matching source ZIP downloaded and verified, and the previous installer digest was unchanged.
- All 18 files of the store ZIP matched their source files. The submitted ZIP has SHA-256 `fe5c5a5ebac2b8bdca103a7b3186c240e962a1dfd12b1a5164a86fbe41f742a4`. The dashboard identified draft 1.4.1 and published 1.4.0 separately. Google confirmed submission with automatic publishing after approval.

## Extension 1.4.0 / desktop 2.9.0 verification

- Backend and worker suite: 87 passing tests. Pairing expiration, one-time use, rate limiting, origin/profile binding, persistent hashes, revocation, restricted endpoints, popup sender validation, credential storage, store gating and archive allowlists are covered.
- Native Windows verifier: preset/image/crop, previews, overlays, English/Korean, extension versions, update handling and store pairing UI passed. A computed-style assertion verifies that an unreleased store link is actually hidden.
- The maintainer loaded the public, credential-free test extension in Edge, paired it with the app and confirmed media detection. The live app status independently reported desktop 2.9.0, a paired Edge 1.4.0 connection, one live media tab and Discord connected. Personal IDs, keys, titles and images are omitted from these notes.
- Extension 1.4.0 was submitted on November 1 and approved/published on November 3, 2026 (Asia/Seoul). The dashboard confirmed Published — Public. The public Chrome Web Store page shows the installation button, version 1.4.0, bilingual listing, privacy policy and all three data-use declarations.
- The maintainer installed the official store build in Edge, paired it with desktop 2.9.0 and confirmed playback detection. The live app independently reported the official extension ID `gplpaakngmgcpjlkckhiaiohgfhhalfg`, Edge version 1.4.0, a paired connection, one live media tab and all four existing presets. Chrome store installation was not separately exercised on this PC. This check covers store pairing/media detection, not a new end-to-end Discord display test.
- The public release channel now enables the store link and startup installation reminder for desktop 2.9.0. Its real ID/version passed the production validator and the existing channel tests. Previously verified native UI behavior defers the reminder until the guide closes and suppresses it for an official store pairing. No installer binaries or source release tags are replaced for this launch.
- Listing screenshots are 1280 × 800 RGB PNG captures of the companion UI with synthetic presentation data. They contain no personal activity or third-party artwork and are not evidence of a live store installation. The promotional tile is 440 × 280 RGB PNG.

Installer verification is recorded with the release artifacts after building the committed source.
