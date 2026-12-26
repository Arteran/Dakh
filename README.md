# Дах

Односторінковий сайт для компанії, яка ставить сонячні станції на приватні будинки. Скрол проводить один день над 3D-будинком, від світанку до ночі: відвідувач бачить, як працюють панелі, обирає пакет, вимикає світло в районі й замовляє розрахунок.

## Демо

https://github.com/user-attachments/assets/1e40431a-0df6-4e84-9913-0e00a980fcef

## Технології

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/three.js-black?style=for-the-badge&logo=threedotjs&logoColor=white)
![Sass](https://img.shields.io/badge/sass-CC6699?style=for-the-badge&logo=sass&logoColor=white)
![React Hook Form](https://img.shields.io/badge/react_hook_form-EC5990?style=for-the-badge&logo=reacthookform&logoColor=white)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)

## Як запустити

Потрібен Node.js 22.13 або новіший.

1. Клонуйте репозиторій:

   ```bash
   git clone https://github.com/Arteran/Dakh.git
   cd Dakh
   ```

2. Встановіть залежності:

   ```bash
   npm install
   ```

3. Запустіть сайт і відкрийте http://localhost:5173:

   ```bash
   npm run dev
   ```

## Можливості

- **День за один скрол.** Сонце сходить, панелі лягають на дах, настає вечір, а потім ніч.
- **Будинок можна крутити.** Його видно з усіх боків, досить потягнути мишкою або пальцем.
- **Сонце на повзунку.** Відвідувач пересуває його від 8:00 до 16:00 і бачить, як тінь рухається по обох схилах.
- **Три пакети.** 6, 12 або 18 панелей можна вибрати у списку або просто на даху. Видно, які прилади живить кожен пакет.
- **Вимкнення світла.** Одна кнопка гасить увесь район, а будинок далі живиться від батареї.
- **Форма розрахунку.** Пам'ятає вибраний пакет і перевіряє адресу й телефон.
- **Будь-який екран.** Сайт працює на телефоні, планшеті й комп'ютері та зважає на налаштування «менше руху».

> Форма ще не під'єднана до сервера, тож дані нікуди не надсилаються. Телефон і місто на сайті вигадані.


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

