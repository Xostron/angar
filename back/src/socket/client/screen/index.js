const capture = require('@tool/screen')
const log = require('../log')

// Ожидание подтверждения кадра, мс (кадр крупный - ждём дольше обычного)
const TIMEOUT = 30000

/**
 * Скриншот рабочего стола PC и отправка на Tenta (событие pc:screenshot).
 *
 * Кадр передаётся в base64 вместе с размерами, чтобы сервер мог сохранить
 * файл и отдать его в интерфейсе администратора.
 *
 * @param {Object} params { width, quality } - размер и качество кадра
 * @param {Object} opts { silent: true } - не писать размер кадра в лог
 * @returns {Promise<Object>} { width, height, size, mime, date, url }
 */
async function send(params = {}, opts = {}) {
	const pc = require('..')

	if (!pc.isConnected())
		throw new Error('Нет соединения с Tenta для отправки скриншота')

	const shot = await capture(params)
	const ack = await pc.emit(
		'pc:screenshot',
		{
			mime: shot.mime,
			width: shot.width,
			height: shot.height,
			size: shot.size,
			date: shot.date,
			data: shot.buffer.toString('base64'),
		},
		TIMEOUT,
	)

	if (ack && ack.ok === false)
		throw new Error(ack.error ?? 'Tenta не приняла скриншот')

	if (!opts.silent)
		log.ok(
			`Скриншот отправлен: ${shot.width ?? '?'}x${shot.height ?? '?'}, ${Math.round(
				shot.size / 1024,
			)} КБ`,
		)

	return {
		width: shot.width,
		height: shot.height,
		size: shot.size,
		mime: shot.mime,
		date: shot.date,
		url: ack?.url ?? null,
	}
}

module.exports = send
module.exports.send = send
