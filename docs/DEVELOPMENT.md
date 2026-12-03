# Development guide

Build, architecture, compatibility notes, and manual verification for PRNLB Mobile Viewer. Run commands from the repository root. For installation and troubleshooting, see the [README](../README.md).

## Architecture

- `src/extract.js`: find the first post, normalize safe HTTP(S) image URLs, preserve source-page links, and deduplicate candidates in document order. No unrelated links or images from replies.
- `src/request.js`: text/blob resource requests that adapt callback-based `GM_xmlhttpRequest` and promise-based `GM.xmlHttpRequest`; enforce HTTP success, abort signals, and a 12-second request deadline. No ordinary cross-origin `fetch` fallback.
- `src/resolve.js`: narrow host matching, deterministic image mappings, host-specific HTML parsing, validated redirect results, and bounded Fastpic continuation handling. Fetched HTML is never executed or inserted into the page.
- `src/slide.js`: race-safe progressive display; load the preview and resolve full size in parallel, verify the full-size image before replacement, and prevent callbacks after cancellation. Image loads time out after 15 seconds.
- `src/viewport.js`: shared mobile viewport leases for nested list/carousel overlays, exact restoration on close, and launcher scale compensation on desktop-sized topic pages. Pinch zoom remains enabled.
- `src/carousel.js`: isolated Shadow DOM UI, touch/keyboard navigation, focus management, scroll restoration, and viewer lifecycle. Only the current image and its immediate neighbors load into the carousel.
- `src/topicData.js`: discover title rows and same-state pagination, normalize topics to their first page, and fetch/parse the opening post with cookie authentication, a timeout, redirect checks, and declared-charset decoding.
- `src/topicQueue.js`: two-worker queue, request priority, deduplication, per-card/all-job cancellation, and a 40-entry LRU memory cache.
- `src/topicList.js`: isolated mobile reader, compact/large cards, local filtering, lazy observation, retry states, pagination, original-page fallback, and per-topic carousel integration.
- `src/share.js`: click-initiated native sharing, canonical topic links, clipboard/manual fallback, and cancellation handling.
- `src/icons.js`: shared SVG screenshots/bookmark/visibility/settings icons with accessible names and pressed states.
- `src/topicStore.js`: manager storage adapter, serialized mutations, independent per-topic hidden/memorized keys, persistent hide-hidden preference, and collection metadata.
- `src/topicActions.js`: four-icon topic toolbar and its scaling, state updates, and carousel entry point.
- `src/mobileStyles.js`: shared mobile list/settings layout styles.
- `src/settingsWindow.js`: standalone topic settings with viewport/scroll lifecycle handling.
- `src/listSettings.js`: shared settings dialog, Support, topic-only preference, hidden-topic visibility checkbox, memorized-topic management, and actress catalogue integration.
- `src/cast.js`: line-preserving first-post Cast extraction, name splitting, Unicode boundary matching, and alias lookup.
- `src/actressStore.js`: per-actress manager storage, normalized aliases, portrait validation, favorites, and the highlight preference.
- `src/actressLookup.js`: cancellable Boobpedia API and IAFD HTML lookup with provider URL checks.
- `src/portrait.js`: raster-only portrait caching with size limits and cancellation.
- `src/actressPanel.js`: responsive catalogue, search/favorites, editor, lookup review, and portrait controls.
- `src/main.js`: HTTPS Pornolab topic/list bootstrap, preference gating before list mounting, live mode changes, and page lifecycle cleanup.
- `scripts/build.mjs`: dependency-free build that combines the source modules into `dist/prnlb-mobile.user.js`, including userscript metadata. Edit source files and rebuild; do not edit the generated userscript.
- `test/`: extraction regression tests and a synthetic browser fixture, with no live forum content.

Version 0.2.0 adds `GM_xmlhttpRequest` and `GM.xmlHttpRequest` grants and `@connect` entries for `fastpic.org`, `imgbox.com`, `picshick.com`, and `turboimagehost.com`. The script runs only on HTTPS Pornolab topic, forum, tracker, and search pages. Image-host requests start only after opening the carousel. There is at most one active image-host page request, and Fastpic is limited to three sequential requests per slide visit. Existing image URLs load through browser image elements. Hidden/memorized topic records and viewer preferences persist in manager storage; fetched topic responses remain in this page’s bounded memory cache. Topic-list requests use same-origin `fetch` with the existing forum session. The script opens a source tab only when the user taps the source link.

