const fs = require('fs');
const path = require('path');
const { data: store, dataDir, retainDir, accDir, factoryDir } = require('@store');
const { writeSync } = require('@tool/json');
const t = require('./list');

// Пустая структура аккумуляторов главного цикла (см. store/index.js)
function emptyHeap() {
	return {
		fan: {},
		smoking: {},
		valve: {},
		ozon: {},
		analysis: {},
		lock: {},
		voltage: {},
	};
}

/**
 * Очистка локальной структуры склада (файлы и память процесса).
 *
 * Используется при смене кода PC: пока новая конфигурация не получена,
 * терминал не должен работать по предыдущей структуре. Файлы data/*.json
 * читаются главным циклом каждый цикл (control/analysis -> readAll),
 * поэтому очистки файлов достаточно, чтобы старая конфигурация «исчезла».
 *
 * data/config.json не очищается: в нём код PC. data/pc.json удаляется -
 * документ PC предыдущего склада не должен использоваться для идентификации.
 *
 * @returns {Boolean} true
 */
function clear() {
	// Структура склада -> пустые коллекции
	writeSync({}, dataDir, t, true);
	// Документ PC предыдущего склада: его _id больше не должен использоваться
	// для идентификации на Tenta (иначе сокет авторизуется по старому pcId)
	try {
		fs.unlinkSync(path.join(dataDir, 'pc.json'));
	} catch (error) {
		// файла нет - нечего удалять
	}
	// Пользовательские настройки, промежуточные вычисления, заводские настройки
	writeSync({ data: {} }, retainDir, null, true);
	writeSync({ acc: {}, store: {} }, accDir, null, true);
	writeSync({ factory: {} }, factoryDir, null, true);

	// Память процесса
	store.retain = {};
	store.acc = {};
	store.accWarm = {};
	store.cacheDO = {};
	store.value = {};
	store.web = {};
	store.mobile = {};
	store.start = {};
	store.mode = {};
	store.alarmV = {};
	store.heap = emptyHeap();
	store.alarm = {
		auto: {},
		timer: {},
		extralrm: {},
		extra: {},
		achieve: {},
		module: {},
		debounce: {},
	};
	store.prev = { critical: {}, event: {}, achieve: {}, analysis: {} };
	// Слежение за временем работы периферии и буферы антидребезга
	store.watchdog = { softFan: {} };
	store.warming = {};
	store.holdSensor = {};
	store.debounce = {};
	store.supply = {};
	store.smoking = {};
	store.ozon = {};
	store.denied = {};
	// Состояния оборудования предыдущего склада
	store.vlvPos = null;
	store.toAuto = null;
	store.toMan = null;
	store.toOffSection = null;
	store.toOffBuild = null;
	store.tuneTime = null;
	store.aCmd = null;

	return true;
}

module.exports = clear;
