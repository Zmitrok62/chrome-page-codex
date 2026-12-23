# Chrome Page for Codex

[Русский](#ru) · [English](#en) · [Windows ZIP · 1.4.0](https://github.com/Zmitrok62/chrome-page-codex/raw/refs/heads/main/Chrome-Page-Codex-1.4.0-Windows.zip)

<a id="ru"></a>
## Русский

**Передайте Codex одну вкладку Chrome без ограничения времени.** Попросите найти ссылку в выдаче, прочитать нужный абзац, заполнить поиск или выбрать пункт в списке. Расширение работает с текстом и элементами страницы. Скриншоты для этого не нужны.

Фильтры работают в браузере. Например, при поиске ссылки по домену в чат поступают совпадения. Обычное чтение возвращает до 500 символов и 8 элементов. Для длинных страниц доступны постраничное чтение и режим `full`. Подробнее в [справке по командам](COMMANDS.md).

### Установка

Понадобятся Windows 10/11 x64, Chrome 127 или новее и настольный Codex с поддержкой MCP. Запустите обе программы под одной учётной записью Windows. Интерфейс расширения и установщика на русском языке.

1. Закройте Codex. [Скачайте архив для Windows](https://github.com/Zmitrok62/chrome-page-codex/raw/refs/heads/main/Chrome-Page-Codex-1.4.0-Windows.zip) и полностью распакуйте в постоянную папку своего профиля.
2. Запустите `ConnectCodex.exe` от обычного пользователя. Проверьте пути и нажмите **ОК**. Программы в архиве без цифровой подписи. Можно [собрать их самостоятельно](#build).
3. В Chrome откройте `chrome://extensions/`, включите **Режим разработчика**, нажмите **Загрузить распакованное расширение** и выберите папку `extension`.
4. Откройте Codex и нужную страницу в Chrome. Нажмите **Alt + Shift + Y → Поделиться страницей**. При первой передаче Chrome запросит доступ к сайтам. Дождитесь значка **ON**.
5. Проверьте работу на [example.com](https://example.com/) в новом чате Codex.

> Используй chrome_page. Проверь подключение через page_status, прочитай вкладку и назови заголовок и первую ссылку.

### Доступ и отключение

Для переходов между доменами Chrome выдаёт расширению постоянное разрешение на сайты HTTP и HTTPS. Само расширение ограничивает сеанс одной переданной вкладкой. Смена сайта сохраняет доступ. Закрытие вкладки, перезапуск Chrome или разрыв связи завершают сеанс. Для возобновления передайте вкладку заново. Читать можно и в фоне, для действий вкладка должна быть активна в своём окне. Через контекстное меню можно передать только выделенный текст.

**Клики и ввод выполняются без дополнительных запросов расширения.** Другие программы и чаты того же пользователя Windows могут обращаться к мосту во время сеанса. Прочитанный текст может передаваться модели. Не открывайте в переданной вкладке страницы с секретами. Кнопка **Отключить доступ** завершает сеанс. Чтобы убрать постоянное разрешение Chrome, нажмите **Отозвать доступ к сайтам**.

<a id="en"></a>
## English

**Share one Chrome tab with Codex without a time limit.** Ask Codex to find a link in search results, read a passage, submit a search or select a dropdown option. The extension works with page text and controls without taking screenshots.

Filtering runs in the browser. A domain lookup returns matching links. The default read includes up to 500 characters and 8 controls. Use pagination or `view: "full"` for longer pages. See the [MCP tool definitions](src/tools.json) for all 11 tools.

### Install

Use Windows 10/11 x64, Chrome 127 or later and the Codex desktop app with MCP support. Run both apps under the same Windows account. The installer and extension UI are in Russian.

1. Close Codex. [Download the Windows package](https://github.com/Zmitrok62/chrome-page-codex/raw/refs/heads/main/Chrome-Page-Codex-1.4.0-Windows.zip) and extract it to a permanent folder in your user profile.
2. Run `ConnectCodex.exe` as a regular user. Review the paths and choose **OK**. The executables are unsigned. You can also [build from source](#build).
3. Open `chrome://extensions/` in Chrome, enable **Developer mode**, choose **Load unpacked** and select the `extension` folder.
4. Reopen Codex. In Chrome, open [example.com](https://example.com/), press **Alt + Shift + Y** and choose **Поделиться страницей** (Share page). Chrome requests site access on first use. Look for **ON**.
5. Start a new Codex chat and try this prompt.

> Use chrome_page. Check page_status, read the shared tab and tell me its title and first link.

### Access and privacy

Chrome grants persistent HTTP and HTTPS site access so the tab can navigate across domains. The extension limits each session to the shared tab. Sharing continues across websites. Closing the tab, restarting Chrome or losing the bridge connection ends the session. Share the tab again to reconnect. Reading can work in the background. Actions require the tab to be active in its window. Use the context menu to share only selected text.

**The extension does not prompt again for clicks or typing.** Other processes and chats under the same Windows account can use the bridge during a session. Text read from a page may be sent to the model. Keep sensitive pages out of the shared tab. Choose **Отключить доступ** (Stop sharing) to end a session, then **Отозвать доступ к сайтам** (Revoke site access) to remove Chrome's persistent permission.

<a id="build"></a>
## Сборка и удаление / Build and uninstall

Мост использует Chrome Native Messaging, именованный канал Windows и MCP через стандартные потоки. Сетевой порт не открывается. Для сборки запустите в PowerShell из корня проекта следующую команду.

The bridge uses Chrome Native Messaging, a Windows named pipe and MCP over stdio. It opens no network port. Build with the .NET Framework 4.x compiler from the repository root in PowerShell.

```powershell
.\src\build.ps1
```

Для удаления закройте Codex, удалите расширение и только указанные ниже записи, если они относятся к этой установке. Затем удалите папку. При изменении существующего файла настроек установщик сохраняет рядом резервную копию.

To uninstall, close Codex, remove the extension and remove only the entries below if they belong to this installation. Then delete the folder. The installer backs up an existing configuration before editing it.

- Codex — `[mcp_servers.chrome_page]` in `%USERPROFILE%\.codex\config.toml` or `%CODEX_HOME%\config.toml`.
- Chrome — `HKCU\Software\Google\Chrome\NativeMessagingHosts\local.codex.page_helper` → `native.json`.

**SHA-256 · Chrome-Page-Codex-1.4.0-Windows.zip**

```text
8739d51e99f7ec90926191f8b7409ead82e6323f6f54dfbf4e85ecd2483d2665
```
