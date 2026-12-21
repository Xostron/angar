const fs = require('fs')
const os = require('os')
const path = require('path')
const config = require('../config')
const log = require('../log')

// Оболочка по умолчанию (если не задана SHELL окружения)
const DEFAULT_SHELL = '/bin/bash'
// Склейка вывода PTY перед отправкой на Tenta, мс (меньше пакетов в сокете)
const FLUSH = 8
// Максимальный размер одного пакета ввода с Tenta, символов
const INPUT = 64 * 1024

// Открытые консоли: sid -> { sid, pty, shell, cwd, cols, rows, block, timer, date }
const sessions = new Map()

// Настройки консоли (кешируются: config.load читает data/pc.json)
let cfg = null

// Число в допустимом диапазоне
function clamp(value, min, max, def) {
	const n = Number(value)
	if (!Number.isFinite(n)) return def
	return Math.min(max, Math.max(min, Math.round(n)))
}

/**
 * Настройки консоли: лимит одновременных сессий.
 * Консоль на PC разрешена всегда, в окружении не отключается.
 * @returns {Object} { limit }
 */
function settings() {
	if (cfg) return cfg
	const data = config.load()
	cfg = { limit: data.termLimit }
	return cfg
}

// Домашняя папка пользователя агента
function home() {
	const dir = os.homedir()
	return dir && fs.existsSync(dir) ? dir : '/'
}

