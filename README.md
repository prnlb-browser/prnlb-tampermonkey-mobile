# PRNLB Mobile Viewer — Pornolab на мобильном: Android и iPhone

**Порнолаб на мобилке с удобными превью и свайпами.** PRNLB Mobile Viewer — пользовательский скрипт для просмотра Pornolab на телефоне и планшете: мобильные карточки тем, полноэкранные скриншоты, сохранение и скрытие тем. Работает в **Firefox на Android** через Tampermonkey и в **Safari на iPhone/iPad** через Userscripts. [Инструкция на русском](#prnlb-mobile-viewer-русский).

Browse Pornolab comfortably on your phone or tablet. PRNLB Mobile Viewer turns topic lists into readable mobile cards and opens topic screenshots in a full-screen, swipeable carousel.

Preview before opening a topic, save the ones you want to revisit, and hide the ones you have already seen. One userscript runs in **Safari on iPhone/iPad** with Userscripts and **Firefox on Android** with Tampermonkey.

[Install on iPhone / iPad](#install-on-iphone--ipad-safari) · [Install on Android](#install-on-android-firefox) · [Screenshots](#screenshots) · [Troubleshooting](#troubleshooting) · [Русский](#prnlb-mobile-viewer-русский)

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

Download the latest version of **`prnlb-mobile.user.js`** from [GitHub Releases](https://github.com/prnlb-browser/prnlb-tampermonkey-mobile/releases/).

To build the script yourself, run these commands on a computer with Node.js 20 or newer from the project folder:

```sh
npm ci
npm run build
```

Transfer the downloaded file (or **`dist/prnlb-mobile.user.js`** if you built it yourself) to your phone or tablet, then follow the installation steps below. Keep the complete file, including its header.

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

---

## PRNLB Mobile Viewer (Русский)

### Pornolab на мобильном — просмотр тем и скриншотов на телефоне

Просматривайте Pornolab (Порнолаб) с удобством на телефоне или планшете. PRNLB Mobile Viewer превращает списки тем в удобные мобильные карточки и открывает скриншоты темы в полноэкранной карусели с перелистыванием свайпами.

Смотрите превью перед открытием темы, сохраняйте интересные темы и скрывайте уже просмотренные. Один пользовательский скрипт работает в **Safari на iPhone/iPad** через Userscripts и в **Firefox на Android** через Tampermonkey.

### Возможности

- **Список тем для мобильных устройств.** Названия переносятся по строкам, рядом отображаются превью первого изображения. Можно переключаться между компактными строками и крупными карточками, фильтровать текущую страницу и просматривать списки форума, трекера и поддерживаемые результаты поиска.
- **Скриншоты одним касанием.** Открывайте изображения темы прямо из карточки или панели инструментов темы. Листайте карусель свайпами или крупными кнопками, затем возвращайтесь на прежнее место в списке.
- **Полноразмерные изображения, когда они доступны.** Сначала появляются превью, затем загружаются оригиналы с поддерживаемых хостов, включая Fastpic, Imgbox, Picshick и TurboImageHost. Если получить оригинал не удалось, превью и ссылка на источник остаются доступными.
- **Свой список тем.** Запоминайте темы, чтобы вернуться к ним из настроек, скрывайте ненужные и при желании показывайте их снова.
- **Каталог актрис.** Сохраняйте имена, псевдонимы, портреты и избранное. Ищите сведения в Boobpedia или IAFD, запускайте поиск Pornolab по имени и подсвечивайте совпадения в поле Cast на карточках тем.
- **Обмен ссылками.** Значок отправки открывает системное меню «Поделиться»; если оно недоступно, можно скопировать ссылку.
- **Выбор режима просмотра.** Кнопка **Original page** возвращает исходную страницу форума. Настройка **Run Only on the Topic Page** сохраняет исходные списки тем и включает просмотрщик только внутри тем.

Запомненные темы, отметки скрытия, каталог актрис и настройки хранятся в менеджере пользовательских скриптов без автоматического удаления. Эти данные хранятся отдельно от данных настольного расширения; синхронизации между устройствами нет.

Для настольных браузеров доступно [расширение PRNLB Viewer](https://github.com/prnlb-browser/prnlb-extension). Больше возможностей есть в [PRNLB Browser](https://github.com/prnlb-browser).

### Получение скрипта

Скачайте последнюю версию **`prnlb-mobile.user.js`** со [страницы релизов на GitHub](https://github.com/prnlb-browser/prnlb-tampermonkey-mobile/releases/).

Чтобы собрать скрипт самостоятельно, выполните следующие команды в папке проекта на компьютере с Node.js 20 или новее:

```sh
npm ci
npm run build
```

Перенесите скачанный файл (или **`dist/prnlb-mobile.user.js`**, если собрали его самостоятельно) на телефон или планшет и следуйте инструкции ниже. Сохраните файл целиком, включая заголовок.

### Установка на iPhone / iPad (Safari)

Используйте [расширение Userscripts для Safari с открытым исходным кодом](https://github.com/quoid/userscripts), доступное в [App Store](https://apps.apple.com/app/userscripts/id1463298887). Для этого просмотрщика требуется **iOS/iPadOS 15.4 или новее**.

1. Установите Userscripts и откройте его приложение. Выберите папку для хранения скриптов.
2. Через приложение **«Файлы»** скопируйте **`prnlb-mobile.user.js`** в эту папку. Сохраните расширение `.user.js`. Если используете iCloud Drive, убедитесь, что файл загружен на устройство; в iOS/iPadOS 18 и новее включите для папки **Keep Downloaded** («Хранить загруженным»).
3. Откройте **Настройки → Приложения → Safari → Расширения → Userscripts** и включите расширение. В более старых версиях системы путь начинается с **Настройки → Safari**.
4. Откройте в Safari тему или список тем Pornolab. Нажмите меню страницы/расширений Safari, затем **Userscripts**. Разрешите доступ к сайту и включите **PRNLB Mobile Viewer**. Для загрузки оригиналов изображений и поиска сведений об актрисах также разрешите доступ к внешним сайтам; Userscripts рекомендует **Always Allow → All Websites** («Разрешать всегда → Все сайты»).
5. **Дождитесь полной загрузки всплывающего окна Userscripts, затем перезагрузите страницу.** Этот шаг обязателен после добавления или замены файла скрипта. Подробнее — в [инструкции и FAQ Userscripts](https://github.com/quoid/userscripts#usage).

В списке тем автоматически открывается **Browse topics**. На странице темы значок скриншотов находится на панели в левом нижнем углу. Если просмотрщик не появляется, см. раздел [устранения неполадок](#устранение-неполадок).

Этот же скрипт работает с Userscripts в Safari на macOS. Мобильная разметка и разрешения браузера на iPhone/iPad могут отличаться.

### Установка на Android (Firefox)

1. Установите Firefox для Android, затем добавьте [Tampermonkey из Mozilla Add-ons](https://addons.mozilla.org/en-US/android/addon/tampermonkey/).
2. Откройте **Firefox → Расширения → Tampermonkey → Dashboard** и создайте новый скрипт.
3. Замените содержимое редактора полным содержимым **`prnlb-mobile.user.js`**, включая заголовок. Сохраните и включите скрипт.
4. Разрешите доступ к `https://pornolab.net` и подтвердите подключения к хостам изображений и источникам данных, если появятся запросы. Для приватных вкладок также разрешите работу Tampermonkey в приватном режиме.
5. Перезагрузите тему или список тем Pornolab. Мобильный просмотрщик автоматически включится на поддерживаемых страницах.

Эта инструкция относится к Firefox на Android. Для iPhone/iPad используйте инструкцию для Safari выше.

### Частые вопросы о Порнолабе на телефоне

#### Как удобно смотреть Порнолаб на мобилке?

Установите PRNLB Mobile Viewer по инструкции для [Android](#установка-на-android-firefox) или [iPhone/iPad](#установка-на-iphone--ipad-safari), затем откройте список тем или отдельную тему Pornolab. Скрипт добавит карточки с превью и просмотр скриншотов свайпами. Можно сохранять интересные темы и скрывать ненужные.

#### Это отдельное приложение или мобильная версия Pornolab?

PRNLB Mobile Viewer — пользовательский скрипт, который меняет отображение страниц `pornolab.net` в браузере. Это неофициальный проект, а не отдельное приложение или официальный мобильный сайт Порнолаба. Для работы нужен менеджер скриптов: Tampermonkey в Firefox на Android или Userscripts в Safari на iPhone/iPad.

### Как пользоваться

1. **Просмотр тем:** откройте список тем форума или результаты поиска трекера. Листайте карточки, фильтруйте текущую страницу или включите **Large previews** для крупных превью.
2. **Просмотр скриншотов:** нажмите изображение карточки или **Screenshots**. Внутри темы нажмите значок скриншотов на панели в левом нижнем углу. Листайте свайпами или кнопками Previous/Next; кнопка Close возвращает на страницу.
3. **Сохранение и скрытие:** используйте значки закладки и глаза. Откройте **Settings → Memorized**, чтобы вернуться к сохранённым темам. Чтобы восстановить скрытую тему, выключите **Hide hidden topics** на вкладке Options, затем нажмите значок глаза у темы.
4. **Настройка:** в списке тем значок настроек находится сразу слева от **Original page**. Через него доступны Actresses и Options. Если включена настройка **Run Only on the Topic Page**, кнопка Settings перемещается на панель инструментов темы.

### Устранение неполадок

#### Файл есть в All Userscripts, но страница не меняется

**Наличие файла в All Userscripts подтверждает, что он найден, но не означает, что скрипт подходит для текущей страницы.**

Проверьте полный URL в адресной строке Safari. Сейчас скрипт работает только со следующими путями на **`https://pornolab.net`**:

- `/forum/viewtopic.php…`
- `/forum/viewforum.php…`
- `/forum/tracker.php…`
- `/forum/search.php…`

Главная страница (`https://pornolab.net/`), адреса с HTTP, `www.pornolab.net` и другие домены не подходят. Откройте поддерживаемую тему или список тем, затем убедитесь, что **PRNLB Mobile Viewer** появился и включён во всплывающем окне Userscripts для этой страницы.

При сообщении о проблеме скопируйте **полный URL из адресной строки Safari на iPad** и добавьте его в описание, чтобы можно было проверить соответствие страницы. Перед отправкой удалите приватные параметры и параметры сеанса из строки запроса.

#### Safari по-прежнему не запускает скрипт

- Убедитесь, что Userscripts включён в настройках расширений Safari и ему разрешён доступ к Pornolab. Для приватных вкладок отдельно проверьте разрешение работы в приватном режиме.
- Откройте приложение Userscripts и снова выберите папку с созданным файлом **`prnlb-mobile.user.js`**. Проверьте, что фактическое расширение файла не `.txt`.
- Если папка находится в iCloud, загрузите скрипт на устройство и включите **Keep Downloaded**, если эта функция доступна. При нестабильной синхронизации попробуйте папку в разделе **«На моём iPad/iPhone»**.
- Откройте всплывающее окно Userscripts в Safari, дождитесь его загрузки и перезагрузите страницу. См. [рекомендации Userscripts по обновлению файлов](https://github.com/quoid/userscripts#faqs).
- Если не меняются только списки тем, проверьте **Run Only on the Topic Page** в настройках внутри темы.

### Разработка

Архитектура, этапы реализации, особенности совместимости, команды сборки и проверки описаны в [руководстве по разработке](docs/DEVELOPMENT.md).

### Поддержка

BTC — `bc1q7q0536ctrllvf7sp0ghlw2evwz75jn7x7nzc79`

ETH — `0x87c7CB3d62Bc70A19638A01064B2028fB89E37BF`
