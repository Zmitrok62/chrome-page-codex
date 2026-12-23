# Chrome Page for Codex

[Русский](#ru) · [English](#en) · [Скачать для Windows / Download for Windows · 1.4.0][zip]

<a id="ru"></a>

## Русский

Вы выбираете одну вкладку Chrome и пишете в чате Codex, что нужно сделать на странице. Вот пример задания для вкладки с результатами поиска.

> Найди ссылку на сайт производителя, открой её и покажи, где скачать инструкцию.

Codex может читать текст, переходить по ссылкам, прокручивать страницу, вводить поисковые запросы и выбирать пункты в списках. Расширение находит нужные элементы в браузере без скриншотов. Например, если вы ищете ссылку на определённый сайт, Codex может запросить только ссылки на этот сайт.

### Установка

Понадобятся Windows 10 или 11 (64-разрядная версия), Chrome 127 или новее и настольное приложение Codex с поддержкой MCP. Запускайте Chrome и Codex на одном компьютере под одной учётной записью Windows.

1. Закройте Codex. [Скачайте ZIP для Windows][zip] и распакуйте его целиком. Выберите папку, которую не будете перемещать после установки.
2. Запустите `ConnectCodex.exe` без прав администратора. Проверьте пути и нажмите **ОК**. Программа настроит связь между Chrome и Codex. Если файл настроек Codex уже существует, перед изменением программа сохранит его копию.
3. Откройте в Chrome `chrome://extensions/`. Включите **Режим разработчика**, нажмите **Загрузить распакованное расширение** и выберите папку `extension` из архива.
4. Снова запустите Codex.

Программы в архиве не подписаны цифровой подписью. При желании их можно [собрать из исходного кода](#build).

### Как подключить вкладку

1. Для проверки откройте в Chrome [example.com](https://example.com/).
2. Нажмите **Alt + Shift + Y** и выберите **Поделиться страницей**. При первом подключении Chrome попросит разрешить доступ ко всем сайтам. Это позволяет продолжать работу, когда вы переходите на другой сайт в той же вкладке.
3. Когда на значке расширения появится **ON**, откройте новый чат Codex и отправьте пробное задание.

> Используй chrome_page. Назови заголовок открытой страницы и прочитай первую ссылку.

В ответе должен быть заголовок **Example Domain**. Теперь вы можете открыть в этой же вкладке нужный сайт и дать Codex следующее задание.

Если нужен только один абзац, выделите его, нажмите правую кнопку мыши и выберите **Разрешить Codex прочитать выделение**. В этом режиме Codex получит только выделенный текст и не сможет нажимать кнопки или вводить данные.

### Как отключить доступ

**Нажмите Alt + Shift + Y → Отключить доступ** или закройте вкладку. Если Chrome перезапустился или связь прервалась, подключите вкладку заново. Разрешение на доступ к сайтам хранится в Chrome отдельно. Чтобы отменить его, после отключения нажмите **Отозвать доступ к сайтам**.

Пока на значке видно **ON**, Codex может читать страницу, даже если вы перешли на другую вкладку. Чтобы Codex мог нажимать кнопки и вводить текст, вернитесь на подключённую вкладку.

**Отключайте доступ перед открытием страниц с личными данными.** Расширение не запрашивает подтверждение каждого действия. Текст страницы может попасть в чат и передаваться модели. Во время сеанса к вкладке также могут обращаться другие чаты Codex и программы, запущенные под той же учётной записью Windows.

[Примеры команд и советы по экономии токенов](COMMANDS.md)

<a id="en"></a>

## English

Choose one Chrome tab and tell Codex what you want to do in it. Here’s a task you can try on a search results page.

> Find the manufacturer’s website, open it and show me where to download the manual.

Codex can read text, follow links, scroll, enter search queries and select items from dropdown menus. The extension finds elements in Chrome without taking screenshots. If you need a link to a particular website, Codex can request just the links to that site.

### Install

You’ll need 64-bit Windows 10 or 11, Chrome 127 or later and the Codex desktop app with MCP support. Run both apps on the same computer under the same Windows account. The installer and extension use Russian labels.

1. Close Codex. [Download the Windows ZIP][zip] and extract the entire archive to a folder you can leave in place.
2. Run `ConnectCodex.exe` as a regular user. Check the paths and click **OK**. The installer connects Chrome to Codex and backs up any existing Codex configuration before editing it.
3. Open `chrome://extensions/` in Chrome. Enable **Developer mode**, click **Load unpacked** and select the extracted `extension` folder.
4. Reopen Codex.

The executables are unsigned. You can also [build them from source](#build).

### Connect a tab

1. Open [example.com](https://example.com/) in Chrome.
2. Press **Alt + Shift + Y** and select **Поделиться страницей** (Share page). The first time you connect, Chrome asks for permission to access all websites. This lets you follow links to other sites in the same tab without reconnecting.
3. When the extension icon shows **ON**, start a new Codex chat and send the following request.

> Use chrome_page. Tell me the page title and the text of the first link.

The title should be **Example Domain**. You can now open another website in the same tab and give Codex your next task.

To share just one paragraph, select it, right-click and choose **Разрешить Codex прочитать выделение** (Let Codex read the selection). In this mode, Codex receives only the selected text and cannot click or type.

### Stop sharing

**Press Alt + Shift + Y → Отключить доступ** (Stop sharing) or close the tab. If Chrome restarts or the connection drops, share the tab again. Chrome stores the site permission separately. To revoke it, stop sharing and click **Отозвать доступ к сайтам** (Revoke site access).

While the icon shows **ON**, Codex can read the page even if you switch to another tab. Switch back to the shared tab to let Codex click or type.

**Stop sharing before opening sensitive information.** The extension does not ask for confirmation before each action. Page text may be included in the chat and sent to the model. Other Codex chats and programs running under the same Windows account can also access the shared tab during the session.

[Examples and token-saving tips](COMMANDS.md#en) · [All 11 MCP tools](src/tools.json)

<a id="build"></a>

## Сборка и удаление / Build and uninstall

`PageBridge.exe` связывает расширение Chrome с Codex через MCP. Программа работает на компьютере пользователя и не открывает сетевой порт. Для сборки нужен компилятор .NET Framework 4.x. В корневой папке проекта откройте PowerShell и выполните команду ниже.

`PageBridge.exe` connects the Chrome extension to Codex using MCP. It runs locally without opening a network port. To build both executables with the .NET Framework 4.x compiler, run this command in PowerShell from the project root.

```powershell
.\src\build.ps1
```

**Удаление.** Закройте Codex и удалите расширение в Chrome. Удалите из настроек Codex и реестра Windows только перечисленные ниже записи, если они относятся к этой установке. Затем удалите папку с программой.

**Uninstall.** Close Codex and remove the extension from Chrome. Remove only the entries below if they belong to this installation. Then delete the installation folder.

| Программа / App | Файл или раздел реестра / File or registry key | Что удалить / Entry to remove |
|---|---|---|
| Codex | `%USERPROFILE%\.codex\config.toml` или / or `%CODEX_HOME%\config.toml` | `[mcp_servers.chrome_page]` |
| Chrome | `HKCU\Software\Google\Chrome\NativeMessagingHosts` | `local.codex.page_helper` |

**SHA-256 · Chrome-Page-Codex-1.4.0-Windows.zip**

```text
8739d51e99f7ec90926191f8b7409ead82e6323f6f54dfbf4e85ecd2483d2665
```

[zip]: https://github.com/Zmitrok62/chrome-page-codex/raw/refs/heads/main/Chrome-Page-Codex-1.4.0-Windows.zip