The manager adapter follows [Tampermonkey's API documentation](https://www.tampermonkey.net/documentation.php) and [Safari Userscripts' release API documentation](https://github.com/quoid/userscripts/tree/release/4.x.x#api). The content injection setting allows privileged APIs in Safari Userscripts. If the API or host permission is missing, directly convertible URLs still work; page-based resolution retains the preview.

### Planned rendered-page resolution

An **image host** means a website such as Fastpic, Imgbox, or TurboImageHost. Future versions can run the same installed script in two roles: the Pornolab viewer and a helper on supported image-hosting pages. The viewer opens a temporary tab; the helper waits for the rendered full-size image and sends its URL back through userscript-manager storage/message APIs. The viewer then updates the carousel and closes the temporary tab.

Use narrow host matches, unique request IDs, validated URL/result data, bounded concurrency, timeouts, and cancellation when the viewer closes or the initiating page leaves. Never close a tab not created by the viewer. Correlation data should not overwrite the host page's own URL hash. Remove expired jobs and handle helpers returning after cancellation. CAPTCHA or login prompts need manual completion. Background execution, automatic tab closing, and communication must be verified on each supported mobile manager before claiming compatibility. Safari Userscripts and Tampermonkey do not necessarily expose identical APIs, so manager differences belong in an adapter.

## Build and check

Requires Node.js 20 or newer. The build has no runtime dependencies. Install the development dependency for DOM regression tests with `npm ci`.

```sh
npm ci
npm run build
npm run check
npm test
```

The installable output is `dist/prnlb-mobile.user.js`. After source changes, rebuild and replace the installed script in your userscript manager. No automatic-update URL is configured until a distribution location is chosen.

### Userscripts compatibility audit

Checked against the project's [App Store release API documentation](https://github.com/quoid/userscripts/tree/release/4.x.x#api) and [API implementation](https://github.com/quoid/userscripts/blob/release/4.x.x/src/ext/content-scripts/api.js). This is a source/API review with automated regression checks, not an iPhone/iPad Safari test.

| Area | Compatibility |
| --- | --- |
| Installation/injection | One self-contained file; supported `@match`, `@run-at document-end`, `@noframes`, and `@inject-into content`. Content context is required for Userscripts' privileged APIs. |
| Saved topics, actresses and options | Uses supported asynchronous `GM.getValue`, `GM.setValue`, `GM.deleteValue`, and `GM.listValues`. Stored records are JSON-compatible, including cached portraits as data URL strings. |
| Cross-site requests | Supports `GM_xmlhttpRequest` callback/abort handles and `GM.xmlHttpRequest` promises. Accepts Userscripts' `responseURL` as well as Tampermonkey's `finalUrl`. |
| Portrait caching | Requests `responseType: blob`; Userscripts reconstructs the response as a Blob. The script validates the image bytes before saving a data URL. |
| Browser UI | Requires Safari 15.4+ for native dialogs; older Safari versions supported by the Userscripts app itself are insufficient. See [WebKit's Safari 15.4 feature notes](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/). |
| Sharing | Tries the native share sheet, then clipboard, then a selectable-link prompt. The result depends on Safari permissions and user activation in the extension context. |
| Host permissions | Tampermonkey's `@connect` declarations are not a substitute for Safari's Userscripts website-access settings. Allow Pornolab and the external hosts used by the feature. |

Version 0.7.1 uses DOM-ready injection to avoid waiting for every page resource to load. Before claiming device validation, test list loading with a logged-in session, carousel opening/closing and rotation, persistence after reloading, IAFD portrait caching, a page-based full-size resolver, and sharing in Safari with Userscripts enabled. Host challenges and the planned rendered-page helper remain limitations in either manager.

## Verification

Run the automated extraction, resolver, request-lifecycle, and progressive-display checks, then serve the local fixture with `npm run preview`. Open `http://localhost:4173/test/fixture.html` in a desktop browser. The fixture imports the source directly and simulates delayed full-size resolution using local synthetic images; it does not require installing the userscript or contacting image hosts. Use the failure toggle to exercise thumbnail fallback. For a phone on the same network, use the computer's LAN address instead of localhost. This server exposes this project's files to the local network; stop it with Ctrl+C when finished.

Open `http://localhost:4173/test/list-fixture.html` for the mobile list fixture. It contains forum/tracker title-link variants, long/Cyrillic titles, metadata, an empty topic, a broken image, and a switch for a failed topic request. Topic responses are simulated with local images; the fixture does not fetch real Pornolab topics. Navigation from the reader to live Pornolab links is disabled in the fixture. Test actual pagination and topic navigation with the installed userscript on Pornolab. Topic 3 starts with simulated failure enabled; turn it off on Original page to check retry recovery.

The list fixture supports settings, topic flags, synthetic actresses/Cast matches, favorites and simulated provider lookup with memory-only storage. The desktop-topic fixture shows the real four-icon toolbar with memory-only storage. To verify persistence across reloads, install the generated userscript in a userscript manager.

Manual checks before release:

- In Options, verify Support addresses/link match the desktop extension and wrap within a narrow screen.
- Enable Run Only on the Topic Page on a list and confirm immediate restoration, cancellation, and no list modifications/preview requests after reload or navigation.
- Open a topic in that mode, verify the settings icon and mobile Settings layout, then disable the preference and confirm the gear disappears and normal lists return.
- Verify returning to a list tab after changing the mode in another tab refreshes the preference before resuming the reader.

- In Settings → Actresses, create/edit/delete a record, add aliases, mark a favorite, filter by alias, and open its Pornolab search. Reload the installed script to verify persistence.
- Tap existing/unknown Cast names on topic cards and verify the right editor/draft, silver/gold styling, favorite precedence, and the highlight switch in Options.
- Verify provider lookup results remain unsaved until Save, aliases merge, direct/paged/blocked provider responses behave clearly, and closing the editor aborts outstanding work. Use the source/search link for human checks.
- Apply a direct or supported-host portrait, verify cached-image persistence and the 2 MB/type limits, and confirm an unavailable cache retains the picture URL.

- At 360px width and in landscape, button and carousel fit the viewport and safe areas; controls remain easy to tap.
- Swipe, Previous/Next, counter, first/last boundaries, Close, Escape, and focus trapping work.
- Background stays fixed while the viewer is open; closing restores scroll position and focus. Native image pinch zoom remains available.
- Direct images, linked thumbnails, placeholders, duplicate URLs, missing posts, and broken images behave sensibly. Replies and unrelated links are excluded.
- Embedded previews appear before the full-size image; the label changes to Full-size only after loading. A slow preview must not overwrite an already loaded full-size image.
- Toggle simulated full-size failure in the fixture and confirm the thumbnail stays visible. Rapidly navigate and close during resolution; no late update should appear.
- In the installed script, verify Imgbox and Picshick conversion; Fastpic signed URLs; page markup resolution; denied permissions; HTTP failure; timeout; and TurboImageHost human-check fallback.
- Opening the source page requires a tap; the carousel never opens tabs automatically in this release.
- On the list fixture at 320/360/390px widths and in landscape, verify compact/large layouts, title wrapping, large touch targets, no horizontal overflow, filters, pagination display, retries, and empty/broken previews.
- Open a topic's screenshots from its preview and button, then close and verify list scroll/focus restoration. Original page and Browse topics must restore the right viewport and scroll position.
- Scroll rapidly, filter while requests are active, and close the reader while a topic loads. Returning must resume correctly without stale results or stuck buttons.
- On topic pages and list cards, test sharing the correct topic link, cancelling the sheet, and clipboard/manual fallback when sharing is blocked.
- Verify settings is icon-only immediately left of Original page, absent from ordinary topic toolbars, and available on topic toolbars in topic-only mode. All icon controls have accessible labels and at least 46px touch targets.
- Hide a card, reveal hidden topics in Settings, and restore it with its eye icon. Settings should not contain a hidden-topics collection.
- Memorize from a list and from a topic, reload/navigate, and check the pressed state and stored title/original preview in Settings. Remove a memorized entry and verify its card icon updates.
- Deny a storage write and verify no success state is shown. Return from another tab and verify saved/hidden state refreshes.
- On real forum/tracker/search pages, verify recognized titles and metadata, same-state pagination, logged-in fetching, and Back restoring the list. Search forms and sorting stay on Original page.
- Real Firefox Android and Safari iOS: install the generated file, verify logged-in topics/lists, touch interactions, rotation, and cleanup after leaving the page.

Automated checks and a desktop fixture do not establish real-device or live-host compatibility. Full-size resolution is implemented; automatic host tabs remain planned.
