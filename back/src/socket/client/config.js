const fs = require('fs')
const path = require('path')
const { dataDir, data: store } = require('@store')

// Namespace PC-терминалов на сервере Tenta
const NAMESPACE = '/pc'
// Путь обработчика Socket.IO на сервере Tenta
const SOCKET_PATH = '/socket.io'
// Период подтверждения живости, мс
const HEARTBEAT = 30000
// Ожидание подтверждения (ack) от Tenta, мс
const ACK_TIMEOUT = 10000
// Пауза между попытками переподключения, мс
const RECONNECT_DELAY = 5000
// Максимальная пауза между попытками переподключения, мс
const RECONNECT_DELAY_MAX = 30000
// Лимит одновременных консолей на PC
const TERM_LIMIT = 5

// Режим связи с Tenta: состояние PC передаётся только по socket.io
// (HTTP-запрос angar/state не используется). Флаг окружения PC_ONLY_SOCKET
// позволяет переопределить значение (например, для отладки по HTTP).
const ONLY_SOCKET = true
// Разрешить подключение с локального хоста (эмулятор, отладка).
// emulate.js выставляет PC_ALLOW_LOCAL=1, если не указан --strict.
const ALLOW_LOCAL = false

// Идентификатор PC, заданный эмулятором (иначе - data/pc.json)
let pcIdOverride = null

// Флаг из env: 1/true/on/yes (по умолчанию def)
function flag(value, def = false) {
	if (value === undefined || value === null || value === '') return def
	return ['1', 'true', 'on', 'yes', 'да'].includes(String(value).trim().toLowerCase())
}

// Локальный хост (разработка/отладка) не является PC-терминалом
function isLocal(ip) {
	return ['127.0.0.1', 'localhost', '::1'].includes(String(ip ?? ''))
}

/**
 * Режим «только сокет»: состояние PC передаётся только через socket.io,
 * обычные HTTP-запросы не используются.
 * @returns {Boolean}
 */
function onlySocket() {
	return flag(process.env.PC_ONLY_SOCKET, ONLY_SOCKET)
}

// Строка без завершающих слэшей
function trim(value) {
	return String(value ?? '')
		.trim()
		.replace(/\/+$/, '')
}

/**
 * Базовый адрес сервера Tenta (без namespace и без /api).
 * Вычисляется из API_URI: https://host/api/ -> https://host
 */
function base() {
	return trim(process.env.API_URI).replace(/\/api$/i, '')
}

// Namespace PC-терминалов на сервере Tenta
function namespace() {
	return NAMESPACE
}

/**
 * Идентификатор PC в базе Tenta (коллекция pc).
 * PC получает раму при инициализации, поэтому pcId есть в data/pc.json.
 * Если файла нет - сервер определит терминал по коду (data/config.json),
 * IP используется только как резерв для старых терминалов.
 * Эмулятор может подставить свой pcId через setPcId (окружение не используется).
 */
function pcId() {
	if (pcIdOverride) return pcIdOverride
	try {
		const file = path.join(dataDir, 'pc.json')
		if (fs.existsSync(file)) {
			const doc = JSON.parse(fs.readFileSync(file, 'utf8'))
			if (doc?._id) return String(doc._id)
		}
	} catch (error) {
		// файла нет либо он повреждён - используем резервный источник
	}
	// Резерв: идентификатор PC в data/config.json
	const id = store?.config?.id
	return id ? String(id) : null
}

/**
 * Код PC (data/config.json -> code). Основной идентификатор терминала на Tenta:
 * позволяет найти PC за NAT, где IP терминала не совпадает с адресом подключения.
 * @returns {String|null}
 */
function code() {
	const value = store?.config?.code
	if (!value) return null
	return String(value).trim() || null
}

/**
 * Переопределение pcId (эмулятор PC). Значение живёт только в процессе.
 * @param {String|null} value Идентификатор PC или null - сброс
 */
function setPcId(value) {
	const id = String(value ?? '').trim()
	pcIdOverride = id || null
}

/**
 * Настройки клиента Socket.IO PC.
 * Адрес берётся из API_URI, остальное - константы модуля.
 * @returns {Object}
 */
function load() {
	const ns = namespace()
	return {
		// Адрес подключения (база + namespace)
		url: base() + ns,
		base: base(),
		namespace: ns,
		// Путь обработчика Socket.IO на сервере Tenta
		path: SOCKET_PATH,
		// IP терминала (заголовок ip для HTTP и auth.ip для socket)
		ip: process.env.IP ? String(process.env.IP) : null,
		// Разрешить подключение с локального хоста (эмулятор, отладка)
		allowLocal: flag(process.env.PC_ALLOW_LOCAL, ALLOW_LOCAL),
		// Идентификатор PC из data/pc.json
		pcId: pcId(),
		// Код PC из data/config.json (основной идентификатор на Tenta)
		code: code(),
		// Общий токен PC (если задан на сервере Tenta)
		token: process.env.PC_TOKEN ? String(process.env.PC_TOKEN) : null,
		// Период подтверждения живости, мс
		heartbeat: HEARTBEAT,
		// Ожидание подтверждения (ack) от Tenta, мс
		ackTimeout: ACK_TIMEOUT,
		// Пауза между попытками переподключения, мс
		reconnectDelay: RECONNECT_DELAY,
		// Максимальная пауза между попытками переподключения, мс
		reconnectDelayMax: RECONNECT_DELAY_MAX,
		// Состояние только по socket.io (HTTP-канал отключен)
		onlySocket: onlySocket(),
		// Лимит одновременных консолей на PC
		termLimit: TERM_LIMIT,
	}
}

module.exports = {
	load,
	base,
	namespace,
	pcId,
	code,
	setPcId,
	flag,
	onlySocket,
	isLocal,
}
