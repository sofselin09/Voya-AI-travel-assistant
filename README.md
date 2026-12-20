# Voya — AI travel assistant

Адаптивный лендинг по авторским фреймам Figma 1440 и 390. HTML, CSS, JavaScript без сборщика и сторонних зависимостей; оригинальная графика, локальные шрифты Montserrat, Playfair Display и Inter.

## Запуск

Откройте `index.html` или запустите статический сервер:

```sh
python3 -m http.server 8000
```

Откройте http://localhost:8000.

## Структура

- `index.html` — восемь блоков, отдельные композиции для desktop и mobile.
- `layout.css` — геометрия и типографика слоёв из Figma.
- `styles.css` — адаптивность, 3D-карусель и flip-карточки.
- `app.js` — раскрытие карусели при прокрутке, мобильный свайп, переворот по клику/тапу, FAQ.
- `assets/` — оригинальные изображения и SVG из Figma, локальные шрифты Google Fonts (SIL Open Font License).

Кнопки «Демо-версия» ведут к демонстрационному диалогу на лендинге. Реальный AI-сервис и бронирования пока не подключены.

## Публикация

GitHub → Settings → Pages → Deploy from a branch → main / (root) → Save.
