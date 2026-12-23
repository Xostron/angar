const {
	getStore,
	getPc,
	getSignal,
	getMonitoring,
	getSensor,
	getSetting,
} = require('@routes/api/tenta/read/data')

/**
 * Чтение данных PC по сокету (pc:command, code:'read').
 * path повторяет HTTP-маршруты /api/tenta/read/*:
 *  - 'read/store'      { bldId, secId }        -> { result }
 *  - 'read/pc'                                 -> объект карточек
 *  - 'read/signal'     { bldId }               -> { result }
 *  - 'read/monitoring' { bldId }               -> { result }
 *  - 'read/sensor'     { bldId, secId }        -> { result }
 *  - 'read/setting'    { bldId, codeS, codeP } -> { result }
 *
 * @param {Object} data { path, params }
 * @returns {Promise<Object>} Данные чтения
 */
async function read(data = {}) {
	const { path, params = {} } = data

	switch (path) {
		case 'read/store':
			return { result: await getStore(params.bldId, params.secId) }
		case 'read/pc':
			return getPc()
		case 'read/signal':
			return getSignal(params.bldId)
		case 'read/monitoring':
			return getMonitoring(params.bldId)
		case 'read/sensor':
			return getSensor(params.bldId, params.secId)
		case 'read/setting':
			return getSetting(params.bldId, params.codeS, params.codeP)
		default:
			throw new Error(`Неизвестный путь чтения: ${path}`)
	}
}

module.exports = read
