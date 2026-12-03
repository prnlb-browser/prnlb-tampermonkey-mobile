# PRNLB Mobile Viewer

A mobile-first userscript for browsing Pornolab topic lists and viewing topic images in Firefox on Android and Safari on iPhone/iPad. One installed userscript, no server or extension build required on the phone.

## Current release: earlier Safari startup (0.7.1)

On forum, tracker, and supported search-result pages, the script opens **Browse topics**, a dedicated full-screen mobile list. The original forum page stays available through **Original page**; tap **Browse topics** to reopen the reader. Pages without recognized topic-title rows stay unchanged.

- **Compact rows by default:** a contained thumbnail beside a fully wrapped title, size/seed/peer/category badges when available, and separate 46px screenshot/open-topic controls. Reply icons are excluded from title discovery. Duplicate topic links become one card.
- **Large previews:** switch to a stacked image-first card layout when you want to inspect the pictures while scrolling. No hover interactions or horizontal table scrolling are needed.
- **Filter this page:** instantly match titles and metadata on the current page. This is a local filter, not a server search. Use Original page for the forum's search, sorting, and tracker controls.
- **Lazy preview loading:** fetch nearby topics with your existing forum login, use at most two requests at once, cancel jobs when cards scroll away or the reader closes, and retain up to 40 topic responses in a memory cache. Preview cards use embedded thumbnails; full-size resolution runs only inside the screenshot carousel.
- **Screenshots:** tap the preview or Screenshots to open that topic's images over the list. Closing the carousel returns focus and preserves your place in the list. Unloaded cards can be opened directly; their request takes priority over queued previews.
- **Pagination:** actual page links from the same forum/search state appear below the cards; they navigate normally. The reader opens again on the destination page. Pagination isn't synthesized when the page doesn't expose suitable links.
- **Empty/error handling:** distinguish no images, broken preview images, and a failed topic request. Retry failed topic requests or open the topic normally. A missing login/post isn't treated as an empty image gallery.

The list temporarily uses a device-width viewport and locks background scrolling. Original page restores the forum's viewport/scroll state. Back/forward cache restores a reader that was open when you left. Compact/large view and the local filter last for this page session; hidden/memorized flags, hide-hidden and topic-only settings persist through userscript-manager storage.

## Support and topic-only mode

Open **Settings → Options** for the Support section, with the original extension's BTC/ETH addresses and the desktop-app link. Addresses are selectable text; no payment action is performed by the script.

**Run Only on the Topic Page** is off by default. When enabled:

- The active mobile topic list closes, cancels preview work, and restores the original forum page and viewport.
- Forum, tracker and search pages are left unchanged on subsequent visits; no list UI or topic-preview requests start.
- Topic pages gain an icon-only Settings button alongside screenshots, memorize, hide/show and share. It opens the full mobile settings, including Actresses and Memorized, with Options initially selected.
- Disable the option from a topic's Settings to restore normal list behavior. The topic Settings icon then disappears. List tabs also refresh the preference on focus/Back.

The preference persists in manager storage. The settings icon remains to the left of Original page in normal list mode. Topic-only mode is the exception that makes Settings accessible on a topic; ordinary topic pages retain the four action icons.

## Actress catalogue

Open Settings from a list (or from a topic in topic-only mode) and select **Actresses**. Settings now has Actresses, Memorized, and Options sections; the hidden-topics list stays removed.