// Окружение PTY: pm2 запускает агент без TERM и локали
function env() {
	const env = { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' }
	if (!env.LANG) env.LANG = 'C.UTF-8'
	if (!env.LC_ALL) env.LC_ALL = env.LANG
	return env
}

// Аргументы оболочки: логин-шелл подхватывает /etc/profile (PATH при запуске из pm2)
function args(shell) {
	const name = path.basename(shell)
	return ['bash', 'sh', 'zsh', 'dash', 'ksh'].includes(name) ? ['-l'] : []
}

/**
 * Оболочка для запуска: путь от Tenta (если существует), иначе SHELL окружения
 * PC, затем /bin/bash.
 * @param {String} value Запрошенная Tenta оболочка
 * @returns {String} Путь к оболочке
 */
function shell(value) {
	const name = String(value ?? '').trim()
	if (name) {
		if (path.isAbsolute(name) && fs.existsSync(name)) return name
		log.warn(`Оболочка ${name} недоступна, используется оболочка по умолчанию`)
	}

	for (const item of [process.env.SHELL, DEFAULT_SHELL, '/bin/sh']) {
		const file = String(item ?? '').trim()
		if (file && path.isAbsolute(file) && fs.existsSync(file)) return file
	}

	return '/bin/sh'
}

/**
 * Отправка события на Tenta (без подтверждения: поток консоли).
 * @param {String} event Имя события
 * @param {Object} payload Данные
 * @returns {Boolean} Событие отправлено
 */
function send(event, payload) {
	const pc = require('..')
	const socket = pc.get()
	if (!socket || !socket.connected) return false

	try {
		socket.emit(event, payload)
		return true
	} catch (error) {
		log.warn(`Не удалось отправить ${event}: ${error.message}`)
		return false
	}
}

// Отправка накопленного вывода PTY на Tenta
function flush(session) {
	session.timer = null
	if (!session.block.length) return

	const data = session.block.join('')
	session.block = []
	send('pc:terminal:data', { sid: session.sid, data })
}

// Накопление вывода PTY: пакеты склеиваются, чтобы не забивать сокет
function collect(session, data) {
	if (session.done || typeof data !== 'string' || !data) return

	session.block.push(data)
	if (session.timer) return

	session.timer = setTimeout(() => flush(session), FLUSH)
	// Таймер не должен удерживать процесс
	if (typeof session.timer.unref === 'function') session.timer.unref()
}

/**
 * Завершение консоли: освобождение карты, хвост вывода и событие pc:terminal:exit.
 * @param {String} sid Идентификатор сессии
 * @param {Number} code Код возврата оболочки
 * @param {String} signal Сигнал завершения
 * @param {String} reason exit - оболочка завершилась, closed - закрыла Tenta
 */
function finish(sid, code = null, signal = null, reason = 'exit') {
	const session = sessions.get(String(sid ?? ''))
	if (!session) return

	session.done = true
	if (session.timer) clearTimeout(session.timer)
	// Хвост вывода, ещё не отправленный на Tenta
	flush(session)
	sessions.delete(session.sid)

	// Оболочка ещё работает (закрытие по запросу Tenta или потеря связи)
	if (reason !== 'exit') {
		try {
			session.pty.kill()
		} catch (error) {
			log.warn(`Не удалось закрыть PTY ${session.sid}: ${error.message}`)
		}
	}

	send('pc:terminal:exit', {
		sid: session.sid,
		code,
		signal,
		reason,
		date: new Date(),
	})
	log.info(
		`Терминал закрыт: ${session.shell}, sid ${session.sid}` +
			(code === null ? '' : `, код ${code}`),
	)
}

/**
 * Открытие консоли по запросу Tenta (событие pc:terminal:open).
 * Оболочка запускается на самом PC через node-pty, сервер только ретранслирует поток.
 *
 * @param {Object} payload { sid, cols, rows, shell }
 * @param {Function} ack Подтверждение: { ok, shell, cwd, pty } / { ok: false, error }
 */
function open(payload = {}, ack) {
	const reply = (result) => {
		try {
			if (typeof ack === 'function') ack(result)
		} catch (error) {
			log.warn(`Не удалось подтвердить открытие терминала: ${error.message}`)
		}
	}

	const sid = String(payload?.sid ?? '').trim()
	if (!sid) return reply({ ok: false, error: 'Не указан идентификатор сессии' })

	const opts = settings()
	if (sessions.has(sid)) return reply({ ok: false, error: 'Сессия уже открыта' })
	if (sessions.size >= opts.limit)
		return reply({ ok: false, error: `Достигнут лимит консолей: ${opts.limit}` })

	let pty = null
	try {
		// Нативный модуль: npm i node-pty (при смене версии Node - npm rebuild node-pty)
		pty = require('node-pty')
	} catch (error) {
		log.error(`node-pty не загружен: ${error.message}`)
		return reply({ ok: false, error: 'node-pty не установлен на PC' })
	}

	const cols = clamp(payload?.cols, 20, 500, 80)
	const rows = clamp(payload?.rows, 5, 200, 24)
	const cwd = home()
	const name = shell(payload?.shell)

	try {
		const proc = pty.spawn(name, args(name), {
			name: 'xterm-256color',
			cols,
			rows,
			cwd,
			env: env(),
		})

		const session = {
			sid,
			pty: proc,
			shell: name,
			cwd,
			cols,
			rows,
			block: [],
			timer: null,
			done: false,
			date: new Date(),
		}
		sessions.set(sid, session)

		proc.onData((data) => collect(session, data))
		proc.onExit((e) => finish(sid, e?.exitCode ?? null, e?.signal ?? null, 'exit'))

		log.ok(`Терминал открыт: ${name} ${cols}x${rows}, pid ${proc.pid}, sid ${sid}`)

		return reply({ ok: true, sid, shell: name, cwd, pty: true })
	} catch (error) {
		log.error(`Не удалось открыть терминал ${name}: ${error.message}`)
		return reply({ ok: false, error: error.message })
	}
}


/**
 * Ввод с клавиатуры в PTY (событие pc:terminal:input). Данные передаются как есть.
 * @param {Object} payload { sid, data }
 */
function input(payload = {}) {
	const session = sessions.get(String(payload?.sid ?? ''))
	if (!session || session.done) return

	const data = typeof payload?.data === 'string' ? payload.data : ''
	if (!data) return

	if (data.length > INPUT) {
		log.warn(`Ввод ${data.length} символов превышает лимит ${INPUT}, пакет отброшен`)
		return
	}

	try {
		session.pty.write(data)
	} catch (error) {
		log.error(`Ошибка ввода в PTY ${session.sid}: ${error.message}`)
		send('pc:terminal:error', { sid: session.sid, error: error.message })
	}
}

/**
 * Изменение размеров окна терминала (событие pc:terminal:resize).
 * @param {Object} payload { sid, cols, rows }
 */
function resize(payload = {}) {
	const session = sessions.get(String(payload?.sid ?? ''))
	if (!session || session.done) return

	const cols = clamp(payload?.cols, 20, 500, session.cols)
	const rows = clamp(payload?.rows, 5, 200, session.rows)
	if (cols === session.cols && rows === session.rows) return

	try {
		session.pty.resize(cols, rows)
		session.cols = cols
		session.rows = rows
	} catch (error) {
		log.warn(`Не удалось изменить размер терминала ${session.sid}: ${error.message}`)
	}
}

/**
 * Закрытие консоли по запросу Tenta (событие pc:terminal:close).
 * @param {Object} payload { sid }
 */
function close(payload = {}) {
	finish(String(payload?.sid ?? ''), null, null, 'closed')
}

/**
 * Потеря связи с Tenta: консоли закрываются, оболочки не остаются висеть.
 * @param {String} reason Причина закрытия
 */
function drop(reason = 'disconnect') {
	for (const sid of [...sessions.keys()]) finish(sid, null, null, reason)
}

// Количество открытых консолей
function size() {
	return sessions.size
}

module.exports = { open, input, resize, close, drop, size }

