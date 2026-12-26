# ATELIER 8

Редактор планировки квартиры в браузере: чертите комнаты, ставьте двери и окна, расставляйте мебель и сразу видите 3D. Без сервера и регистрации — проект хранится в браузере и скачивается в JSON.

![План и трёхмерная модель квартиры](assets/images/og-cover.png)

Размеры стартового плана сняты с изображения и условны. Для строительных решений нужен обмер.

## Запуск

Нужен Node.js 22 или новее. Зависимости требуются только для тестов и сборки.

```sh
npm start            # http://localhost:8080/Atelier/
```

`index.html` не откроется двойным щелчком: браузеры запрещают модули на `file://`. Для этого есть автономный файл:

```sh
npm install
npm run build        # dist/atelier8-standalone.html
```

## Тесты

```sh
npm install
npx playwright install chromium
npm test             # всё
npm run test:unit    # расчёты, состояние, правила архитектуры
npm run test:e2e     # сценарии, доступность, адаптивность
```

После добавления или удаления модуля выполните `npm run preload`: команда обновит список в `index.html`. Об устаревшем списке сообщит тест.

## Публикация на GitHub Pages

1. Перенесите код в ветку `main`.
2. В репозитории откройте **Settings → Pages** и в поле **Source** выберите **GitHub Actions**.
3. На вкладке **Actions** откройте «Проверка и публикация» и нажмите **Run workflow**. Дальше сайт обновляется при каждом изменении `main`.

Адрес сайта — `https://literarum.github.io/Atelier/`. Если переименуете репозиторий, замените его в `index.html`, `404.html`, `sitemap.xml` и `scripts/serve.mjs`.

Репозиторий публичный. Не добавляйте в него свои JSON-файлы, если в них указан адрес.

## Структура

```
index.html               страница, метаданные, политика безопасности
404.html                 страница для ошибочных адресов
site.webmanifest         установка на домашний экран
sitemap.xml              карта сайта
assets/
  fonts/                 Inter: латиница, кириллица, лицензия OFL
  images/                иконки, обложка для соцсетей, исходный чертёж
  styles/
    tokens.css           цвета, размеры, длительности
    base.css             шрифты и базовые элементы
    layout.css           каркас и точки перелома
    not-found.css        страница 404
    components/          controls, panels, stage, overlays
src/
  main.js                точка входа
  file-guard.js          объяснение при открытии через file://
  core/
    constants.js         настройки, каталог мебели, инструменты
    utils.js             числа, цвета, форматирование
    dom.js               холсты и кадры
    html.js              экранирующие шаблоны и обновление DOM
  data/
    initial-project.js   стартовый план
    reference-image.js   привязка чертежа к метрам
  services/              расчёты без DOM
    geometry.js          пересечения и границы
    walls.js             стены и углы из контуров комнат
    openings.js          двери и окна
    zones.js             составные помещения и площади
    placement.js         поиск места для мебели
    calibration.js       масштаб и сдвиг границ
    diagnostics.js       замечания к плану
    editing.js           операции над проектом
    validation.js        проверка импортируемых данных
    schedule.js          экспликация CSV
    storage.js           localStorage и прежние версии
    download.js          скачивание файлов
  state/
    store.js             проект, выделение, правки
    history.js           отмена и повтор
    autosave.js          сохранение и изменения из другой вкладки
  components/
    dialog.js            модальное окно
    panels.js            выдвижные панели
    toast.js             сообщения
    pointer-gestures.js  мышь, касания, щипок
    library/             каталог, слои
    inspector/           панель свойств
    dialogs/             формы и справка
    plan/                рисование и управление планом
    scene/               3D: камера, модель, WebGL и запасной рендер
  pages/
    studio.js            экран редактора
    project-files.js     импорт, экспорт, восстановление
    shortcuts.js         горячие клавиши
scripts/
  serve.mjs              локальный сервер, повторяющий Pages
  build-standalone.mjs   автономный файл
  update-preload.mjs     список модулей для предзагрузки
tests/
  unit/                  расчёты и архитектура
  e2e/                   сценарии в браузере
docs/                    карта исходника, аудит, план рефакторинга
.github/workflows/       проверка и публикация
```

## Лицензии

Шрифт Inter — SIL Open Font License, текст в `assets/fonts/OFL.txt`. Лицензия на код не выбрана.