- **Create/edit:** tap New or a catalogue portrait. Enter the primary name, alternate names (one per line or comma-separated), a picture URL, and favorite status. Save persists the record; Cancel discards the draft. Delete asks for confirmation. Duplicate primary/alternate names are rejected to prevent ambiguous matches.
- **Search:** filter the catalogue by primary name or aliases. Favorites sort first. Each card has a star toggle and a search icon that opens Pornolab's tracker with the actress name.
- **Cast links:** topic-list previews extract Cast/Starring and supported Russian labels from the opening post. Tap a Cast name to edit an existing primary/alias match, or create a prefilled draft with the topic preview available as its picture. Replies and title-only mentions are excluded from matching.
- **Highlighting:** catalogue matches get silver styling and favorites gold. Favorites take precedence when several actresses match. Name boundaries and aliases are respected, including non-Latin names. Changes update loaded cards immediately. Turn highlighting off in **Settings → Options**.
- **Lookup:** Boobpedia and IAFD buttons search the selected provider and fill name, aliases and picture fields. Existing aliases and the queried name are retained. Lookup automatically fetches/caches a returned portrait using the userscript request API, so the preview need not load directly from the forum page. Save waits for that attempt to finish. Review the result, then Save; lookup never saves automatically. A source/search link opens the provider manually when needed.
- **Pictures:** Apply / resolve uses the existing full-size resolvers and attempts to cache the portrait. Supported caches are PNG/JPEG/GIF/WebP up to 2 MB; unsupported, blocked, or oversized responses leave the image URL usable. Cached images persist as data URLs in manager storage. Image signatures determine the cache MIME type when the host/manager omits or mislabels it; HTML block pages are rejected. Existing uncached IAFD/Boobpedia records also attempt portrait caching when opened for editing; Save keeps the new cache. Manual picture changes clear the previous cache.
- **Lifecycle:** closing the editor or settings cancels pending lookup/cache requests. A late result cannot change another draft. No provider requests are made until you press its lookup button; catalogue portraits may load from their saved image URLs.

Lookup parsers follow the original extension's Boobpedia API and IAFD markup. These providers may return a CAPTCHA or require a rendered browser page. This release reads HTTP responses and does not open helper tabs; when blocked, use the provider link or edit manually. Provider access and real-device behavior still require live validation. Install the complete new userscript header for the added `boobpedia.com` and `iafd.com` connection permissions.

## Hide, show, memorize, and settings

- **Topic list:** each card has icon-only bookmark and hide/show buttons. Bookmark toggles membership in Memorized topics; a pressed purple icon marks saved topics. The hide icon marks a topic hidden; hidden cards disappear by default. When hidden cards are visible, the eye icon restores them.
- **Settings:** the icon immediately left of Original page opens settings. In normal mode it appears only on the topic list; topic-only mode adds a settings icon on topics instead. In Options, turn off **Hide hidden topics** to reveal marked cards. The Memorized section lists saved topics; follow a title or remove a bookmark there. To restore a hidden topic, turn off Hide hidden topics and use the eye icon on its card.
- **Topic page:** the bottom-left screenshot launcher is replaced by four 48px icon buttons: screenshots, memorize, hide/show, and share. A fifth settings icon appears on topics when Run Only on the Topic Page is enabled. Hiding marks the topic for exclusion from lists; it does not remove the currently open post.
- **Share:** the share icon on topic pages and list cards opens the native share sheet when available. It shares only the canonical topic URL, without reply/page/session parameters. If native sharing is unavailable or blocked, it copies the link; if clipboard access is also blocked, a dialog provides a selectable link. Cancelling the share sheet does not copy anything. No additional script permissions are needed. See [Web Share API behavior](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share).
- **Persistence:** topic flags are keyed by topic ID, so page/reply links share the same state. Titles and the original post-image URL are stored with collection entries. No images are uploaded or stored as files. New list pages and returning to a tab refresh state. Storage belongs to this userscript in this browser/profile; it is separate from the original desktop extension's storage.
- **Failure handling:** flags stay unchanged if a write fails. An accessible message explains the failure. If storage grants are unavailable, screenshot previews continue working while save/hide controls stay disabled.

## Full-size topic screenshots

Tap the **screenshots icon** on a topic page to open a full-screen preview carousel. Swipe left/right or use the large Previous/Next controls. A counter tracks your position. Close returns you to the same place in the topic. The topic launcher compensates for the forum’s desktop zoom-out, so it keeps its touch size without changing the topic layout. Opening the carousel temporarily applies a device-width viewport; closing restores the original viewport. Nested carousels preserve the list’s mobile scaling. The viewer supports portrait/landscape layouts, display safe areas, keyboard navigation, image loading/error feedback, and an explicit link to open the source image page.

