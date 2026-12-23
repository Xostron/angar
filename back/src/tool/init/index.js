const { factoryDir, dataDir, data: store } = require('@store');
const { writeSync } = require('@tool/json');
const { cEquip } = require('@socket/emit');
const equipment = require('@tool/equipment');
const transformF = require('./fn');
const api = require('@tool/api');
const initRetain = require('./retain');
const t = require('./list');

/**
 * Идентификаторы PC для запросов к AdminServer.
 * code и pcId - из data/config.json, ip - из окружения (для старых терминалов).
 * @returns {Object} { code, pcId, ip }
 */
function ident() {
	const conf = store.config ?? {};
	return {
		code: conf.code ? String(conf.code) : null,
		pcId: conf.id ? String(conf.id) : null,
		ip: process.env.IP ? String(process.env.IP) : null,
	};
}

/**
 * Запрос конфигурации склада у админ-сервера.
 * Сохранение в json, формирование и отправка конфигурации (рамы) на web.
 *
 * Если конфигурация не найдена, файлы структуры не перезаписываются:
 * терминал остаётся на локальных данных (которые при смене кода уже очищены).
 *
 * @returns {Promise<Object>} { ok, code, pcId, error? }
 */
async function init() {
	const { code, pcId, ip } = ident();
	const who = `code: ${code ?? '—'}, pcId: ${pcId ?? '—'}, ip: ${ip ?? '—'}`;

	// Идентифицировать PC нечем - запрос заведомо не будет обработан
	if (!code && !ip) {
		console.log(
			'\x1b[31m%s\x1b[0m',
			`Не задан код PC и IP, запрос конфигурации отменён (${who})`,
		);
		return { ok: false, code, pcId, error: 'Не задан код PC и IP' };
	}

	try {
		const r = await api({ method: 'GET', url: 'angar/init' });
		const result = r?.data?.result;
		if (!result) {
			console.log(
				'\x1b[31m%s\x1b[0m',
				`Конфигурация не найдена на AdminServer ${process.env.API_URI} (${who})`,
			);
			return { ok: false, code, pcId, error: 'Конфигурация не найдена' };
		}
		console.log(
			'\x1b[32m%s\x1b[0m',
			`Данные с AdminServer ${process.env.API_URI} получены (${who})`,
		);
		writeConfig(result);
		// Идентификатор PC на Tenta мог измениться (другой склад): запоминаем его,
		// чтобы адресные запросы не уходили со старым pcId
		const newId = result.pc?._id ? String(result.pc._id) : null;
		if (newId && String(store.config?.id ?? '') !== newId) {
			store.config = { ...(store.config ?? {}), id: newId };
			store.saveConfig();
		}
		// Формирование рамы для клиента и отправка на web
		const data = await equipment();
		cEquip(data);
		// После инициализации передаём retain на Tenta, чтобы таблица retain не была пустой
		await pushRetain();
		return {
			ok: true,
			code: result.pc?.code ? String(result.pc.code) : code,
			pcId: result.pc?._id ? String(result.pc._id) : pcId,
		};
	} catch (error) {
		console.error('Ошибка запроса конфигурации:', error?.message ?? error);
		return { ok: false, code, pcId, error: error?.message ?? String(error) };
	}
}

function writeConfig(result) {
	// Сохранение конфигурации в json
	writeSync(result, dataDir, t, true);
	// Заводские настройки в json
	transformF(result.factory, factoryDir);
	// Первичные данные retain
	initRetain(result);
}

/**
 * Передача локального retain на Tenta (POST angar/retain).
 * Вызывается после инициализации, чтобы данные не терялись при старте.
 * Ошибки не прерывают init: сокет/HTTP к Tenta могут быть ещё не готовы.
 *
 * @returns {Promise<void>}
 */
async function pushRetain() {
	try {
		await api({
			method: 'POST',
			url: 'angar/retain',
			data: { retain: JSON.stringify(store.retain ?? {}) },
		});
		console.log('\x1b[32m%s\x1b[0m', 'retain передан на Tenta');
	} catch (error) {
		console.warn('Не удалось передать retain на Tenta:', error?.message ?? error);
	}
}

module.exports = { init, writeConfig, ident };

