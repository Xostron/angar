import api from '../config';

// Функция для обработки и форматирования ошибок API
function formatApiError(error, endpoint) {
	const timestamp = new Date().toISOString();
	const errorId =
		Date.now().toString(36) + Math.random().toString(36).substr(2);

	// Реальный адрес запроса: без него 404 (неверный маршрут/reverse-proxy)
	// невозможно отличить от недоступного backend (502/network error).
	const method = (error.config?.method || 'get').toUpperCase();
	const url = `${error.config?.baseURL || ''}${error.config?.url || endpoint}`;

	let formattedError = {
		id: errorId,
		timestamp,
		endpoint,
		method,
		url,
		message: 'Неизвестная ошибка',
		type: 'UNKNOWN_ERROR',
		status: null,
		originalError: error,
	};

	if (error.response) {
		// Сервер ответил с кодом ошибки
		formattedError = {
			...formattedError,
			type: 'SERVER_ERROR',
			status: error.response.status,
			message:
				error.response.data?.message ||
				`Ошибка сервера (${error.response.status})`,
			data: error.response.data,
		};

		switch (error.response.status) {
			case 400:
				formattedError.message = 'Неверный запрос к серверу';
				break;
			case 401:
				formattedError.message = 'Необходима авторизация';
				break;
			case 403:
				formattedError.message = 'Доступ запрещен';
				break;
			case 404:
				formattedError.message = 'Ресурс не найден';
				break;
			case 500:
				formattedError.message = 'Внутренняя ошибка сервера';
				break;
			case 502:
				formattedError.message = 'Сервер временно недоступен';
				break;
			case 503:
				formattedError.message = 'Сервис временно недоступен';
				break;
		}
	} else if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
		// Таймаут запроса (axios при таймауте тоже заполняет error.request,
		// поэтому проверяем код ДО ветки error.request)
		formattedError = {
			...formattedError,
			type: 'TIMEOUT_ERROR',
			message: `Превышено время ожидания ответа от сервера: ${method} ${url}`,
		};
	} else if (error.request) {
		// Запрос был отправлен, но ответ не получен
		formattedError = {
			...formattedError,
			type: 'NETWORK_ERROR',
			message: `Ошибка сети или сервер недоступен: ${method} ${url}`,
		};
	} else {
		// Ошибка настройки запроса
		formattedError = {
			...formattedError,
			type: 'REQUEST_ERROR',
			message: error.message || 'Ошибка при формировании запроса',
		};
	}

	console.error(`API Error [${errorId}] ${method} ${url}:`, formattedError);
	return formattedError;
}

function get(code) {
	return new Promise((resolve, reject) => {
		const endpoint = `web/service/${code}`;
		const config = {
			method: 'GET',
			maxBodyLength: Infinity,
			url: endpoint,
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'no-cache, no-store, must-revalidate',
				Pragma: 'no-cache',
				Expires: '0',
			},
			timeout: 10000,
		};

		api(config)
			.then((r) => {
				console.log(`Response service_angar/${code}`, r.data);
				resolve(r.data);
			})
			.catch((error) => {
				const formattedError = formatApiError(error, endpoint);
				reject(formattedError);
			});
	});
}

function del(code) {
	return new Promise((resolve, reject) => {
		const endpoint = `web/service/${code}`;
		const config = {
			method: 'DELETE',
			maxBodyLength: Infinity,
			url: endpoint,
			headers: {
				'Content-Type': 'application/json',
				'Cache-Control': 'no-cache, no-store, must-revalidate',
				Pragma: 'no-cache',
				Expires: '0',
			},
			timeout: 10000,
		};

		api(config)
			.then((r) => {
				console.log(`Response service_angar/${code}`, r.data);
				resolve(r.data);
			})
			.catch((error) => {
				const formattedError = formatApiError(error, endpoint);
				reject(formattedError);
			});
	});
}

function post(code, data) {
	return new Promise((resolve, reject) => {
		const endpoint = `web/service/${code}`;
		const config = {
			method: 'POST',
			maxBodyLength: Infinity,
			url: endpoint,
			headers: {
				'Cache-Control': 'no-cache, no-store, must-revalidate',
				Pragma: 'no-cache',
				Expires: '0',
			},
			timeout: 10000,
			data,
		};
		console.log('post', code, data);
		// Для обычных данных
		if (code !== 'file')
			config.headers['Content-Type'] = 'application/json';
		// Для файлов
		else config.headers['Content-Type'] = 'multipart/form-data';
		api(config)
			.then((r) => {
				console.log(`Response service_angar/${code}`, r.data);
				resolve(r.data);
			})
			.catch((error) => {
				console.log('post error', error);
				const formattedError = formatApiError(error, endpoint);
				reject(formattedError);
			});
	});
}

export { get, post, del };
