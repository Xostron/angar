const pc = require('./pc');
const signal = require('./signal');
const getStore = require('./store');
const setting = require('./setting');
const sensor = require('./sensor');
const monitoring = require('./monitoring')
const express = require('express');
const router = express.Router();

/**
 * Логирование ошибок запроса чтения: печатает ошибку, если ответ её содержит
 * (статус >= 400 либо поле error/txt).
 * @param {Object} req Запрос
 * @param {Object} res Ответ
 * @param {Function} next Следующий обработчик
 */
function errorLog(req, res, next) {
	const json = res.json.bind(res);
	res.json = (body) => {
		const status = res.statusCode;
		const error = body?.error ?? body?.txt;
		if (status >= 400 || error) {
			console.error(
				`[angar/read] ${req.method} ${req.originalUrl} -> ${status}:`,
				error ?? body,
			);
		}
		return json(body);
	};
	next();
}

function read() {
	// Логирование ошибок чтения (HTTP-фолбэк чтений service)
	router.use(errorLog);
	// Карточки PC
	router.get('/pc', pc());
	// Карточки секций || секция
	router.get('/store/:bldId/:secId', getStore());
	// Экран датчики
	router.get('/sensor/:bldId/:secId', sensor());
	// Экран сигналы
	router.get('/signal/:bldId', signal());
	// Экран настройки
	router.get('/setting/:bldId/:codeS/:codeP', setting());
	// Экран мониторинг
	router.get('/monitoring/:bldId', monitoring());
	return router;
}

module.exports = read;
