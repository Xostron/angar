const path = require('path');
const fs = require('fs');
require('dotenv').config();

const data = {
	config: {
		// "code": "2026-13",
		// "id" : ""
		// Режим запуска. READ- только чтение, но не управление, PROD - продакшн, DEV- разработка
		mode: 'READ',
		socket: true,
	},
	saveConfig: () => {
		try {
			fs.writeFileSync(
				path.join(data.dataDir, 'config.json'),
				JSON.stringify(data.config, null, 2),
				'utf-8',
			);
		} catch (error) {
			console.log('Ошибка сохранения настроек', error);
		}
	},
	// Подключение к MongoDB (null если не доступно)
	db: null,
	// Кэш модулей выхода
	cacheDO: {},
	// Работа от батареи true|false
	battery: false,
	// Данные из файла retain, 1. файл читается один раз только при запуске проекта
	// -> 2. далее в каждом цикле в аккумулятор retain записываем данные для сохранения
	// -> 3. затем сохраняем в файл retain -> повтор цикла 2-3
	retain: {},
	// Длина ключа ObjectId
	oidLength: 24,
	// Аккумулятор команд от web -> сохранение в retain
	web: {},
	// Аккумулятор команд от web -> сохранение в retain
	mobile: {},
	// graceful shutdown
	shutdown: false,
	end: false,
	_stableVno: 60_000,
	// Флаг первого цикла
	_first: true,
	// Расчетное время цикла, сек
	_cycle_ms_: 0,
	// Период записи в статистику (датчики), 10 мин
	tStat: 600_000,
	// Прогрев клапанов 60сек
	tWarming: 60,
	// Период повторной проверки модуля, 1мин
	tTCP: 1,
	// Флаг PLC_IO (сервер опроса модулей) на связи
	timestampIO: {},
	// Время дребезга аварии "Нет связи с сервером опроса модулей", 30сек
	_TIME_IO: 30 * 1000,

	/** 
	Антидребезг неисправности модуля ПЛК, 1мин 
	(в течении данного времени будут совершать попытки прочитать модуль, 
	если за это время модуль не ответит, то он становится неисправным и попадает в список аварий)
*/
	tDeb: 1,
	// Пауза при чтении очередного модуля, мс (sys.pauseplc)
	tPause: 100,
	// 10% от полного времени открытия клапана - время после которого клапан останавливается
	hystV: 10,
	// Антидребезг датчиков, 15 мин (sys.debounce)
	tDebounce: 900_000,
	// Антидребезг дискретных сигналов, сек
	tDebdi: 10,
	// Зона нечувствительности между клапанами 2%(sys.deadzone)
	tDeadzone: 3,
	// Web клиент: команды на включение
	command: null,
	// Web клиент: Команды на управление клапанами по времени
	commandT: null,
	// Web клиент: команда калибровки
	tune: null,
	// Web клиент: Склад вкл/выкл
	start: {},
	// Web клиент: Режим работы секции (true - Авто, false - Ручной, null - Выкл)
	mode: {},
	// ИД цикла (счетчик)
	cycleId: 0,
	// Время начало цикла
	tick: +new Date().getTime(),
	// Текущие позиции клапанов
	vlvPos: null,
	// Подготовка к авто режиму - Выполнено да/нет
	toAuto: null,
	// Подготовка к ручному режиму - Выполнено да/нет
	toMan: null,
	// Подготовка к выключению секции - Выполнено да/нет
	toOffSection: null,
	// Выключение склада
	toOffBuild: null,
	// Калибровка клапанов: результаты
	tuneTime: null,
	// Команды автоматического режима
	aCmd: null,
	// Cлежение за временем работы периферии (откр/закр клапанов, вкл/выкл вентиляторов )
	watchdog: { softFan: {} },

	// Аккумулятор (Промежуточные данные) - для Авторежим, Доп. функции, Доп. аварии
	acc: {},
	// Аккумулятор (куча) для расчетов (здесь можно хранить всякое)
	// valve - для управления в ручном режиме
	heap: {
		fan: {},
		smoking: {},
		valve: {},
		ozon: {},
		analysis: {},
		lock: {},
		voltage: {},
	},
	// Аварии клапанов
	alarmV: {},
	// Аварии для логики
	alarm: {
		// Аварии авторежимов
		auto: {},
		// Таймер запретов
		timer: {},
		// Аварии extralrm (доп. аварии)
		extralrm: {},
		// Сообщения extra (доп.функции)
		extra: {},
		//Сообщения авторежима
		achieve: {},
		// Неисправные модули
		module: {},
		// Антидребезг аварий - аварии, которые ожидают (неактивны) заданное время (store.tMdl)
		debounce: {},
	},
	// Выход: сброс аварии (реле безопасности)
	reset: new Set(),
	// Прогрев секции
	warming: {},
	accWarm: {},
	// Данные от микросервиса plc_io (опрос модуей)
	v: {},
	// Данные после анализа
	value: {},
	// Антидребезг аналоговых/дискретных сигналов - буфер прошлых показаний датчиков
	holdSensor: {},
	// Антидребезг аналоговых/дискретных сигналов - временные метки
	debounce: {},
	// Флаг первого запуска - после первого чтения модулей сбрасывается
	startup: true,
	// Настройки без продукта
	stgWithout: [
		'antibliz',
		'heating',
		'overVlv',
		'accel',
		'idle',
		'idleCold',
		'co2',
		'ozon',
		'heater',
		'smoking',
	],
	// Месяцы сушки с августа по ноябрь (8-11)
	_MONTH : [8, 9, 10, 11],
	// Время включения и отключения питания Складов idB: {on, off}
	supply: {},
	// Время работы и ожидания окуривания Склада idB: {work, wait}
	smoking: {},
	ozon: {},
	// Запрет работы холодильника
	denied: {},
	// Неисправные модули
	timeout: {},
	debMdl: {},
	// Прошлые состояния
	prev: { critical: {}, event: {}, achieve: {}, analysis: {} },
	// Обнулить счетчик сушки
	zero: new Set(),
	// Готовые настройки для алгоритма
	calcSetting: {},
	// Режим получения данных от ЦС (принудительная отправка на админку)
	hub: { init: false, last: false, state: {} },
	// Режим получения данных от ЦС (запросы от админки): Предыдущее состояние
	past: null,
	// Флаги: появилась новая авария, ушла авария (для обновления state )
	// isUpdate: false,
	cycle: {
		ccVno: {},
	},
	// true Микросервис включен в админке
	isIo: false,
	// Папки
	baseDir: path.join(__dirname, '..'),
	rootDir: path.join(__dirname, '..', '..'),
	pubDir: path.join(process.env.PATH_PUB),
	dataDir: path.join(process.env.PATH_DATA),
	retainDir: path.join(process.env.PATH_RETAIN),
	factoryDir: path.join(process.env.PATH_FACTORY),
	accDir: path.join(process.env.PATH_DATA, 'acc'),
};

