const reboot = require('@tool/scripts/reboot');
const shutdown = require('@tool/scripts/shutdown');
const updateSoft = require('@tool/scripts/update');
const pm2 = require('@tool/scripts/pm2');
const rebuild = require('@tool/scripts/rebuild');
const get_net_info = require('@tool/scripts/get_net_info');
const set_new_ip = require('@tool/scripts/set_new_ip');
const close_chrom = require('@tool/scripts/close_chrom');
const auto_login = require('@tool/scripts/auto_login');
const reload_net = require('@tool/scripts/reload_net');
const network = require('@tool/scripts/network');
const eth = require('@tool/scripts/eth');
const time = require('@tool/scripts/time');
const statistic = require('@tool/scripts/statistic');
const ping = require('@tool/scripts/ping');
const screenshot = require('@socket/client/screen');
const api = require('@tool/api');
const { init: initConfig } = require('@tool/init');
const setCode = require('@tool/init/set_code');
const { data: store, dataDir } = require('@store');
const { readOne, writeSync } = require('@tool/json');

// Флаг из команды: true/false, 1/0, on/off
function bool(value, def = false) {
	if (value === undefined || value === null || value === '') return def;
	if (typeof value === 'boolean') return value;
	return ['1', 'true', 'on', 'yes', 'да'].includes(
		String(value).trim().toLowerCase(),
	);
}

// Часовой пояс PC: текущая зона, смещение и список доступных
async function timezoneInfo() {
	const zones = await time.zones();
	const current = time.systemZone();
	return { current, offset: time.zoneOffsetMin(current), zones };
}

// Сохранение настроек PC на Tenta (retain)
function saveSettings() {
	const config = {
		method: 'POST',
		url: 'angar/retain',
		data: { retain: JSON.stringify(store.retain) },
	};
	return api(config).then(() => ({ result: 'ok' }));
}

// Загрузка настроек PC с Tenta (retain)
async function getSettings() {
	const config = {
		method: 'GET',
		url: 'angar/retain',
	};
	const response = await api(config);
	const retain = response?.data?.retain;
	if (!retain) throw new Error('Нет сохраненных данных');
	store.retain = JSON.parse(retain);
	return { result: 'ok' };
}

/**
 * Сервисные команды PC (обслуживание терминала, без изменения retain).
 * Коды совпадают с маршрутами /api/web/service/*, поэтому команду можно
 * выполнить как по HTTP (POST /api/tenta/write/:code), так и по socket.io
 * (событие pc:command, поле code).
 *
 * Все обработчики получают data - параметры команды из Tenta.
 */
const service = {
	// Перезапуск приложения PC (pm2 restart)
	restart: () => pm2('restart'),
	// Обновление ПО PC (git pull, npm install, сборка, перезапуск pm2)
	update: () => updateSoft(),
	// Синоним update (маршрут /api/web/service/upt_soft)
	upt_soft: () => updateSoft(),
	// Перезагрузка PC
	reboot: () => reboot(),
	// Выключение PC
	shutdown: () => shutdown(),
	// Команды pm2: start|stop|restart|reload|delete|save|flush|status|list
	pm2: (data) => pm2(data?.code ?? 'restart'),
	// Сборка проекта (npm install && npm run build)
	build: () => rebuild(),
	// Сеть: интерфейсы, MAC-адреса и порты ttyS
	net_info: () => get_net_info(),
	// Установка нового IP терминала { ip }
	set_ip: (data) => {
		if (!data?.ip) throw new Error('Не передан IP');
		return set_new_ip(data.ip);
	},
	// Автологин { flag: true|false }
	auto_login: (data) => auto_login(bool(data?.flag, true)),
	// Перезапуск сети (NetworkManager)
	reload_net: () => reload_net(),
	// WiFi: без ssid - список сетей, с ssid - подключение { bssid, ssid, password }
	wifi: (data) =>
		data?.ssid
			? network.wifi_connect(data.bssid, data.ssid, data.password)
			: network.wifi_list(),
	// Отключение от WiFi
	disconnect_wifi: () => network.disconnect_wifi(),
	// Включение/выключение радио { type: wifi|wwan, state: on|off }
	switching: (data) =>
		network.switching(data?.type ?? 'wifi', data?.state ?? 'on'),
	// Ethernet: без mode - текущие настройки, с mode - установка
	eth: (data) => (data?.mode ? eth.manager(data) : eth.info()),
	// Проверка доступности адресов { host } или { hosts: [] }
	ping: (data) => {
		const hosts = data?.hosts ?? data?.host;
		if (!hosts) throw new Error('Не переданы адреса');
		return ping.ping(hosts);
	},
	// Синхронизация времени через интернет
	sync_time: () => time.sync(),
	// Установка даты и времени { dt: 'YYYY-MM-DD HH:MM:SS' }
	set_time: (data) => time.set(data?.dt),
	// Часовой пояс: без zone - текущая зона и список, с zone - установка
	timezone: (data) => (data?.zone ? time.setZone(data.zone) : timezoneInfo()),
	// Статистика логов: без clear - информация, с clear: true - очистка
	stat: (data) => (bool(data?.clear) ? statistic.clear() : statistic.info()),
	// Настройки PC на Tenta: без save - загрузка, с save: true - сохранение
	settings: (data) => (bool(data?.save) ? saveSettings() : getSettings()),
	// Запрос конфигурации склада у Tenta (по коду PC)
	init: () => initConfig(),
	// Смена кода PC { code }: очистка структуры, запись config.json, запрос конфигурации
	set_code: (data) => {
		if (!data?.code) throw new Error('Не передан код PC');
		return setCode(data.code);
	},
	// Закрытие браузера (киоск)
	close_chrom: () => close_chrom(),
	// Скриншот рабочего стола: кадр уходит на Tenta событием pc:screenshot
	screenshot: (data) => screenshot(data),
	// Обновлённая погода от Tenta: { temp, humidity, weather, code, forecast, update }
	weather: (data) => weather(data),
};

/**
 * Обновление погоды в store (данные приходят от Tenta по сокету либо HTTP).
 * Главный цикл каждый проход читает data/weather.json (readAll -> obj.data.weather),
 * поэтому свежие данные сразу попадают в карточку склада и в расчёт датчиков.
 * @param {Object} data Данные погоды { temp, humidity, weather, code, forecast, update }
 * @returns {Object} { result: 'ok' }
 */
async function weather(data) {
	if (!data || typeof data !== 'object')
		throw new Error('Не переданы данные погоды');

	const doc = await readOne('weather');

	// Сохраняем поля, которых нет в команде (latitude/longitude/forecast_raw)
	const next = {
		...(doc && typeof doc === 'object' && !Array.isArray(doc) ? doc : {}),
		temp: data.temp ?? null,
		humidity: data.humidity ?? null,
		weather: data.weather ?? '',
		code: data.code ?? 0,
		forecast: Array.isArray(data.forecast) ? data.forecast : [],
		update: data.update ?? new Date().toISOString(),
	};

	// writeSync иначе пишет только каждый 10-й цикл
	writeSync({ weather: next }, dataDir, null, true);

	// Аккумулятор погоды в store (может быть не инициализирован)
	store.data ??= {};
	store.data.weather = next;

	return { result: 'ok' };
}

module.exports = service;
