# Дах

![Ролик: курсор гортає сайт від світанку до ночі, пересуває сонце над дахом, обирає пакет панелей і вимикає світло в районі](docs/demo.webp)

Односторінковий сайт для компанії, яка ставить сонячні станції на приватні будинки. Скрол проводить один день над 3D-будинком, від світанку до ночі: відвідувач бачить, як працюють панелі, обирає пакет, вимикає світло в районі й замовляє розрахунок.

## Технології

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/three.js-black?style=for-the-badge&logo=threedotjs&logoColor=white)
![Sass](https://img.shields.io/badge/sass-CC6699?style=for-the-badge&logo=sass&logoColor=white)
![React Hook Form](https://img.shields.io/badge/react_hook_form-EC5990?style=for-the-badge&logo=reacthookform&logoColor=white)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)

## Запуск

```bash
npm install
npm run dev
```

| Команда | Що робить |
|---|---|
| `npm run build` | Збирає сайт у `dist` |
| `npm run check` | Перевіряє типи й ESLint |
| `npm run format` | Форматує код |

## Структура

| Папка в `src` | Що всередині |
|---|---|
| `pages` | Сторінка сайту |
| `components` | Секції сторінки, кожна у своїй папці разом зі стилями; спільні елементи в `ui` і `layout` |
| `contexts` | Спільний стан: вибір відвідувача, меню, 3D-сцена |
| `hooks` | Логіка секцій і їхній зв'язок зі сценою |
| `scene` | Three.js: будинок, світло, камера і 3D-частина кожної секції |
| `services` | Відправка заявки |
| `constants`, `types`, `lib` | Тексти й налаштування, типи, малі функції |
| `styles` | Кольори й розміри, міксини, спільні стилі |

React відповідає за текст, форму й стан. 3D-сцена про React не знає: секція під'єднує до неї свою частину через `useSectionScene`, а те, що змінюється на кожному кадрі, сцена пише прямо в елементи.