// Добавление в стор основных настроек для PC. Выполняем только при загрузке
try {
	const cfg = require(path.join(data.dataDir, 'config.json'));
	data.config = cfg;
	console.log('Файл конфигурации загружен', cfg);
} catch (err) {
	// Значения по умолчанию
	try {
		const pc = require(path.join(data.dataDir, 'pc.json'));
		data.config = {
			code: pc.code,
			id: pc._id,
			mode: 'PROD',
			socket: true,
		};
		// Записываем файл
		data.saveConfig();
		console.log('Сформирован новый файл конфигурации');
	} catch (error) {
		console.log(
			'Нет файла конфигурации. Используем временнные значения',
			data.config,
		);
	}
}

/**
 * Обновление флага сервер ангара на связи
 */
function live(srvId = '') {
	// Массовое обновление флагов (при сбросе аварии)
	if (!srvId) {
		for (const id in data.timestampIO) data.timestampIO[id] = new Date();
		return;
	}
	// Обновление флага по srvId
	data.timestampIO[srvId] = new Date();
}

//
/**
 * Получить ссылку на аккумулятор (дополнительные вычисления в auto,extra,extralrm)
 * @param {*} idB Ид склада
 * @param {*} name Аккумулятор делится на склад и секции:
 * name = 'building' | idS | 'combi'
 * @param {*} key Аккумулятор уровня name, содержит уже конкретные задачи:
 * по коду extralrm/extra | banTimer | cold(расчеты холодильника) и др.
 * @returns {object}
 */
function readAcc(idB, name, key) {
	data.acc ??= {};
	data.acc[idB] ??= {};
	if (!name && !key) return data.acc[idB];
	data.acc[idB][name] ??= {};
	if (!key) return data.acc[idB][name];

	data.acc[idB][name][key] ??= {};
	return data.acc[idB][name][key];
}

// Установить флаг готовности секции - авто/руч/выкл
function toggleMode(key) {
	return function (obj) {
		// Очистить флаг готовности у всех секций - при выкл. склада
		if (obj?.type === 'delB') {
			delete data[key]?.[obj._build];
			return;
		}
		// Установить флаг готовности секции
		data[key] ??= {};
		data[key][obj._build] ??= {};
		data[key][obj._build][obj._section] = obj.value;
	};
}

// Установить флаг готовности склада - Пуск-true/стоп-false
function setToOffBuild(obj) {
	// Очистить флаг готовности у склада
	if (obj?.type === 'del') {
		delete data.toOffBuild?.[obj._build];
		return;
	}
	// Установить флаг готовности
	data.toOffBuild ??= {};
	data.toOffBuild[obj._build] = obj.value;
	// data.toOffBuild = { ...data.toOffBuild, [obj._build]: obj.value }
}

// Режим «только чтение»: единственный источник - data/config.json
// (поле mode). Запись в модули и отправка состояния на Tenta отключаются.
function isRead() {
	return data.config?.mode === 'READ';
}

// Начало цикла главной программы
function setTick() {
	data.tick = +new Date().getTime();
}

/**
 * Комби: Флаг для отключения испарителя^
 * true - все вспомагательные механизмы подогрева канала запущены -> можно отключать испаритель
 * false - нельзя откл испаритель, датчик канала неисправен
 * @param {*} idB
 * @param {*} idS
 * @param {*} obj
 * @returns {boolean}
 */
function isAllStarted(idB, idS, obj) {
	// Задание канала
	const tcnl = readAcc(idB, 'combi')?.tcnl;
	// Текущая температура канала секции
	const seTcnl = obj.value?.total?.[idS]?.tcnl?.min;
	// Датчик неисправен -> false ()
	if (seTcnl === null) return false;

	return data.watchdog.softFan?.[idS]?.allStarted && seTcnl < tcnl;
}

// Базовая директория проекта
const baseDir = data.baseDir;
const pubDir = data.pubDir;
const dataDir = data.dataDir;
const retainDir = data.retainDir;
const factoryDir = data.factoryDir;
const rootDir = data.rootDir;
const accDir = data.accDir;

module.exports = {
	data,
	baseDir,
	pubDir,
	dataDir,
	retainDir,
	factoryDir,
	accDir,

	isAllStarted,
	isRead,
	setTick,
	setToMan: toggleMode('toMan'),
	setToAuto: toggleMode('toAuto'),
	setToOffSection: toggleMode('toOffSection'),
	setToOffBuild,
	readAcc,
	live,
};
