const fnPrepare = require('./prepare');
const { transmit } = require('@socket/client/state');
const { onlySocket } = require('@socket/client/config');
const { isRead } = require('@store');

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const offset = new Date().getTimezoneOffset();

// Время последнего предупреждения об отсутствии канала socket.io, мс
let lastWait = 0;

// Время последнего сообщения о режиме READ, мс
let lastReadLog = 0;

const apiConfig = (data, params) => ({
	method: 'POST',
	maxBodyLength: Infinity,
	url: 'angar/state',
	headers: {
		'Content-Type': 'application/json',
		ip: process.env.IP,
		'X-Client-Timezone': timezone,
		'X-Client-Timezone-Offset': offset,
	},
	data,
	params,
});

/**
 * Собрать данные по складам и отправить на Админ-сервер
 * PC -> Tenta
 * если запрос не успешен не фиксировать в аккумуляторе прошлых значений
 * @returns
 */
async function state() {
	try {
		// Пропуск отправки данных на локальном хосте
		if (['127.0.0.1', 'localhost'].includes(process.env.IP)) {
			console.log(
				'\x1b[32m%s\x1b[0m',
				`IP ${process.env.IP} не является публичным, пропуск отправки данных на Tenta`,
			);
			return false;
		}

		// Режим только чтения: состояние на Tenta не отправляется (data/config.json -> mode)
		if (isRead()) {
			if (Date.now() - lastReadLog > 60000) {
				lastReadLog = Date.now();
				console.log(
					'\x1b[32m%s\x1b[0m',
					'PC->Tenta: 1. Режим READ. Отправка состояния отключена',
				);
			}
			return false;
		}

		// Режим «только сокет»: пока канал не готов, данные не собираем и не отправляем
		if (onlySocket()) {
			const pc = require('@socket/client');
			if (!pc.isConnected()) {
				if (Date.now() - lastWait > 60000) {
					lastWait = Date.now();
					console.log(
						'\x1b[33m%s\x1b[0m',
						'PC->Tenta: нет соединения socket.io, ожидание (HTTP отключен)',
					);
				}
				return false;
			}
		}

		// Формирование state (значения данных по PC)
		console.log('\x1b[32m%s\x1b[0m', 'PC->Tenta: 1. Подготовка данных...');
		const o = await fnPrepare();
		console.log(
			'\x1b[32m%s\x1b[0m',
			'PC->Tenta: 1. ✅Подготовка пройдена',
		);

		// Если данные не готовы -> пропуск итерации
		if (!o) {
			console.log(
				'\x1b[32m%s\x1b[0m',
				'PC->Tenta: 2. ✅Данные не готовы. Операция закончена',
			);
			return false;
		}

		const { result, hub, present, diffing } = o;
		// Если изменений не было не отправляем запрос
		if (!result.length) {
			console.log(
				'\x1b[32m%s\x1b[0m',
				'PC->Tenta: 2. Изменений не было. Операция закончена',
			);
			return false;
		}

		// Передать данные INIT или delta
		console.log(
			'\x1b[32m%s\x1b[0m',
			'PC->Tenta: 2. Соединение с Tenta...',
			process.env.API_URI,
		);

		// hub.init = true Первый пул данных был отправлен
		// Первый пул данных (при перезапуске ангара) { type: 'init' }
		// Последующие данные params = null
		const params = hub?.init ? null : { type: 'init' };
		const config = apiConfig(result, params);
		// Передача состояния: socket.io (событие pc:state), при недоступности - HTTP
		const response = await transmit(result, params, config);

		console.log(
			'\x1b[32m%s\x1b[0m',
			'Подготовлено данных:',
			result?.length,
			Object.values(diffing ?? [])?.length,
			// JSON.stringify(result, null, ' ')
		);
		// Запрос не успешен
		if (response?.transport === 'none') {
			// Режим «только сокет»: канал недоступен, аккумулятор не обновляем -
			// накопленные данные уйдут после переподключения
			console.log(
				'\x1b[33m%s\x1b[0m',
				'PC->Tenta: 3. Ожидание канала socket.io, данные не отправлены',
				result?.length,
			);
			return false;
		}
		if (!response.data) {
			// || +diffing?.temp?.value === 15) {
			console.log(
				'\x1b[32m%s\x1b[0m',
				'❌Нет соединения с Tenta',
				response?.message,
				diffing?.temp?.value,
			);
			throw new Error(
				'PC->Tenta: 3. ❌Не удалось передать данные на Tenta',
			);
		}
		console.log(
			'\x1b[32m%s\x1b[0m',
			'2.5. ✅Аккумулятор обновлен',
			result?.length,
		);
		// Запрос успешен, обновляем прошлые значения
		// Инициализация пройдена
		hub.init = new Date();
		// Последние данные были успешны переданы
		hub.last = new Date();
		// Обновление прошлых значений: если различий не было (diffing),
		// то сохраняем текущий state (present), иначе прошлые + различия
		// hub.state = diffing === null ? present : { ...hub.state, ...diffing };
		// Раньше было как выше, и при первом прогоне hub.state = ссылке на present
		// Что привело к тому, что прошлые значения на сложных объектах всегда были обновлены по ссылке
		// Поэтому в hub.state - сохраняются клоны объектов
		hub.state =
			diffing === null
				? JSON.parse(JSON.stringify(present))
				: JSON.parse(JSON.stringify({ ...hub.state, ...diffing }));
		console.log(
			'\x1b[32m%s\x1b[0m',
			'3. ✅PC->Tenta: Данные переданы',
			result?.length,
			response?.transport,
		);
		return true;
	} catch (error) {
		throw error;
	}
}

// Очередь передачи состояния: prepare() меняет аккумулятор store.hub,
// поэтому сборка и отправка данных не должны выполняться параллельно
let chain = Promise.resolve();

/**
 * Передача состояния PC на Tenta.
 * Вызовы сериализуются: одновременно выполняется только одна передача.
 * @returns {Promise<boolean>} true - данные переданы
 */
function send() {
	const next = chain.then(state, state);
	chain = next.catch(() => {});
	return next;
}

module.exports = send;
module.exports.send = send;
