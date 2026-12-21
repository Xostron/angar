const axios = require('axios');
const uri = require('@store/uri');

const api = axios.create({
	// Axios Interceptors
	// авто добавление кук
	withCredentials: true,
	// Базовый url: тот же origin, что и страница (работает за NAT/reverse-proxy).
	// Протокол (http/https) уже учтён в @store/uri, поэтому здесь его не добавляем.
	baseURL: uri.api,
	// timeout: 10000,
	headers: {
		'Content-Type': 'application/json',
		'Cache-Control': 'no-cache, no-store, must-revalidate',
		Pragma: 'no-cache',
		Expires: '0',
	},
});

export default api;
