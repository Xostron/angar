# Socket.IO клиент PC (связь с Tenta)

Клиентская часть постоянного канала связи PC-терминала (ангара) с сервером
`tenta_back`. Позволяет:

- получать команды управления с админки **с гарантией доставки** (в том числе
  накопленные, пока терминал был offline);
- передавать состояние складов (`pc:state`) без ожидания HTTP-запроса;
- подтверждать живость терминала (`pc:heartbeat`) - админка видит `online`.

Серверная часть и протокол описаны в `tenta_back/src/socket/README.md`.

## Запуск

Клиент поднимается вместе с сервером в `src/bin/www`:

```js
const pcClient = require('@socket/client');

pcClient.init(); // подключение + автопереподключение
// при остановке процесса:
pcClient.close();
```

Локальный хост (`IP = 127.0.0.1 | localhost`) не подключается без кода PC:
терминал идентифицируется кодом (`data/config.json` → `code`), а IP — резервный
признак для старых терминалов с публичным адресом (см. `API_URI`).

### Переменные окружения

Из окружения задаются только адрес сервера и параметры идентификации/отладки.
Остальные настройки клиента — константы в `src/socket/client/config.js`.

| Переменная  | По умолчанию | Назначение                                               |
| ----------- | ------------ | -------------------------------------------------------- |
| `API_URI`   | —            | Адрес сервера Tenta (Socket.IO — тот же хост без `/api/`) |
| `IP`        | —            | IP терминала (резервная идентификация на Tenta)          |
| `PC_TOKEN`  | —            | Общий токен PC (если задан на сервере — обязателен)      |

Режим связи (`ONLY_SOCKET` — состояние только по сокету, HTTP `angar/state`
не используется) и локальные подключения (`ALLOW_LOCAL`) — константы
`config.js`, а не переменные окружения. Переопределить их можно только
программно (эмулятор: `PC_ONLY_SOCKET`, `PC_ALLOW_LOCAL`, флаг `--strict`).

Константы клиента (`config.js`): namespace `/pc`, путь `/socket.io`,
`pc:heartbeat` — 30000 мс, ожидание ack — 10000 мс, переподключение —
5000…30000 мс, лимит консолей — 5, ширина кадра — 1280 px, качество JPEG — 70.
Оболочка консоли — `SHELL` агента или `/bin/bash`.
pcId берётся из `data/pc.json` (эмулятор подставляет свой через `--pcid`),
код PC — из `data/config.json` (`GET|POST /api/web/service/config`).

Скриншот рабочего стола и консоль разрешены всегда: утилита захвата, `DISPLAY`
и cookie X11 определяются автоматически при каждом снимке.

Пример: `API_URI='https://tenta-api.flet.su/api/'` — клиент подключится к
`https://tenta-api.flet.su/pc` (суффикс `/api` отбрасывается).

```
API_URI='https://tenta-api.flet.su/api/'
IP='10.20.77.22'
PC_TOKEN='<токен с сервера Tenta>'
```

## События

### PC → Tenta

| Событие              | Payload                                                     | Ответ                                          |
| -------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| `pc:heartbeat`      | `{ date }`                                                  | `{ ok: true, date }`                           |
| `pc:state`          | `{ data: [{ key, value, owner }], type, timezone, offset }` | `{ ok, type, count, date }`                    |
| `pc:screenshot`     | `{ data: base64, mime, width, height, size, date }`         | `{ ok: true, url, size, width, height, date }` |
| `pc:error`          | `{ message }` (диагностика)                                 | —                                              |
| `pc:terminal:data`  | `{ sid, data }` — вывод PTY (stdout+stderr)                 | —                                              |
| `pc:terminal:exit`  | `{ sid, code, signal, reason, date }`                       | —                                              |
| `pc:terminal:error` | `{ sid, error }`                                            | —                                              |

`type = 'init'` — первый пул данных после перезапуска (сервер заменяет состояние),
`type = 'update'` — только изменения.

