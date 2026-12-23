const log = require('../log')

// Время хранения отметок о выполненных командах, мс (защита от повторов)
const TTL = 30 * 60 * 1000
// Максимальное количество хранимых отметок
const LIMIT = 500

// Идентификаторы выполненных команд: id -> Date
const done = new Map()

// Автоматическое подтверждение команд (эмулятор может отключить ack)
let autoAck = true

/**
 * Управление подтверждением команд (проверка повторной доставки).
 * @param {Boolean} value false - команды выполняются, но не подтверждаются
 */
function setAutoAck(value) {
	autoAck = value !== false
}

// Режим эмуляции: команды подтверждаются, но не выполняются.
// Включает эмулятор PC (emulate.js без --exec), в окружении не настраивается.
let dry = false

/**
 * Управление режимом эмуляции.
 * @param {Boolean} value true - команды принимаются, но не выполняются
 */
function setDry(value) {
	dry = value === true
}

// Удаление устаревших отметок
function cleanup() {
	const now = Date.now()
	for (const [id, date] of done) {
		if (now - date.getTime() < TTL) continue
		done.delete(id)
	}
	// Ограничение размера (самые старые отметки удаляются первыми)
	if (done.size <= LIMIT) return
	for (const id of done.keys()) {
		if (done.size <= LIMIT) break
		done.delete(id)
	}
}

/**
 * Обработчик команды управления от Tenta (событие pc:command).
 *
 * Доставка команд гарантируется «как минимум один раз» (at-least-once),
 * поэтому повторная команда с уже выполненным id не выполняется повторно,
 * но подтверждается серверу (иначе она останется в очереди навсегда).
 *
 * @param {Object} payload { id, pcId, ip, code, data, date }
 * @param {Function} ack Подтверждение: { ok: true, code } / { ok: false, error }
 */
module.exports = async function command(payload, ack) {
	// Подтверждение серверу (ошибка отправки не должна ломать обработку)
	const reply = (result) => {
		// Подтверждение отключено (эмулятор: проверка повторной доставки)
		if (!autoAck) {
			log.warn('Подтверждение команды отключено (эмулятор)')
			return
		}
		try {
			if (typeof ack === 'function') ack(result)
		} catch (error) {
			log.warn(`Не удалось подтвердить команду: ${error.message}`)
		}
	}
	const { id, code, data = {} } = payload ?? {}

	if (!code) {
		log.error('Получена команда без кода', payload)
		return reply({ ok: false, error: 'Не указан код команды' })
	}

	cleanup()
	const key = id ? String(id) : null

	// Повторная доставка уже выполненной команды
	if (key && done.has(key)) {
		log.info(`Команда ${code} (${key}) уже выполнена, повтор пропущен`)
		return reply({ ok: true, code, duplicated: true })
	}

	// Эмуляция: команда принимается, но на терминале не выполняется
	if (dry) {
		if (key) done.set(key, new Date())
		log.info(`Эмуляция: команда ${code} принята (выполнение отключено)`)
		return reply({ ok: true, code, simulated: true, date: new Date() })
	}

	try {
		// Общий обработчик с HTTP POST /api/tenta/write/:code
		const run = require('@tool/command/tenta')
		const service = require('@tool/command/service')
		const result = await run(code, data)

		if (key) done.set(key, new Date())
		log.ok(`Команда выполнена: ${code}${key ? ` (${key})` : ''}`)
		reply({
			ok: true,
			code,
			data: result ?? null,
			date: new Date(),
		})

		// Команды, меняющие настройки: сразу передаём состояние по сокету
		// (команда получена по сокету); сервисные команды состояние не меняют
		const name = run.ALIAS[code] ?? code
		const isService =
			Object.prototype.hasOwnProperty.call(service, name) || name === 'read'
		if (isService) return

		const state = require('@tool/state/client')
		state
			.send()
			.catch((error) =>
				log.warn(`Отправка состояния после команды: ${error.message}`),
			)
	} catch (error) {
		log.error(`Команда ${code} не выполнена: ${error.message}`)
		reply({ ok: false, error: error.message })
	}
}

module.exports.setAutoAck = setAutoAck
module.exports.setDry = setDry
