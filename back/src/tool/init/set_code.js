const { data: store } = require('@store');
const clear = require('./clear');
const { init } = require('./index');

// Защита от параллельных смен кода (двойной клик в web, повтор команды)
let busy = false;

// Пауза перед переподключением сокета, мс: ответ на запрос должен уйти раньше
const RELOAD_DELAY = 1000;

// Пустая рама: web не должен видеть структуру предыдущего склада
const EMPTY_FRAME = { building: [], factory: {}, weather: {}, remote: [] };

/**
 * Смена кода PC.
 *
 * Последовательность (порядок важен - терминал не должен работать по старой структуре):
 * 1. Очистка локальной структуры склада, если код изменился.
 * 2. Запись нового кода в data/config.json.
 * 3. Отправка пустой рамы на web.
 * 4. Запрос конфигурации у AdminServer по новому коду (tool/init).
 * 5. Переподключение сокета: сервер идентифицирует PC по новому коду.
 *
 * @param {String} code Новый код PC
 * @returns {Promise<Object>} Результат: { code, changed, init }
 */
async function setCode(code) {
	const value = String(code ?? '').trim();
	if (!value) throw new Error('Не передан код PC');
	if (busy) throw new Error('Смена кода уже выполняется');

	busy = true;
	try {
		const prev = store.config?.code ? String(store.config.code) : '';
		const changed = prev !== value;

		// Пока не пришла новая конфигурация, терминал не должен работать по старой
		if (changed) clear();

		// При смене кода pcId предыдущего склада не должен участвовать в поиске
		// (на Tenta приоритет у pcId) - сбрасываем, новый придёт с конфигурацией
		store.config = {
			...(store.config ?? {}),
			code: value,
			...(changed ? { id: null } : {}),
		};
		store.saveConfig();

		if (changed) {
			try {
				require('@socket/emit').cEquip(EMPTY_FRAME);
			} catch (error) {
				console.error('Не удалось отправить пустую раму на web:', error.message);
			}
		}

		const result = await init();

		// Сокет подключён с прежним кодом - переподключаем с новым.
		// Небольшая задержка: ответ на HTTP-запрос/подтверждение команды по
		// socket.io должны уйти до разрыва соединения.
		if (changed) {
			const timer = setTimeout(() => {
				try {
					require('@socket/client').reload?.();
				} catch (error) {
					console.error('Не удалось переподключить сокет:', error.message);
				}
			}, RELOAD_DELAY);
			if (typeof timer.unref === 'function') timer.unref();
		}

		return { code: result?.code ?? value, changed, init: result };
	} finally {
		busy = false;
	}
}

module.exports = setCode;
module.exports.EMPTY_FRAME = EMPTY_FRAME;
