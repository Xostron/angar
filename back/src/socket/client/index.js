const { io } = require('socket.io-client')
const config = require('./config')
const log = require('./log')
const command = require('./command')
const terminal = require('./terminal')

// Экземпляр клиента и его настройки
let socket = null
let cfg = null
// Сервер Tenta авторизовал PC (получено приветствие pc:welcome)
let ready = false
// Таймер подтверждения живости
let timer = null

/**
 * Подключение PC к Socket.IO серверу Tenta (namespace /pc).
 * Постоянный канал: команды управления (pc:command) и состояние (pc:state).
 * Повторный вызов возвращает уже созданный экземпляр.
 *
 * @returns {Object|null} Клиент Socket.IO
 */
function init() {
	if (socket) return socket
	cfg = config.load()

	// Идентификация PC: код (основной), pcId либо IP (старые терминалы).
	// Локальный хост не является PC-терминалом (разработка/отладка).
	const identified = !!(cfg.code || cfg.pcId || cfg.ip)
	const local = cfg.ip ? config.isLocal(cfg.ip) : false
	if (!identified || (local && !cfg.allowLocal)) {
		log.warn(
			`Нет идентификатора PC (code ${cfg.code ?? '—'}, pcId ${cfg.pcId ?? '—'}, IP ${cfg.ip ?? '—'}), подключение к Tenta отменено`,
		)
		return null
	}

	if (!cfg.base) {
		log.warn('Не задан адрес сервера Tenta (API_URI), подключение отменено')
		return null
	}

	log.info(`Подключение к Tenta: ${cfg.url}`)

	socket = io(cfg.url, {
		path: cfg.path,
		transports: ['websocket', 'polling'],
		reconnection: true,
		reconnectionAttempts: Infinity,
		reconnectionDelay: cfg.reconnectDelay,
		reconnectionDelayMax: cfg.reconnectDelayMax,
		randomizationFactor: 0.5,
		timeout: 20000,
		// Идентификация терминала на сервере Tenta
		auth: {
			// Код PC - основной идентификатор, работает за NAT
			code: cfg.code ?? undefined,
			pcId: cfg.pcId ?? undefined,
			ip: cfg.ip ?? undefined,
			token: cfg.token ?? undefined,
		},
	})

	// Подключение установлено (ожидаем авторизацию на сервере)
	socket.on('connect', () => log.info(`Соединение установлено, socket.id=${socket.id}`))
	// Авторизация пройдена: сервер прислал данные терминала
	socket.on('pc:welcome', welcome)
	// Ошибка на стороне сервера Tenta (авторизация, сохранение состояния)
	socket.on('pc:error', (error) =>
		log.error(`Ошибка Tenta: ${error?.message ?? JSON.stringify(error)}`),
	)
	// Не удалось установить соединение
	socket.on('connect_error', onError)
	// Соединение потеряно (переподключение выполняет сам клиент)
	socket.on('disconnect', onDisconnect)
	// Команда управления от Tenta (с подтверждением доставки)
	socket.on('pc:command', (payload, ack) => command(payload, ack))
	// Консоль Tenta: shell на PC через node-pty (поток без подтверждений)
	socket.on('pc:terminal:open', (payload, ack) => terminal.open(payload, ack))
	socket.on('pc:terminal:input', (payload) => terminal.input(payload))
	socket.on('pc:terminal:resize', (payload) => terminal.resize(payload))
	socket.on('pc:terminal:close', (payload) => terminal.close(payload))

	// Диагностика переподключения
	socket.io.on('reconnect_attempt', (attempt) =>
		log.info(`Переподключение к Tenta, попытка ${attempt}`),
	)

	return socket
}

/**
 * Приветствие сервера: PC авторизован, можно передавать состояние.
 * @param {Object} data { pcId, ip, socketId, namespace, date }
 */
function welcome(data) {
	ready = true
	log.ok(
		`PC подключен к Tenta: ${data?.ip ?? cfg.ip}, code ${data?.code ?? cfg.code ?? '—'}, pcId ${data?.pcId ?? cfg.pcId ?? '—'}`,
	)
	startHeartbeat()
	// Сразу сообщаем серверу, что терминал на связи
	beat()
}

// Запуск периодического подтверждения живости
function startHeartbeat() {
	stopHeartbeat()
	if (!cfg?.heartbeat) return
	timer = setInterval(beat, cfg.heartbeat)
	// Таймер не должен удерживать процесс при остановке сервера
	if (typeof timer.unref === 'function') timer.unref()
}

// Остановка подтверждения живости
function stopHeartbeat() {
	if (timer) clearInterval(timer)
	timer = null
}

// Подтверждение живости (сервер обновляет дату online в БД)
async function beat() {
	try {
		await emit('pc:heartbeat', { date: new Date() })
	} catch (error) {
		log.warn(`Нет подтверждения живости: ${error.message}`)
	}
}

// Ошибка подключения
function onError(error) {
	ready = false
	stopHeartbeat()
	log.warn(`Не удалось подключиться к Tenta: ${error?.message ?? error}`)
}

// Потеря соединения
function onDisconnect(reason) {
	ready = false
	stopHeartbeat()
	// Оболочки не должны оставаться висеть без управляющей консоли
	terminal.drop('disconnect')
	log.warn(`Соединение с Tenta потеряно: ${reason}`)
}

/**
 * Отправка события на сервер Tenta с ожиданием подтверждения (ack).
 *
 * @param {String} event Имя события
 * @param {Object} payload Данные
 * @param {Number} timeout Ожидание подтверждения, мс
 * @returns {Promise<Object|null>} Ответ сервера
 */
function emit(event, payload, timeout = cfg?.ackTimeout ?? 10000) {
	return new Promise((resolve, reject) => {
		if (!socket || !socket.connected)
			return reject(new Error('Нет соединения с Tenta'))

		let done = false
		let t = null

		function finish(error, result) {
			if (done) return
			done = true
			if (t) clearTimeout(t)
			return error ? reject(error) : resolve(result ?? null)
		}

		t = setTimeout(
			() => finish(new Error(`Tenta не подтвердила ${event} за ${timeout} мс`)),
			timeout,
		)

		try {
			socket.emit(event, payload, (result) => finish(null, result))
		} catch (error) {
			finish(error)
		}
	})
}

// Текущий клиент Socket.IO
function get() {
	return socket
}

// Канал готов к обмену данными (соединение + авторизация)
function isConnected() {
	return !!(socket && socket.connected && ready)
}

// Остановка клиента (graceful shutdown)
function close() {
	stopHeartbeat()
	ready = false
	// Закрываем консоли до разрыва соединения
	terminal.drop('shutdown')
	if (!socket) return
	socket.removeAllListeners()
	socket.disconnect()
	socket = null
	cfg = null
}

// Настройки клиента (null до инициализации)
function settings() {
	return cfg
}

/**
 * Переподключение с актуальными настройками (например, после смены кода PC).
 * Старое соединение закрывается: сервер авторизует PC уже по новому коду.
 * @returns {Object|null} Новый клиент Socket.IO
 */
function reload() {
	close()
	return init()
}

module.exports = { init, get, emit, isConnected, close, reload, config: settings }
