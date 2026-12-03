# PRNLB Mobile Viewer — Pornolab previews for Safari and Firefox

Browse Pornolab comfortably on your phone or tablet. PRNLB Mobile Viewer turns topic lists into readable mobile cards and opens topic screenshots in a full-screen, swipeable carousel.

Preview before opening a topic, save the ones you want to revisit, and hide the ones you have already seen. One userscript runs in **Safari on iPhone/iPad** with Userscripts and **Firefox on Android** with Tampermonkey.

[Install on iPhone / iPad](#install-on-iphone--ipad-safari) · [Install on Android](#install-on-android-firefox) · [Screenshots](#screenshots) · [Troubleshooting](#troubleshooting)

## Features

- **A topic list made for mobile.** Read wrapped titles, see first-post previews, and switch between compact rows and large image cards. Filter the current page and browse forum, tracker, and supported search results.
- **Screenshots a swipe away.** Open a topic's images directly from its card or the topic toolbar. Swipe through the carousel with large touch controls, then return to your place in the list.
- **Full-size images when available.** Previews appear first and upgrade to full size on supported hosts, including Fastpic, Imgbox, Picshick, and TurboImageHost. If a host cannot be resolved, the preview and source link stay available.
- **Keep your own shortlist.** Memorize topics to revisit from Settings, hide unwanted topics, and reveal them again whenever you like.
- **An actress catalogue.** Save names, aliases, portraits, and favorites. Look up details through Boobpedia or IAFD, search Pornolab by name, and highlight matching Cast entries in topic cards.
- **Share a topic.** Use the share icon to send its link through the native share sheet, with copy-link fallback.
- **Your choice of view.** Return to the forum with **Original page**, or enable **Run Only on the Topic Page** to keep the original topic lists and use the viewer only inside topics.

Your saved topics, hidden flags, actresses, and preferences persist in your userscript manager with no automatic expiry. They are separate from the desktop extension's data; the script does not provide cross-device sync.

For desktop browsers, see the [PRNLB Viewer extension](https://github.com/prnlb-browser/prnlb-extension). For more features, see [PRNLB Browser](https://github.com/prnlb-browser).

## Screenshots

Captured in Firefox on an Android emulator.

<table>
  <tr>
    <th>Mobile topic list</th>
    <th>Topic toolbar</th>
    <th>Screenshot carousel</th>
  </tr>
  <tr>
    <td><img src=".github/assets/android-topic-list.png" alt="Mobile Browse topics screen with compact topic cards and settings" width="240"></td>
    <td><img src=".github/assets/android-topic.png" alt="Pornolab topic page with the floating mobile action toolbar" width="240"></td>
    <td><img src=".github/assets/android-screenshot-carousel.png" alt="Full-screen screenshot carousel with Previous, Next, and Close controls" width="240"></td>
  </tr>
</table>

## Get the script

The installable file is **`prnlb-mobile.user.js`**. To generate it, run these commands on a computer with Node.js 20 or newer from the project folder:

```sh
npm ci
npm run build
```

Transfer **`dist/prnlb-mobile.user.js`** to your phone or tablet, then follow the installation steps below. Keep the complete file, including its header. There is no published download or automatic-update URL configured yet.

## Install on iPhone / iPad (Safari)

Use the open-source [Userscripts extension for Safari](https://github.com/quoid/userscripts), available from the [App Store](https://apps.apple.com/app/userscripts/id1463298887). Use **iOS/iPadOS 15.4 or newer** for this viewer.

1. Install Userscripts and open its app. Choose the folder where your scripts will be stored.
2. In **Files**, copy **`prnlb-mobile.user.js`** into that folder. Keep the `.user.js` extension. If using iCloud Drive, ensure the file is downloaded; on iOS/iPadOS 18+, use **Keep Downloaded** for the folder.
3. Open **Settings → Apps → Safari → Extensions → Userscripts** and enable the extension. On older systems, the path starts at **Settings → Safari**.
4. Open Safari and visit a Pornolab topic or topic list. Tap Safari's page/extensions menu, then **Userscripts**. Allow website access and enable **PRNLB Mobile Viewer**. For image-host resolution and actress lookup, allow the external websites too; Userscripts recommends **Always Allow → All Websites**.
5. **Let the Userscripts popup finish loading, then reload the page.** This step is required after adding or replacing a script file. See the [Userscripts setup and FAQ](https://github.com/quoid/userscripts#usage).

On a topic list, **Browse topics** opens automatically. On a topic, look for the screenshot icon in the bottom-left toolbar. If neither appears, follow [Troubleshooting](#troubleshooting).

The same script also works with Userscripts in macOS Safari. Mobile layout and browser permissions can differ on iPhone/iPad.

## Install on Android (Firefox)

1. Install Firefox for Android, then add [Tampermonkey from Mozilla Add-ons](https://addons.mozilla.org/en-US/android/addon/tampermonkey/).
2. Open **Firefox → Extensions → Tampermonkey → Dashboard** and create a new script.
3. Replace the editor contents with the complete contents of **`prnlb-mobile.user.js`**, including the header. Save and enable the script.
4. Allow access to `https://pornolab.net` and approve image/provider connections if prompted. If using private tabs, allow Tampermonkey in private browsing as well.
5. Reload a Pornolab topic or topic list. The mobile viewer activates automatically on supported pages.

These Android instructions apply to Firefox on Android. For iPhone/iPad, use the Safari instructions above.

## How to use it

1. **Browse:** open a forum topic list or tracker results. Scroll through cards, filter the current page, or switch to **Large previews**.
2. **Preview:** tap a card's image or **Screenshots**. Inside a topic, tap the screenshot icon in the bottom-left toolbar. Swipe or use Previous/Next; Close returns you to the page.
3. **Keep or hide:** use the bookmark and eye icons. Open **Settings → Memorized** to revisit saved topics. To restore a hidden topic, turn off **Hide hidden topics** in Options, then tap its eye icon.
4. **Personalize:** the settings icon sits immediately left of **Original page** on the topic list. Manage Actresses and Options there. When **Run Only on the Topic Page** is enabled, Settings moves to the topic toolbar.

## Troubleshooting

### The file is in All Userscripts, but nothing changes

**All Userscripts confirms that the file was found; it does not confirm that it matches the current page.**

Check the complete URL in Safari's address bar. The script currently matches only these paths on **`https://pornolab.net`**:

- `/forum/viewtopic.php…`
- `/forum/viewforum.php…`
- `/forum/tracker.php…`
- `/forum/search.php…`

The home page (`https://pornolab.net/`), HTTP URLs, `www.pornolab.net`, and other domains do not match. Open a supported topic or topic-list page, then check that **PRNLB Mobile Viewer** appears and is enabled in the Userscripts popup for that page.

If reporting the issue, please copy the **complete URL from the iPad’s Safari address bar** and paste it into the report so the page match can be checked. Remove private or session-related query parameters before sharing.

### Safari still does not apply the script

- Confirm Userscripts is enabled in Safari's extension settings and allowed on Pornolab. For private tabs, check private-browsing permission separately.
- Open the Userscripts app and reselect the folder containing the generated **`prnlb-mobile.user.js`** file. Check that its actual extension is not `.txt`.
- For iCloud folders, download the script locally and use **Keep Downloaded** where available. If sync remains unreliable, try a folder under **On My iPad/iPhone** instead.
- Open the Userscripts popup in Safari, let it finish loading, and reload the page. See [Userscripts' file-refresh guidance](https://github.com/quoid/userscripts#faqs).
- If only topic lists are unchanged, check **Run Only on the Topic Page** in a topic's Settings.

## Development

For architecture, implementation phases, compatibility notes, build commands, and verification steps, see the [development guide](docs/DEVELOPMENT.md).

## Support

BTC — `bc1q7q0536ctrllvf7sp0ghlw2evwz75jn7x7nzc79`

ETH — `0x87c7CB3d62Bc70A19638A01064B2028fB89E37BF`