`pc:screenshot` — скриншот рабочего стола (JPEG/PNG в base64). Сервер Tenta
сохраняет кадр (см. `tenta_back/src/tool/pc/screen`) и возвращает ссылку в `url`.

### Tenta → PC

| Событие               | Payload                                   | Подтверждение                                           |
| --------------------- | ----------------------------------------- | ------------------------------------------------------- |
| `pc:welcome`         | `{ pcId, code, ip, socketId, namespace, date }` | —                                                       |
| `pc:command`         | `{ id, pcId, ip, code, data, date }`      | `{ ok: true, code, data }` / `{ ok: false, error }`     |
| `pc:error`           | `{ message }`                             | —                                                       |
| `pc:terminal:open`   | `{ sid, cols, rows, shell }`              | `{ ok, sid, shell, cwd, pty }` / `{ ok: false, error }` |
| `pc:terminal:input`  | `{ sid, data }`                           | —                                                       |
| `pc:terminal:resize` | `{ sid, cols, rows }`                     | —                                                       |
| `pc:terminal:close`  | `{ sid }`                                 | —                                                       |

## Консоль Tenta (shell на PC)

Администратор открывает `/other/terminal` на сервере Tenta, сервер ретранслирует
поток в PC (namespace `/pc`, события `pc:terminal:*`), а оболочка запускается
**здесь** - на терминале, через `node-pty`. Tenta не имеет доступа к файловой
системе PC: всё выполняется локально под пользователем агента (pm2).

- `pc:terminal:open` — запуск оболочки (`PTY`, `xterm-256color`, логин-шелл `-l`,
  рабочая папка — домашняя папка агента). Ответ приходит в ack.
- `pc:terminal:input` — данные клавиатуры пишутся в PTY как есть (стрелки,
  `Tab`, `Ctrl+C`, вставка).
- `pc:terminal:resize` — `pty.resize(cols, rows)`, приложение получает `SIGWINCH`.
- `pc:terminal:close` — `pty.kill()`; оболочка также закрывается сама по `exit`.
- Вывод PTY склеивается за 8 мс и уходит в `pc:terminal:data`, чтобы не забивать
  сокет мелкими пакетами.
- При потере связи с Tenta все консоли закрываются (`terminal.drop`), чтобы не
  оставлять висящие оболочки.

Установка на PC (нативный модуль, требуется сборка под текущую версию Node):

```bash
npm i node-pty
npm rebuild node-pty   # после обновления Node
pm2 restart all

npm install-scripts approve node-pty@1.1.0
```

Если модуль не собрался, агент продолжает работать: на `pc:terminal:open` вернётся
ошибка «node-pty не установлен на PC».

## Идентификация

Порядок, используемый сервером: `auth.pcId` → `auth.code` → `auth.ip` → IP соединения.
Клиент передаёт:

- `code` — из `data/config.json` (основной идентификатор, работает за NAT);
- `pcId` — из `data/pc.json` (терминал получает раму при инициализации);
- `ip` — `process.env.IP` (резерв для старых терминалов);
- `token` — `PC_TOKEN`.

HTTP-запросы к Tenta передают те же признаки заголовками `code`, `pcid`, `ip`
(см. `@tool/api`). Смена кода (`POST /api/web/service/code` или команда
`set_code`) очищает локальную структуру, перезаписывает `data/config.json`,
заново запрашивает конфигурацию и переподключает сокет с новым кодом.

## Обработка команд

Команды выполняет общий модуль `@tool/command/tenta` — тот же, что обслуживает
HTTP `POST /api/tenta/write/:code`, поэтому поведение каналов одинаковое.

### Команды управления оборудованием