The carousel displays the embedded preview immediately, then upgrades the active slide to full size when a supported resolver succeeds. Only the active slide is resolved, so opening a topic does not download every full-size image. A quality label shows **Finding full-size…**, **Full-size**, or **Preview only**. If a full-size image fails to load, the preview stays visible. Navigating to another slide, closing the viewer, or leaving the page aborts outstanding work. The script does not open helper tabs yet.

Posters and contact sheets may also appear because there is no reliable universal screenshot classification in forum markup. Extraction is limited to the first displayed post; open the topic's first page to view the opening post's images.

### Supported image sources

| Source | Resolution in this release |
| --- | --- |
| Imgbox | Convert `thumbs*.imgbox.com/..._t.ext` to `images*.imgbox.com/..._o.ext`; parse supported image pages when no convertible thumbnail exists. |
| Picshick | Convert `/th/` thumbnails to `/i/`; parse supported image-page HTML. |
| Fastpic | Build the view page while preserving `.jpeg` versus `.jpg`; follow up to three view/continuation/fullview pages to find the signed `/big/` URL. Existing signed full-size URLs work directly. |
| TurboImageHost | Extract a `turboimg.net/sp/` image URL if it is already present in returned HTML attributes. Pages requiring JavaScript execution or a human check fall back to the preview. |
| Direct image links | Use a linked JPG/PNG/GIF/WebP/AVIF/BMP image directly. An embedded image with no recognizable full-size source stays labeled Preview only. |
| Other sites | Keep the embedded preview and offer Open source. |

Host parsers follow the original extension's URL patterns. They are covered by synthetic regression fixtures; live host and mobile browser testing remain required. Host pages change, and JavaScript-only or challenge pages may not expose their image to an HTTP request.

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

## Implementation phases

1. **Topic preview carousel (initial implementation):** topic button, first-post extraction, swipe navigation, accessible controls, source links, safe-area layout, graceful empty/error states, focus/scroll restoration.
2. **Direct/full-size image resolution (implemented in 0.2.0; mobile/live-host validation pending):** resolver interface, supported-host URL parsing, cross-origin request adapter where needed, progressive updates, cancellation, and thumbnail fallback. Add hosts one at a time and verify their actual markup.
3. **Rendered image-host helpers:** temporary-tab job coordination, helper injection on approved hosts, deadlines/cleanup, human-check fallback, and Android/iOS device testing. This phase will introduce tab-management grants and host-page injection matches in addition to the HTTP/storage grants already used.
4. **Topic-list previews (implemented in 0.3.0; live/mobile validation pending):** forum/tracker/search extraction, compact mobile rows and image-first cards, local filtering, pagination, lazy loading, bounded concurrency, caching, retries, and a carousel entry point per topic.
5. **Preferences and parity (partially implemented in 0.4.0):** hidden/memorized topics, persistent hide-hidden settings, collection management, and four-icon topic actions are implemented. The actress catalogue, aliases, portraits, favorites, provider lookup, Cast links, and highlight preference are implemented in 0.6.0. Support and the Run Only on the Topic Page preference are implemented in 0.7.0. Further desktop parity remains future work.

## Build and check

Requires Node.js 20 or newer. The build has no runtime dependencies. Install the development dependency for DOM regression tests with `npm ci`.

```sh
npm ci
npm run build
npm run check
npm test
```

The installable output is `dist/prnlb-mobile.user.js`. After source changes, rebuild and replace the installed script in your userscript manager. No automatic-update URL is configured until a distribution location is chosen.

## Firefox on Android: install and enable

