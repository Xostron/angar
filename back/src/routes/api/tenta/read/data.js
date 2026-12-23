const { data: store } = require('@store')
const { readOne } = require('@tool/json')
const storeTransform = require('./store/transform')
const pcTransform = require('./pc/transform')
const sensorFn = require('./sensor/fn')

/**
 * Данные склада/секции — тот же формат, что GET /api/tenta/read/store/:bldId/:secId.
 * Используется и HTTP-обработчиком, и чтением по socket (pc:command, code:'read').
 *
 * @param {String} bldId Идентификатор склада
 * @param {String} [secId] Идентификатор секции
 * @returns {Promise<Object>} Значения склада/секции
 */
async function getStore(bldId, secId) {
	if (!bldId) throw new Error('Не указан buildingId')
	let result = await storeTransform(bldId, secId)
	// Преобразуем в одноуровневый (как в HTTP-маршруте)
	result = { ...result, ...result.value }
	delete result.value
	delete result.valve
	return result
}

/**
 * Карточки PC — тот же формат, что GET /api/tenta/read/pc.
 *
 * @returns {Promise<Object>} Значения для главной страницы
 */
async function getPc() {
	const p = [
		readOne('fan'), // Данные вентиляторов
		readOne('section'), // Данные секций
		readOne('building'), // Данные складов
		readOne('cooler'),
	]
	const rack = await Promise.all(p)
	return pcTransform(store.value, rack)
}

// Сигналы склада — тот же формат, что GET /api/tenta/read/signal/:bldId.
// Общий хелпер: список сигналов тревог склада (signal и monitoring отдают одно и то же).
function signals(bldId) {
	if (!bldId) throw new Error('Не указан buildingId')
	const s = store?.value?.alarm?.signal?.[bldId]
	if (!s) throw new Error('Здание не найдено: ' + bldId)
	return s.map((el) => ({
		date: el.date,
		msg: `${el.title ?? ''} ${el.msg ?? ''}`,
		type: el.typeSignal,
	}))
}

// Аварийные/предупреждающие сигналы — GET /api/tenta/read/signal/:bldId
async function getSignal(bldId) {
	return { result: signals(bldId) }
}

// Мониторинг — GET /api/tenta/read/monitoring/:bldId
async function getMonitoring(bldId) {
	return { result: signals(bldId) }
}

// Датчики — GET /api/tenta/read/sensor/:bldId/:secId
async function getSensor(bldId, secId) {
	if (!bldId || !secId) throw new Error('Не указаны обязательные параметры')
	return { result: await sensorFn({ bldId, secId }) }
}

// Настройки — GET /api/tenta/read/setting/:bldId/:codeS/:codeP
async function getSetting(bldId, codeS, codeP) {
	if (!bldId || !codeS || !codeP) throw new Error('Не указаны обязательные параметры')
	const retain = store.value?.retain?.[bldId]
	if (!retain) throw new Error('Склад не найден: ' + bldId)
	let data = retain.setting?.[codeS]?.[codeP] ?? retain.setting?.[codeS] ?? {}
	const fct = store.value?.factory?.[codeS]?.[codeP] ?? store.value?.factory?.[codeS]
	// Дополнение пустых полей заводскими значениями
	data = { ...fct, ...data }
	return { result: data }
}

module.exports = {
	getStore,
	getPc,
	getSignal,
	getMonitoring,
	getSensor,
	getSetting,
}