| Код        | Действие                                   |
| ---------- | ------------------------------------------ |
| `section`  | настройки секции                           |
| `automode` | авторежим                                  |
| `start`    | пуск/останов                               |
| `product`  | настройки продукта                         |
| `sensor`   | настройки датчиков                         |
| `setting`  | настройки (Tenta присылает код `wSetting`) |
| `fan`      | управление вентиляторами                   |
| `valve`    | управление клапанами                       |
| `reset`    | сброс аварий                               |
| `tune`     | калибровка                                 |
| `warming`  | прогрев                                    |
| `zero`     | обнуление                                  |

### Сервисные команды терминала

Коды совпадают с маршрутами `GET|POST /api/web/service/*` — одна и та же команда
доступна и по HTTP (`POST /api/tenta/write/:code`), и по сокету. Параметры
передаются в `data`, результат возвращается в `data` подтверждения.

| Код               | Параметры `data`                       | Действие                                                  |
| ----------------- | -------------------------------------- | --------------------------------------------------------- |
| `restart`         | —                                      | перезапуск приложения PC (`pm2 restart`)                 |
| `update`          | —                                      | обновление ПО PC (git pull, npm install, сборка)         |
| `upt_soft`        | —                                      | синоним `update`                                          |
| `reboot`          | —                                      | перезагрузка PC                                           |
| `shutdown`        | —                                      | выключение PC                                             |
| `pm2`             | `{ code }`                             | `start/stop/restart/reload/delete/save/flush/status/list` |
| `build`           | —                                      | сборка проекта (`npm install && npm run build`)           |
| `net_info`        | —                                      | интерфейсы, MAC-адреса, порты ttyS                        |
| `set_ip`          | `{ ip }`                               | смена IP терминала                                        |
| `auto_login`      | `{ flag }`                             | автологин вкл/выкл                                        |
| `reload_net`      | —                                      | перезапуск сети (NetworkManager)                          |
| `wifi`            | — / `{ bssid, ssid, password }`        | список сетей либо подключение                             |
| `disconnect_wifi` | —                                      | отключение от WiFi                                        |
| `switching`       | `{ type: wifi\|wwan, state: on\|off }` | включение/выключение радио                                |
| `eth`             | — / `{ mode, ip, mask, gateway, dns }` | текущие настройки либо установка Ethernet                 |
| `ping`            | `{ host }` или `{ hosts: [] }`         | проверка доступности адресов                              |
| `sync_time`       | —                                      | синхронизация времени через интернет                      |
| `set_time`        | `{ dt: 'YYYY-MM-DD HH:MM:SS' }`        | установка даты и времени                                  |
| `timezone`        | — / `{ zone }`                         | текущая зона и список либо установка зоны                 |
| `keyboard`        | `{ value: true\|false }`               | экранная клавиатура                                       |
| `stat`            | — / `{ clear: true }`                  | статистика логов либо её очистка                          |
| `settings`        | — / `{ save: true }`                   | загрузка либо сохранение настроек на Tenta                |
| `init`            | —                                      | повторный запрос конфигурации у Tenta                     |
| `set_code`        | `{ code }`                             | смена кода PC: очистка структуры и повторный запрос рамы  |
| `close_chrom`     | —                                      | закрытие браузера (киоск)                                 |
| `screenshot`      | `{ width, quality }` (необязательно)   | скриншот рабочего стола (событие `pc:screenshot`)        |

После успешной команды изменения настроек клиент сразу инициирует передачу
состояния (`@tool/state/client`), чтобы админка увидела результат. Сервисные
команды состояние не меняют и дополнительной передачи не вызывают.

### Гарантия доставки и повторы

Сервер отправляет команды «как минимум один раз» (at-least-once): при отсутствии
подтверждения команда остаётся в очереди и приходит повторно. Клиент хранит
идентификаторы выполненных команд (30 минут, до 500 записей) и на повтор
отвечает `{ ok: true, duplicated: true }` без повторного выполнения.

Отказ выполнения (`{ ok: false, error }`) — окончательный результат: Tenta помечает
команду выполненной с ошибкой и не отправляет её повторно. Команды, которые не
удалось доставить (PC offline, нет подтверждения), остаются в очереди и приходят
снова — клиент на повтор отвечает `{ ok: true, duplicated: true }`.

