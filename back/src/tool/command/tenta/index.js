const def = require('@routes/api/tenta/post/def')
const service = require('@tool/command/service')
const prepare = require('@tool/state/back')
const { delay } = require('@tool/command/time')
const { data: store } = require('@store')

// Коды Tenta, отличающиеся от кодов записи настроек PC
const ALIAS = { wSetting: 'setting' }

// Собственный обработчик объекта (защита от служебных свойств прототипа)
function own(map, key) {
	return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null
}

// Приведение отказа к Error (часть сервисных скриптов отклоняет объекты)
function normalize(error) {
	if (error instanceof Error) return error
	const message = error?.message ?? error?.error ?? error?.txt
	if (message) return new Error(String(message))
	try {
		return new Error(JSON.stringify(error))
	} catch (e) {
		return new Error('Команда не выполнена')
	}
}

/**
 * Выполнение команды управления PC.
 *
 * Общий обработчик для HTTP (POST /api/tenta/write/:code) и socket.io
 * (событие pc:command) - поведение каналов одинаковое.
 *
 * Поддерживаются:
 * - сервисные команды терминала (@tool/command/service): restart, update,
 *   reboot, screenshot, net_info, wifi, timezone и др.;
 * - команды управления оборудованием (@routes/api/tenta/post/def):
 *   section, automode, start, product, sensor, setting, fan, valve, reset,
 *   tune, warming, zero.
 *
 * @param {String} code Код команды (section, automode, fan, valve, restart...)
 * @param {Object} data Параметры команды
 * @param {Object} opts { feedback: true } - дождаться цикла программы и вернуть
 *                      состояние ангара и настройки (нужно для ответа по HTTP)
 * @returns {Promise<Object|null>} Результат сервисной команды,
 *          { state, retain } при feedback либо null
 */
async function run(code, data = {}, opts = {}) {
	const key = ALIAS[code] ?? code
	const params = data ?? {}
	if (key === 'read') return require('@tool/command/read')(params)
	const svc = own(service, key)
	const cmd = own(def, key)

	// Сервисные команды: результат (данные) возвращаем сразу
	if (svc) {
		try {
			return (await svc(params)) ?? null
		} catch (error) {
			throw normalize(error)
		}
	}

	if (!cmd) throw new Error(`Операция отклонена. Неизвестный код ${code}`)

	const result = await cmd(params)
	// Обработчики команд могут вернуть ошибку вместо исключения
	if (result instanceof Error) throw result

	// Ответ админке: состояние складов и настройки после выполнения команды
	if (opts?.feedback !== true) return null
	return waitCycle(params)
}

/**
 * Ожидание завершения текущего цикла главной программы
 * и подготовка состояния ангара (карточки складов) и настроек (retain).
 *
 * @param {Object} obj Параметры команды
 * @returns {Promise<Object|null>} { state, retain } либо null по таймауту
 */
async function waitCycle(obj) {
	const cur = store.cycleId
	let repeat = 0

	// Ждем завершение текущего основного цикла программы
	while (cur + 1 >= store.cycleId) {
		const done = await delay(1000)
		repeat += done ? 1 : 0
		// Предохранитель: если за 10 сек цикл программы не изменился, то выход
		if (repeat > 10) return null
	}

	// Дождались изменения: state ангара (карточки складов и т.д.), retain склада
	const { result = [] } = (await prepare('init')) ?? {}
	return {
		state: result,
		retain: obj?.buildingId ? store.retain[obj?.buildingId] : store.retain,
	}
}

module.exports = run
module.exports.waitCycle = waitCycle
module.exports.ALIAS = ALIAS
module.exports.service = service
