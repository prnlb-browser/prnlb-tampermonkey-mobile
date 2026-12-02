# PRNLB Mobile Viewer

A mobile-first userscript for viewing images from Pornolab topic pages in Firefox on Android and Safari on iPhone/iPad. One installed userscript, no server or extension build required on the phone.

## First release: topic screenshot previews

Tap **Show screenshots** on a topic page to open a full-screen preview carousel. Swipe left/right or use the large Previous/Next controls. A counter tracks your position. Close returns you to the same place in the topic. The viewer supports portrait/landscape layouts, display safe areas, keyboard navigation, image loading/error feedback, and an explicit link to open the source image page.

This release displays images already embedded in the first post, including thumbnails and unloaded `var.postImg` placeholders. It does not yet resolve image-hosting pages to full-size images. Posters and contact sheets may also appear because there is no reliable universal screenshot classification in forum markup. Extraction is limited to the first displayed post; open the topic's first page to view the opening post's images.

## Architecture

- `src/extract.js`: find the first post, normalize safe HTTP(S) image URLs, preserve source-page links, and deduplicate candidates in document order. No unrelated links or images from replies.
- `src/carousel.js`: isolated Shadow DOM UI, touch/keyboard navigation, focus management, scroll restoration, and viewer lifecycle. Only the current image and its immediate neighbors load into the carousel.
- `src/main.js`: HTTPS Pornolab topic-page guard, launcher mounting, and page lifecycle cleanup.
- `scripts/build.mjs`: dependency-free build that combines the source modules into `dist/prnlb-mobile.user.js`, including userscript metadata. Edit source files and rebuild; do not edit the generated userscript.
- `test/`: extraction regression tests and a synthetic browser fixture, with no live forum content.

Phase 1 uses standard DOM APIs and `@grant none`. It sends no background requests, stores no user data, and opens a source tab only when the user taps the source link. Existing image URLs load directly through browser image elements.

### Planned rendered-page resolution

An **image host** means a website such as Fastpic, Imgbox, or TurboImageHost. Future versions can run the same installed script in two roles: the Pornolab viewer and a helper on supported image-hosting pages. The viewer opens a temporary tab; the helper waits for the rendered full-size image and sends its URL back through userscript-manager storage/message APIs. The viewer then updates the carousel and closes the temporary tab.

Use narrow host matches, unique request IDs, validated URL/result data, bounded concurrency, timeouts, and cancellation when the viewer closes or the initiating page leaves. Never close a tab not created by the viewer. Correlation data should not overwrite the host page's own URL hash. Remove expired jobs and handle helpers returning after cancellation. CAPTCHA or login prompts need manual completion. Background execution, automatic tab closing, and communication must be verified on each supported mobile manager before claiming compatibility. Safari Userscripts and Tampermonkey do not necessarily expose identical APIs, so manager differences belong in an adapter.

## Implementation phases

1. **Topic preview carousel (initial implementation):** topic button, first-post extraction, swipe navigation, accessible controls, source links, safe-area layout, graceful empty/error states, focus/scroll restoration.
2. **Direct/full-size image resolution:** resolver interface, supported-host URL parsing, cross-origin request adapter where needed, progressive updates, cancellation, and thumbnail fallback. Add hosts one at a time and verify their actual markup.
3. **Rendered image-host helpers:** temporary-tab job coordination, helper injection on approved hosts, deadlines/cleanup, human-check fallback, and Android/iOS device testing. This phase introduces additional userscript grants and host matches.
4. **Topic-list previews:** forum/tracker/search extraction, lazy loading of visible rows, limited concurrency, caching, and a carousel entry point per topic.
5. **Preferences and parity:** saved/hidden topics, favorites, persistent settings, and refinements guided by real-device testing.

## Build and check

Requires Node.js 20 or newer. There are no npm dependencies to install.

```sh
npm run build
npm run check
npm test
```

The installable output is `dist/prnlb-mobile.user.js`. After source changes, rebuild and replace the installed script in your userscript manager. No automatic-update URL is configured until a distribution location is chosen.

## Firefox on Android: install and enable

1. Install Firefox and [Tampermonkey from Mozilla Add-ons](https://addons.mozilla.org/en-US/android/addon/tampermonkey/).
2. Open Tampermonkey's dashboard through Firefox's Extensions menu and create a new script.
3. Replace the editor contents with the complete contents of `dist/prnlb-mobile.user.js`, including its metadata header. Save and enable it. Transfer the generated file to your phone or copy its contents from your computer.
4. Allow Tampermonkey to run on `https://pornolab.net` if prompted. Enable private-browsing access separately if using private tabs.
5. Reload a Pornolab topic (`https://pornolab.net/forum/viewtopic.php?t=...`). Tap **Show screenshots** near the bottom of the screen.

If you later host the generated `.user.js` file at a direct HTTPS URL, opening that URL can offer installation through Tampermonkey. No public download URL is included in this repository yet.

## Safari on iPhone/iPad: install and enable

Use either Tampermonkey for Safari or the [Userscripts app](https://github.com/quoid/userscripts). The initial build uses no manager-specific APIs, but real-device validation is still required.

### With Userscripts

1. Install Userscripts from the App Store and open the app. Choose its scripts directory/save location.
2. Copy `dist/prnlb-mobile.user.js` into that directory using Files/iCloud Drive. Keep the `.user.js` extension.
3. In iOS Settings, find Safari > Extensions (on newer iOS versions: Apps > Safari > Extensions) and enable Userscripts.
4. Open Pornolab in Safari. Through Safari's page/extension menu, allow Userscripts access to this website and check that **PRNLB Mobile Viewer** is enabled.
5. Reload the topic and tap **Show screenshots**.

### With Tampermonkey

Enable Tampermonkey in Safari's extension settings, grant access to Pornolab, and use its dashboard/editor to create a script containing the complete generated file. Save, enable, and reload the topic. See [Tampermonkey's installation documentation](https://www.tampermonkey.net/faq.php) for manager setup.

Firefox on iPhone/iPad does not support this Firefox add-on installation path; use Safari there. See [Mozilla's iOS add-on documentation](https://support.mozilla.org/en-US/kb/add-ons-firefox-ios).

## Verification

Run the automated extraction checks, then serve the local fixture with `npm run preview`. Open `http://localhost:4173/test/fixture.html` in a desktop browser. The fixture imports the source directly; it does not require installing the userscript. For a phone on the same network, use the computer's LAN address instead of localhost. This server exposes this project's files to the local network; stop it with Ctrl+C when finished.

Manual checks before release:

- At 360px width and in landscape, button and carousel fit the viewport and safe areas; controls remain easy to tap.
- Swipe, Previous/Next, counter, first/last boundaries, Close, Escape, and focus trapping work.
- Background stays fixed while the viewer is open; closing restores scroll position and focus. Native image pinch zoom remains available.
- Direct images, linked thumbnails, placeholders, duplicate URLs, missing posts, and broken images behave sensibly. Replies and unrelated links are excluded.
- Opening the source page requires a tap; the carousel never opens tabs automatically in phase 1.
- Real Firefox Android and Safari iOS: install the generated file, verify logged-in topic pages, touch interactions, rotation, and cleanup after leaving the page.

Automated checks and a desktop fixture do not establish real-device compatibility. Full-size resolution and automatic host tabs are planned, not included in phase 1.