## Скриншот рабочего стола

Команда `screenshot` (или прямой вызов `require('@socket/client/screen')()`):

1. снимок экрана — `src/tool/screen`:
    - Windows — PowerShell `capture.ps1` (`System.Drawing`, все мониторы, DPI-aware);
    - Linux (X11) — первая доступная утилита из списка: `scrot`, `maim`,
      `import` (ImageMagick), `gnome-screenshot`, `xfce4-screenshooter`,
      `spectacle` (KDE), `grim` (Wayland), `ffmpeg` (`x11grab`), `xwd` (x11-apps,
      преобразуется через `convert`/`ffmpeg`);
    - `DISPLAY` берётся по живому сокету `/tmp/.X11-unix/X0…` (агент обычно
      работает вне графической сессии). Cookie перебираются по очереди до первого
      рабочего:
      `/var/run/lightdm/root/:0`, `/var/lib/lightdm/.Xauthority`,
      `/run/user/<uid>/{gdm,xauth,}/Xauthority`, `~/.Xauthority`,
      `/home/*/.Xauthority`, последняя попытка — без cookie (после
      `xhost +SI:localuser:root`). Это позволяет снимать экран, когда агент
      запущен под pm2/systemd от root вне графической сессии;
2. масштабирование до 1280 px по ширине, сжатие JPEG с качеством 70 %
   (`convert`, при его отсутствии — `ffmpeg`; без конвертеров кадр уходит как есть);
3. отправка события `pc:screenshot` (base64) с ожиданием подтверждения 30 с.

```bash
sudo apt install scrot   # или imagemagick (import/convert), maim, x11-apps (xwd)
```

Проверить, что уже установлено на PC:

```bash
command -v scrot maim ffmpeg import gnome-screenshot xfce4-screenshooter spectacle grim xwd
```

Проверить доступ к экрану из-под того же пользователя, что запускает агент:

```bash
echo $DISPLAY; ls /tmp/.X11-unix/          # :0 и X0 - сессия есть
ls /run/user/*/gdm/Xauthority /home/*/.Xauthority
DISPLAY=:0 XAUTHORITY=/home/<user>/.Xauthority scrot /tmp/test.jpg
```

Если агент работает от root, а сессия принадлежит обычному пользователю, одного
`DISPLAY` мало — нужен cookie (`XAUTHORITY`) либо разрешение на уровне X:

```bash
xhost +SI:localuser:root    # в графической сессии пользователя, снимает проверку cookie
```

Кадры складываются в `PATH_DATA/screen` (хранятся последние 5). Снимок возможен
только в интерактивной сессии пользователя PC (при запуске службой Windows кадр
будет пустым).

## Эмулятор PC (консоль)

`src/socket/client/emulate.js` — подключение к Tenta как PC-терминала и проверка
управления без реального ангара:

```bash
node src/socket/client/emulate.js           # подключиться, команды не выполнять
node src/socket/client/emulate.js --exec    # выполнять команды на этом PC
node src/socket/client/emulate.js --local   # без Tenta: команды вводятся в консоли
node src/socket/client/emulate.js --ip 10.20.77.22 --pcid <id> --strict
```

Команды консоли: `help`, `state [json]`, `shot`, `send <code> [json]`,
`ack on|off` (проверка повторной доставки: ack не отправляется),
`exec on|off` (выполнять команды Tenta или только принимать), `quit`.

`--strict` запрещает подключение с локального хоста (`PC_ALLOW_LOCAL=0`).

## Передача состояния

`src/tool/state/client` (цикл `loopState`, период `PERIOD_STATE`) собирает данные
и вызывает `transmit()`:

1. канал готов (`init` + `pc:welcome`) — состояние уходит событием `pc:state`
   с ожиданием подтверждения;
