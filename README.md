# Weather+ (RU) для CrossPoint

Русскоязычный плагин погоды для экрана сна **CrossPoint Reader** (Xteink X4 / X4 Pro и др.), основанный на [johnny353535/weather.crosspoint-plugin](https://github.com/johnny353535/weather.crosspoint-plugin).

## Что изменено и добавлено

- Полный перевод интерфейса настроек, дней недели, месяцев и подписей на русский язык (плюс поиск городов Open-Meteo на русском).
- Расширенная информация о текущей погоде:
  - текстовый статус (`Ясно`, `Малооблачно`, `Облачно`, `Пасмурно`, `Туман`, `Морось`, `Дождь`, `Снег`, `Гроза`);
  - «Ощущается как»;
  - скорость и направление ветра (`м/с`, румбы на русском);
  - атмосферное давление в `мм рт. ст.` и влажность в `%`;
  - длительность светового дня (`День Xч YYм`).
- Короткие подписи погоды под почасовыми колонками в вертикальном макете.
- Адаптирована вёрстка под кириллицу и отрицательные двузначные температуры.

## Установка

Установите **Weather+ (RU)** через [Plugin Hub](https://github.com/crosspoint-reader/crosspoint-plugin-hub), либо скачайте архив из [Releases](https://github.com/Le-Maxime/weather-plus.crosspoint-plugin/releases) и скопируйте файлы из `weather-plus.crosspoint-plugin/` в `/.crosspoint/plugins/weather-plus/` на microSD-карте читалки.

## Настройка

1. Откройте веб-интерфейс CrossPoint и перейдите в настройки плагина **Weather+ (RU)**.
2. Найдите и выберите ваш город в поиске.
3. Выберите ориентацию (**Вертикальная** / **Горизонтальная**), формат времени (`24ч` / `12ч` / `Авто`) и единицы температуры (`°C` / `°F`), затем нажмите **Сохранить**.
4. Переведите читалку в режим сна — устройство автоматически загрузит обновлённый экран сна `/sleep.bmp`.

> [!NOTE]
> Убедитесь, что в настройках CrossPoint включён экран сна по изображению (`sleep.bmp`), а при необходимости сделайте резервную копию своей старой картинки сна.

## Примеры

Вертикальный макет (`480×800`):

![Вертикальный макет](./example-vertical.png)

Горизонтальный макет (`800×480`):

![Горизонтальный макет](./example-horizontal.png)

## Свой Cloudflare Worker (опционально)

По умолчанию плагин использует размещённый Cloudflare Worker. При желании вы можете развернуть собственный экземпляр:

```sh
cd worker
npm ci
npm run dev
```

Деплой в ваш аккаунт Cloudflare:

```sh
cd worker
npx wrangler login
npm run deploy
```

После деплоя укажите адрес вашего воркера (с `/weather.bmp` в конце) в `worker_url` в `weather-plus.crosspoint-plugin/config.json` (или в `plugin.js`).

## Приватность

Бэкенд плагина не логирует вашу геолокацию и не сохраняет историю запросов. Cloudflare может кэшировать сгенерированную картинку до 1 часа (`Cloudflare-CDN-Cache-Control: public, max-age=3600`). Open-Meteo может временно сохранять поисковые запросы/координаты в технических логах (подробнее в [условиях Open-Meteo](https://open-meteo.com/en/terms)).

## Источники и лицензии

- Погода и геокодинг: [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Шрифт `Inter` (`worker/src/InterVariable.ttf`): SIL Open Font License ([`worker/src/Inter-LICENSE.txt`](worker/src/Inter-LICENSE.txt)).
- Иконки `Lucide`: лицензия ISC.
