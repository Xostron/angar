const equip = require('./equipment');
const express = require('express');
const { serviceLog } = require('@root/stat/activity');
const {
	net_info,
	set_ip,
	reload,
	shutdown,
	upt_soft,
	pm2_cmd,
	pm2Log,
	build,
	autoLogin,
	reload_netmanager,
	wifi_list,
	wifi_connect,
	eth_info,
	eth_manager,
	ping,
	file,
	sync_time,
	set_time,
	timezoneInfo,
	timezoneSet,
	disconnect_wifi,
	switching,
	getConfig,
	setConfig,
	setPcCode,
	statClear,
	statInfo,
	saveSettings,
	getSettings,
	close_chrom,
} = require('./services');

function service(router) {
	const serviceRouter = express.Router(); // api/web/service
	// Логирование ошибок любого запроса service: если ответ содержит ошибку
	// (статус >= 400 либо поле error/txt), печатаем её в лог.
	serviceRouter.use(errorLog);
	router.use('/service', serviceRouter);
	// Текущий IP и Mac-адрес
	serviceRouter.get('/net_info', net_info());
	// Установить IP
	serviceRouter.post(
		'/set_ip',
		log('network', (req) => `Установка IP: ${req.body?.ip ?? ''}`, (req) => req.body?.ip),
		set_ip(),
	);
	// Перезагрузка PC
	serviceRouter.get('/reboot', log('pc', 'Перезагрузка PC'), reload());
	// Выключение PC
	serviceRouter.get('/shutdown', log('pc', 'Выключение PC'), shutdown());
	// Обновить оборудование
	serviceRouter.get('/equipment', log('config', 'Обновление конфигурации оборудования'), equip());
	// Запрос конфигурации у AdminServer (синоним /equipment, единое имя для PC/Tenta)
	serviceRouter.get('/init', log('config', 'Запрос конфигурации оборудования'), equip());
	// Обновить ПО
	serviceRouter.get('/upt_soft', log('soft', 'Обновление ПО'), upt_soft());
	// pm2 restart
	serviceRouter.get(
		'/pm2/:code',
		log('soft', (req) => `PM2: ${req.params.code}`, (req) => req.params.code),
		pm2_cmd(),
	);
	// npm install && npm run build
	serviceRouter.get('/build', log('soft', 'Сборка проекта'), build());
	// Лог PC (снимок вывода `pm2 logs`)
	serviceRouter.get('/log', pm2Log());
	// AutoLogin On/Off
	serviceRouter.get(
		'/auto_login/:flag',
		log('pc', (req) => `AutoLogin: ${req.params.flag}`),
		autoLogin(),
	);
	// Перезапуск сети
	serviceRouter.get('/reload_net', log('network', 'Перезагрузка сети'), reload_netmanager());
	// Список доступных wifi точек доступа
	serviceRouter.get('/wifi', wifi_list());
	// Подключение к wifi точке доступа
	serviceRouter.post(
		'/wifi',
		log('network', (req) => `WiFi: подключение ${req.body?.ssid ?? ''}`, (req) => req.body?.ssid),
		wifi_connect(),
	);
	// Отключение от wifi точке доступа
	serviceRouter.post('/disconnect_wifi', log('network', 'Отключение WiFi'), disconnect_wifi());
	// Переключение интерфейса включение или выключение
	serviceRouter.post(
		'/switching',
		log('network', (req) => `WiFi: ${req.body?.state === 'on' ? 'включение' : 'выключение'}`),
		switching(),
	);
	// Информация о сетевых интерфейсах
	serviceRouter.get('/eth', eth_info());
	// Проверка доступности устройств по IP/домену
	serviceRouter.post('/ping', ping());
	// Управление сетевыми интерфейсами
	serviceRouter.post(
		'/eth',
		log('network', (req) => `Настройка Ethernet: ${req.body?.mode ?? ''}`, (req) => req.body?.ip),
		eth_manager(),
	);
	// Синхронизировать время через интернет
	serviceRouter.get('/sync_time', log('pc', 'Синхронизация времени'), sync_time());
	// Установить время и дату вручную
	serviceRouter.post(
		'/set_time',
		log('pc', 'Установка даты и времени', (req) => req.body?.dt),
		set_time(),
	);
	// Список часовых поясов и текущая зона PC
	serviceRouter.get('/timezone', timezoneInfo());
	// Установить часовой пояс PC
	serviceRouter.post(
		'/timezone',
		log(
			'pc',
			(req) => `Часовой пояс: ${req.body?.zone ?? ''}`,
			(req) => req.body?.zone,
		),
		timezoneSet(),
	);

	// Установить файл с конфигурацией оборудования
	serviceRouter.post('/file', log('config', 'Установка конфигурации из файла'), file());
	// Настройки PC (code, mode, socket) - data/config.json
	serviceRouter.get('/config', getConfig());
	serviceRouter.post(
		'/config',
		log(
			'config',
			(req) => `Настройка PC: код ${req.body?.code ?? ''}, режим ${req.body?.mode ?? ''}`,
			(req) => req.body?.code,
		),
		setConfig(),
	);
	// Смена кода PC: очистка структуры и повторный запрос конфигурации
	serviceRouter.post(
		'/code',
		log('config', (req) => `Смена кода PC: ${req.body?.code ?? ''}`, (req) => req.body?.code),
		setPcCode(),
	);

	// Статистика
	serviceRouter.get('/stat', statInfo());
	serviceRouter.delete('/stat', log('config', 'Очистка статистики'), statClear());

	// Управление настройками
	serviceRouter.post('/settings', log('config', 'Сохранение настроек на сервере'), saveSettings());
	serviceRouter.get('/settings', log('config', 'Загрузка настроек с сервера'), getSettings());
	// Закрытие браузера
	serviceRouter.get('/close_chrom', log('pc', 'Закрытие браузера'), close_chrom());
}

/**
 * Middleware логирования ошибок service-запроса.
 * Оборачивает res.json и печатает в лог ошибку, если ответ её содержит
 * (статус >= 400 либо поля error/txt). Охватывает все маршруты /api/web/service.
 * @param {Object} req Запрос
 * @param {Object} res Ответ
 * @param {Function} next Следующий обработчик
 */
function errorLog(req, res, next) {
	const json = res.json.bind(res);
	res.json = (body) => {
		const status = res.statusCode;
		const error = body?.error ?? body?.txt;
		if (status >= 400 || error) {
			console.error(
				`[angar/service] ${req.method} ${req.originalUrl} -> ${status}:`,
				error ?? body,
			);
		}
		return json(body);
	};
	next();
}

/**
 * Middleware логирования служебного действия в «Архив действий» (в начале обработки)
 * @param {string} type Раздел: network | soft | config | pc
 * @param {string|function} title Заголовок или функция (req) => string
 * @param {function} [valueFn] Значение (req) => any
 */
function log(type, title, valueFn) {
	return (req, res, next) => {
		try {
			const value = valueFn ? valueFn(req) : undefined;
			serviceLog({
				title: typeof title === 'function' ? title(req) : title,
				type,
				value,
			});
		} catch (e) {
			console.error('serviceLog error:', e.message);
		}
		next();
	};
}

module.exports = service;