2. сокет недоступен или не подтвердил — резервный HTTP
   `POST {API_URI}angar/state` (поведение до внедрения сокета);
3. `PC_ONLY_SOCKET=1` — HTTP-канал отключён: при недоступном сокете состояние
   не отправляется (`transport: 'none'`), накопленные данные остаются в
   аккумуляторе и уходят после переподключения. Цикл при этом не пишет ошибок,
   а раз в минуту сообщает об ожидании канала.

Вызовы сериализуются: `prepare()` изменяет аккумулятор `store.hub`, поэтому
параллельная сборка состояния недопустима.

## Структура

```
src/socket/client/
├─ index.js       подключение, автопереподключение, heartbeat, emit с ack
├─ config.js      константы клиента и адрес из API_URI, pcId из data/pc.json
├─ command/       обработка pc:command, защита от повторов, режим эмуляции
├─ state/         отправка pc:state и резервный HTTP-канал
├─ screen/        скриншот рабочего стола (pc:screenshot)
├─ terminal/      консоль Tenta: node-pty, поток pc:terminal:*
├─ emulate.js     консольный эмулятор PC-терминала
└─ log/           логи с префиксом PC->Tenta (socket)
```

Общий обработчик команд: `src/tool/command/tenta` (HTTP + socket.io),
сервисные команды — `src/tool/command/service`.

```
src/tool/screen/           захват экрана (capture.ps1, X11-утилиты)
```

## Диагностика

Все сообщения клиента имеют префикс `PC->Tenta (socket)`:

```
PC->Tenta (socket): Подключение к Tenta: https://tenta-api.flet.su/pc
PC->Tenta (socket): PC подключен к Tenta: 10.20.77.22, pcId 6ac8...
PC->Tenta (socket): Команда выполнена: automode (665f...)
PC->Tenta (socket): Команда выполнена: net_info (666f...)
PC->Tenta (socket): Скриншот отправлен: 1280x720, 186 КБ
PC->Tenta (socket): Соединение с Tenta потеряно: transport close
```

Если терминал не подключается:

- `Не удалось подключиться к Tenta: ...` — проверьте доступность адреса из
  `API_URI`, порт и путь `/socket.io` (nginx должен проксировать upgrade-заголовки);
- `PC не найден` в `pc:error` — на Tenta нет документа `pc` с таким `pcId`/`ip`;
- `Неверный токен PC` — не совпадает `PC_TOKEN` на сервере и терминале;
- `IP 127.0.0.1 не является публичным` — терминал запущен на локальном хосте
  (для эмулятора: `PC_ALLOW_LOCAL=1`);
- `Нет утилиты захвата экрана` — установите утилиту снимка: `sudo apt install scrot`
  (или `imagemagick` — даёт `import` и `convert`, или `maim`); на Windows проверьте
  доступность PowerShell;
- `Нет доступа к графической сессии X11` — утилиты установлены, но не могут открыть
  экран (`unable to open display ''`, `Can't open display`, `Invalid MIT-MAGIC-COOKIE-1 key`,
  `Authorization required`, `No protocol specified`). Проверьте на PC:
  `echo $DISPLAY`, `ls /tmp/.X11-unix/`, `ls /run/user/*/gdm/Xauthority`. Агент сам
  перебирает cookie, поэтому на терминале достаточно найти рабочий:
  ```bash
  for f in /var/run/lightdm/root/:0 /var/lib/lightdm/.Xauthority /home/*/.Xauthority; do
    DISPLAY=:0 XAUTHORITY="$f" scrot /tmp/test.jpg 2>/dev/null && echo "OK: $f" && break
  done
  ```
  Если ни один cookie не подошёл, разрешите доступ на уровне X: выполните
  `xhost +SI:localuser:root` в графической сессии пользователя (агенту cookie
  тогда не нужен) либо запускайте pm2 от пользователя сессии
  (`sudo -u <user> pm2 ...`);