1. Install Firefox and [Tampermonkey from Mozilla Add-ons](https://addons.mozilla.org/en-US/android/addon/tampermonkey/).
2. Open Tampermonkey's dashboard through Firefox's Extensions menu and create a new script.
3. Replace the editor contents with the complete contents of `dist/prnlb-mobile.user.js`, including its metadata header. Save and enable it. Transfer the generated file to your phone or copy its contents from your computer.
4. Allow Tampermonkey to run on `https://pornolab.net` and approve connections to the supported image hosts if prompted. Enable private-browsing access separately if using private tabs.
5. Reload a Pornolab topic (`https://pornolab.net/forum/viewtopic.php?t=...`). Tap the screenshots icon in the bottom-left toolbar. On a topic list, use the settings icon beside Original page.

If you later host the generated `.user.js` file at a direct HTTPS URL, opening that URL can offer installation through Tampermonkey. No public download URL is included in this repository yet.

## Safari on iPhone/iPad: install and enable

Use either Tampermonkey for Safari or the [Userscripts app](https://github.com/quoid/userscripts). The script supports both managers through request and storage adapters; real-device validation is still required. Use Safari/iOS/iPadOS 15.4 or newer: the viewer requires native `<dialog>` support. Approve image-host access if the manager requests it.

### With Userscripts

1. Install Userscripts from the App Store and open the app. Choose its scripts directory/save location.
2. Copy `dist/prnlb-mobile.user.js` into that directory using Files/iCloud Drive. Keep the `.user.js` extension.
3. In iOS Settings, find Safari > Extensions (on newer iOS versions: Apps > Safari > Extensions) and enable Userscripts.
4. Open Pornolab in Safari. Through Safari's page/extension menu, allow Userscripts access to this website and check that **PRNLB Mobile Viewer** is enabled. For cross-site image resolution and actress lookup, also allow access to the image/provider websites; Userscripts recommends **Always Allow → All Websites**. The script itself still runs only on the four Pornolab page patterns in its metadata.
5. Open the Userscripts extension popup once after replacing the file so it reloads the scripts directory. Reload the topic and tap the screenshots icon.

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

No manager-specific runtime change was needed during this audit. Before claiming device validation, test list loading with a logged-in session, carousel opening/closing and rotation, persistence after reloading, IAFD portrait caching, a page-based full-size resolver, and sharing in Safari with Userscripts enabled. Host challenges and the planned rendered-page helper remain limitations in either manager.

### With Tampermonkey

Enable Tampermonkey in Safari's extension settings, grant access to Pornolab, and use its dashboard/editor to create a script containing the complete generated file. Save, enable, and reload the topic. See [Tampermonkey's installation documentation](https://www.tampermonkey.net/faq.php) for manager setup.

Firefox on iPhone/iPad does not support this Firefox add-on installation path; use Safari there. See [Mozilla's iOS add-on documentation](https://support.mozilla.org/en-US/kb/add-ons-firefox-ios).

## Troubleshooting

### Script is visible in All Userscripts but does not appear for the current page

Check the **complete URL from the iPad’s Safari address bar**. The script currently matches only these paths on `https://pornolab.net`:

- `/forum/viewtopic.php…`
- `/forum/viewforum.php…`
- `/forum/tracker.php…`
- `/forum/search.php…`

The home page (`https://pornolab.net/`), HTTP URLs, `www.pornolab.net`, and other domains do not match. Open a supported topic or topic-list page, then check the Userscripts popup for that page. **All Userscripts** confirms that the file was discovered; it does not confirm that it matches the current page.

When reporting this issue, please copy the **complete URL from the iPad’s Safari address bar** and paste it into the report so the page match can be checked. Remove any private or session-related query parameters before sharing.

## Upgrading

Version 0.7.1 changes injection timing to `document-end`. Userscripts waits for `document.readyState === "complete"` with `document-idle`, which can delay the interface while images, frames, or other page resources are still loading. `document-end` starts after the HTML is parsed (`DOMContentLoaded`) and does not wait for those resources. Replace the full generated file, open the Userscripts popup and let it finish loading, then reload a supported topic/list page. The forum home page itself is not a viewer page.

Rebuild and replace the complete installed userscript with `dist/prnlb-mobile.user.js`, including the metadata header. Version 0.2.0 introduced request grants and image-host connection permissions; 0.3.0 adds forum/tracker/search `@match` entries. Version 0.4.0 adds manager get/set/delete/list storage grants. Version 0.6.0 adds `boobpedia.com` and `iafd.com` connection permissions for actress lookup and portraits. Replace the complete metadata header too, and accept the new grants when prompted. Keep only one enabled copy. If a supported slide stays at Preview only, confirm the new header was installed and host access is allowed. An image-host page requiring JavaScript or a CAPTCHA will still need the later helper-tab phase.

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
