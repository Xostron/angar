const fs = require('fs').promises;
const os = require('os');
const path = require('path');
const { exec } = require('child_process');

// Пределы количества строк вывода
const MIN_LINES = 10;
const MAX_LINES = 1000;
const DEF_LINES = 300;
// Таймаут команды pm2, мс (запрос с фронта ограничен 10 с)
const TIMEOUT = 8000;
// Сколько байт читаем с конца файла лога (резервный вариант)
const TAIL_BYTES = 256 * 1024;
// Папка логов pm2 (на PC это ~/.pm2/logs)
const DIR = process.env.PM2_LOG_DIR || path.join(os.homedir(), '.pm2', 'logs');

/**
 * Количество строк в допустимом диапазоне
 * @param {Number|String} value Запрошенное количество строк
 * @returns {Number} Строк в пределах MIN_LINES..MAX_LINES
 */
function clampLines(value) {
	const n = Number(value);
	if (!Number.isFinite(n)) return DEF_LINES;
	return Math.min(MAX_LINES, Math.max(MIN_LINES, Math.floor(n)));
}

/**
 * Удаление ANSI-последовательностей (цвета в терминале фронта заданы стилями)
 * @param {String} text Вывод команды
 * @returns {String} Текст без управляющих кодов
 */
function stripAnsi(text) {
	return String(text ?? '').replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '');
}

/**
 * Последние строки текста (переводы строк приводятся к \n)
 * @param {String} text Исходный текст
 * @param {Number} lines Сколько строк оставить
 * @returns {String} Хвост текста
 */
function tail(text, lines) {
	const clean = String(text ?? '')
		.replace(/\r\n/g, '\n')
		.replace(/^\uFEFF/, '');
	return clean.split('\n').slice(-lines).join('\n').trimEnd();
}

/**
 * Последние строки файла (читается только хвост файла, а не весь лог)
 * @param {String} file Путь к файлу
 * @param {Number} lines Сколько строк вернуть
 * @returns {Promise<String>} Хвост файла
 */
async function fileTail(file, lines) {
	const handle = await fs.open(file, 'r');
	try {
		const { size } = await handle.stat();
		const start = Math.max(0, size - TAIL_BYTES);
		const buffer = Buffer.alloc(size - start);
		await handle.read(buffer, 0, buffer.length, start);
		return tail(buffer.toString('utf8'), lines);
	} finally {
		await handle.close();
	}
}

/**
 * Резервное чтение логов из папки pm2: используется, если команда pm2 недоступна
 * @param {Number} lines Сколько строк вернуть
 * @returns {Promise<String>} Логи всех процессов
 */
async function logsFromFiles(lines) {
	let files = [];
	try {
		files = (await fs.readdir(DIR)).filter((name) => name.endsWith('.log'));
	} catch (error) {
		throw new Error(`Логи pm2 не найдены (${DIR}): ${error.message}`);
	}

	if (!files.length) throw new Error(`В папке ${DIR} нет файлов логов`);

	const parts = [];
	for (const name of files.sort()) {
		const text = await fileTail(path.join(DIR, name), lines);
		if (text) parts.push(`===== ${name} =====\n${text}`);
	}

	if (!parts.length) throw new Error('Логи pm2 пусты');
	return tail(parts.join('\n\n'), lines);
}

/**
 * Снимок вывода команды `pm2 logs` (без потока: печатает хвост и завершается)
 * @param {Number} lines Сколько строк запросить у pm2
 * @returns {Promise<String>} Вывод команды
 */
function execPm2(lines) {
	return new Promise((resolve, reject) => {
		const cmd = `pm2 logs --raw --nostream --lines ${lines}`;
		exec(
			cmd,
			{ encoding: 'utf8', maxBuffer: 10 * 1024 * 1024, timeout: TIMEOUT },
			(error, stdout, stderr) => {
				// Логи pm2 идут в stdout; stderr (в т.ч. текст ошибки команды) берём только при её наличии
				const text = tail(stripAnsi(stdout ?? ''), lines);
				if (!text)
					return reject(
						error ||
							new Error(`pm2 logs пуст${stderr ? `: ${stderr.trim()}` : ''}`),
					);
				resolve(text);
			},
		);
	});
}

/**
 * Лог PC: последние строки вывода `pm2 logs`, при недоступности pm2 — файлы логов
 * @param {Number|String} value Количество строк
 * @returns {Promise<Object>} { log, source, lines }
 */
async function logsPm2(value) {
	const lines = clampLines(value);

	try {
		const log = await execPm2(lines);
		return { log, source: 'pm2', lines };
	} catch (error) {
		console.log('pm2 logs недоступен:', error.message);
	}

	const log = await logsFromFiles(lines);
	return { log, source: 'file', lines };
}

module.exports = logsPm2;
