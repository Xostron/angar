const axios = require('axios');
const { api: apiUri } = require('@store/uri');

const api = axios.create({
	// Axios Interceptors
	// авто добавление куки
	withCredentials: true,
	// Базовый url: протокол берётся из uri (http/https текущей страницы),
	// поэтому работает и за TLS-прокси/NAT без mixed content
	baseURL: apiUri,
	// timeout: 10000,
	headers: {
		'Content-Type': 'application/json',
		'Cache-Control': 'no-cache, no-store, must-revalidate',
		Pragma: 'no-cache',
		Expires: '0',
	},
});

export default api;
