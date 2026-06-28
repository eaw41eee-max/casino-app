# Зелёный стол — тестовая версия для Telegram

Demo-версия казино (Dice, Mines, Blackjack, Crash) без реальных денег —
чтобы показать друзьям/тестерам прямо внутри Telegram.

В этой версии включён `TEST_MODE = true` (в начале `src/CasinoApp.jsx`) —
доступен только Demo-баланс, кнопка "Real" заблокирована с пометкой "скоро".
Когда дойдёте до реального запуска с TON Connect — поменяйте на `false`.

---

## Шаг 1. Залить код на GitHub

Если у тебя ещё нет аккаунта на github.com — зарегистрируйся (бесплатно).

1. Создай новый репозиторий (кнопка "New repository"), например `casino-app`
2. На своём компьютере, в папке с этим проектом:
```bash
git init
git add .
git commit -m "Первая версия казино"
git branch -M main
git remote add origin https://github.com/ТВОЙ_ЛОГИН/casino-app.git
git push -u origin main
```

Если `git` не установлен — скачай с https://git-scm.com и поставь, на Windows
там простой установщик "Next, Next, Next".

---

## Шаг 2. Задеплоить на Vercel

1. Зайди на https://vercel.com, зарегистрируйся **через GitHub** (так Vercel
   сразу увидит твои репозитории, не нужно отдельного пароля)
2. Нажми "Add New" → "Project"
3. Найди свой репозиторий `casino-app` в списке, нажми "Import"
4. Vercel сам распознает, что это Vite-проект — настройки трогать не нужно,
   просто нажми "Deploy"
5. Через 1-2 минуты получишь готовый адрес вида:
   `https://casino-app-твой-логин.vercel.app`

Открой эту ссылку в браузере — должно сразу заработать приложение.
Каждый раз, когда запушишь изменения в GitHub (`git push`), Vercel
автоматически пересоберёт и обновит сайт — больше ничего делать не нужно.

---

## Шаг 3. Зарегистрировать Mini App в Telegram

1. Открой в Telegram бота **@BotFather**
2. Отправь команду `/newapp`
3. Выбери своего бота из списка (например `@Portalsevensevenbot`)
4. BotFather попросит:
   - **Заголовок** — например "Зелёный стол"
   - **Описание** — короткое, например "Demo-казино: Dice, Mines, Blackjack, Crash"
   - **Картинку** (640x360) — можно временно любую, поменяешь позже
   - **GIF-демо** — можно пропустить командой `/empty` или `/skip`, если BotFather предложит
   - **Web App URL** — вставь сюда свою ссылку с Vercel:
     `https://casino-app-твой-логин.vercel.app`
5. BotFather выдаст короткое имя приложения (short_name) и сообщит, что всё готово

---

## Шаг 4. Добавить кнопку запуска в бота (aiogram)

Чтобы у тебя в боте появилась кнопка, открывающая это приложение, добавь
в свой `main.py` что-то в духе:

```python
from aiogram.types import WebAppInfo, InlineKeyboardMarkup, InlineKeyboardButton

WEBAPP_URL = "https://casino-app-твой-логин.vercel.app"

def casino_keyboard():
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(
            text="🎰 Открыть казино",
            web_app=WebAppInfo(url=WEBAPP_URL)
        )]
    ])

@dp.message(Command("casino"))
async def open_casino(message: types.Message):
    await message.answer("Жми, чтобы открыть демо-казино:", reply_markup=casino_keyboard())
```

После этого команда `/casino` в твоём боте покажет кнопку, которая открывает
приложение прямо внутри Telegram (как Mini App, не в браузере).

---

## Локальная проверка перед деплоем (по желанию)

Если хочешь посмотреть на своём компьютере перед тем как пушить на GitHub:

```bash
npm install
npm run dev
```
Откроется адрес типа `http://localhost:5173` — это будет работать в обычном
браузере (без Telegram-специфичных вещей вроде темы, но игры и логика будут
полностью рабочими).

---

## Что важно помнить

- Это **demo-версия без реальных денег** — баланс хранится только в памяти
  браузера каждого пользователя и сбрасывается при перезагрузке страницы
- Когда будешь готов подключать настоящий TON Connect и реальные ставки —
  потребуется отдельный бэкенд-сервер (см. файлы `ton_deposit.py`,
  `dice_game.py`, `mines_game.py`, `blackjack_game.py`, `crash_game.py` —
  это уже готовая и протестированная серверная логика для каждой игры)
