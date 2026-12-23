# Работа со страницей / Working with a page

[Русский](#ru) · [English](#en) · [README](README.md)

<a id="ru"></a>

## Русский

Пишите задание в чате обычными словами. Названия команд знать не обязательно. Например, если вам нужна цена доставки, можно попросить Codex найти на странице слово «доставка» и показать абзац с ценой.

### Как сократить расход токенов

Если нужна одна ссылка или кнопка, попросите Codex найти её по адресу сайта или по названию. Расширение проверит страницу в Chrome и отправит в чат только результаты поиска. По умолчанию команда `page_read` без фильтра возвращает заголовок, до 500 символов текста и до 8 элементов страницы.

| Что нужно сделать | Какой вызов может использовать Codex |
|---|---|
| Найти на странице упоминание доставки | `page_read {"view":"text","filter":"доставка"}` |
| Найти ссылки на example.com и его поддомены | `page_read {"domain":"example.com"}` |
| Найти кнопку по подписи | `page_read {"filter":"Найти"}` |
| Нажать кнопку, если её подпись уникальна | `page_click {"label":"Найти"}` |
| Показать первые три поля формы | `page_read {"view":"fields","limit":3}` |
| Прочитать до 2 000 символов без списка кнопок и ссылок | `page_read {"view":"text","textLimit":2000}` |
| Получить до 12 000 символов и 120 элементов за один вызов | `page_read {"view":"full"}` |

### Как продолжить поиск

- Поиск по тексту охватывает первые 120 000 символов. За один вызов Codex получает фрагмент длиной до 320 символов вокруг найденного слова. Для следующего совпадения повторите запрос с тем же фильтром и передайте значение `nextOffset` в параметр `offset`.
- Для следующей группы ссылок или кнопок передайте `nextControlOffset` в `controlOffset`. Если на странице нет ссылок на нужный домен, расширение может показать кнопку перехода на следующую страницу в поле `nextPage`. Само расширение её не нажимает.
- Команда `page_click` учитывает регистр букв. Если на странице несколько кнопок с одинаковой подписью, выберите нужную по идентификатору `id` из последнего ответа `page_read`. После нового чтения или действия с элементом прежние идентификаторы перестают работать.

### Как отправить поисковый запрос

Сначала найдите поле поиска через `page_read {"view":"fields"}`. Если у поля указано `searchForm: true`, Codex может ввести запрос и отправить его одним вызовом. В примере замените `FIELD_ID` на идентификатор поля.

```text
page_fill {"id":"FIELD_ID","text":"как прочитать QR-код","submitSearch":true}
```

Перед повторной отправкой проверьте, не открылись ли уже результаты поиска.

<a id="en"></a>

## English

Describe the task in plain language. You don’t need to know the tool names. For example, ask Codex to find the word “shipping” on the page and show you the paragraph that lists the cost.

### Use fewer tokens

If you need one link or button, ask Codex to find it by domain or label. The extension filters the page in Chrome and sends the matches to the chat. By default, `page_read` returns the page title, up to 500 characters of text and up to 8 controls.

| Task | Example tool call |
|---|---|
| Find a passage about shipping | `page_read {"view":"text","filter":"shipping"}` |
| Find links to example.com and its subdomains | `page_read {"domain":"example.com"}` |
| Find a button by label | `page_read {"filter":"Search"}` |
| Click a button with a unique label | `page_click {"label":"Search"}` |
| List the first three form fields | `page_read {"view":"fields","limit":3}` |
| Read up to 2,000 characters without listing controls | `page_read {"view":"text","textLimit":2000}` |
| Read up to 12,000 characters and 120 controls in one call | `page_read {"view":"full"}` |

### Continue a search

- Text search covers the first 120,000 characters. Each call returns up to 320 characters around a match. To get the next match, keep the same filter and pass `nextOffset` as `offset`.
- To get the next group of links or buttons, pass `nextControlOffset` as `controlOffset`. If no link matches the domain, the response may include a `nextPage` control. The extension won’t click it automatically.
- Labels in `page_click` are case-sensitive. If several buttons have the same label, use the `id` of the intended button from the latest `page_read` response. A new read or a control action invalidates earlier IDs.

### Submit a search

Find the search field with `page_read {"view":"fields"}`. If it has `searchForm: true`, Codex can fill it in and submit the query in one call. Replace `FIELD_ID` with the field’s ID.

```text
page_fill {"id":"FIELD_ID","text":"how to read a QR code","submitSearch":true}
```

Check whether the results have loaded before submitting the query again.
