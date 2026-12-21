const axios = require('axios');
const { data: store } = require('@store');

const api = axios.create({
	// Axios Interceptors
	// авто добавление кук
	withCredentials: true,
	// Базовый url
	baseURL: process.env.API_URI,
	timeout: 10000,
});

// Добавляем интерцептор, который сработает перед каждым запросом
api.interceptors.request.use((config) => {
	// Идентификация PC на AdminServer: код, pcId (Tenta) и IP (старые терминалы).
	// Код читается из data/config.json в момент запроса - его можно изменить
	// без перезапуска процесса (см. tool/init/set_code).
	const conf = store.config ?? {};
	if (conf.code) config.headers['code'] = String(conf.code);
	if (conf.id) config.headers['pcid'] = String(conf.id);
	if (process.env.IP) config.headers['ip'] = String(process.env.IP);

	// Добавляем таймзоны в заголовки
	config.headers['X-Client-Timezone'] =
		Intl.DateTimeFormat().resolvedOptions().timeZone;
	config.headers['X-Client-Timezone-Offset'] = new Date().getTimezoneOffset();

	return config;
});
// Перехват 401 ошибки Не авторизованный пользователь
api.interceptors.response.use(
	(response) => {
		// console.log('\n\napi.interceptors.response.use', response);
		return response;
	},
	async (error) => {
		// console.log('\n\napi.interceptors.response.use error', error);
		// Обрабатываем ошибку
		const original = error.config;
		if (!error.response) {
			return error;
		}
		const st = error.response.status;
		// Обработка статусов
		return error;
	},
);

module.exports = api;
