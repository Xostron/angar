const api = require('@tool/api')
const log = require('../log')
const config = require('../config')

// Часовой пояс и смещение терминала (для обработки пуш-уведомлений на Tenta)
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
const offset = new Date().getTimezoneOffset()

/**
 * Отправка состояния PC по socket.io (событие pc:state) с подтверждением.
 *
 * @param {Array} data Данные состояния [{ key, value, owner }]
 * @param {String} type init - полный набор данных, update - изменения
 * @returns {Promise<Object>} Ответ сервера { ok, type, count, date }
 */
async function send(data, type = 'update') {
	const pc = require('..')
	const ack = await pc.emit('pc:state', { data, type, timezone, offset })
	if (!ack?.ok) throw new Error(ack?.error ?? 'Tenta не подтвердила состояние')
	return ack
}

/**
 * Передача состояния PC на Tenta.
 * Основной канал - socket.io. При недоступности:
 * - PC_ONLY_SOCKET=0 (по умолчанию) - HTTP POST angar/state (обратная совместимость);
 * - PC_ONLY_SOCKET=1 - отправка не выполняется (transport: 'none'), данные
 *   остаются в аккумуляторе и уйдут после восстановления соединения.
 *
 * @param {Array} data Данные состояния [{ key, value, owner }]
 * @param {Object} params Параметры HTTP-запроса ({ type: 'init' })
 * @param {Object} config Запрос состояния (axios)
 * @returns {Promise<Object>} { data, transport: 'socket'|'http'|'none' }
 */
async function transmit(data, params, http) {
	const pc = require('..')
	const type = params?.type === 'init' ? 'init' : 'update'
	const onlySocket = config.onlySocket()

	if (pc.isConnected()) {
		try {
			const ack = await send(data, type)
			return { data: ack, transport: 'socket' }
		} catch (error) {
			log.warn(`Состояние не передано по socket.io (${error.message})`)
			// Режим «только сокет»: HTTP-канал отключен
			if (onlySocket) return { data: null, transport: 'none' }
			log.warn('Отправка состояния по HTTP')
		}
	} else if (onlySocket) {
		// Соединения нет - кадр ждёт переподключения, ничего не теряем
		return { data: null, transport: 'none' }
	}

	// Резервный канал - HTTP
	const response = await api(http)
	return { data: response?.data, transport: 'http' }
}

module.exports = { send, transmit }
