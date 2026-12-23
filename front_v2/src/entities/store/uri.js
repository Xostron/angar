// Настройки uri
// Протокол берём у текущей страницы (http/https): за TLS-прокси/NAT запросы
// должны идти по тому же протоколу, иначе браузер блокирует их (mixed content).
const scheme = window.location.protocol; // 'http:' | 'https:'
const apiPort = '4000';
// Host вместе с портом, с которого загружена страница. Благодаря этому фронт
// работает и напрямую (10.20.110.198), и через NAT (например
// http://192.168.21.98:8080) без пересборки.
let uri = window.location.host;

if (process.env.NODE_ENV === 'development') {
  console.log('Development');
  const test = '192.168.21.41:4000';
  uri = test;
  console.log('В режиме development, uri: ' + uri);
}

// Hostname без порта, с учётом режима (dev -> тестовый IP).
// Используется как адрес PC по умолчанию (pcApi сам добавляет :4000).
const host = uri.split(':')[0];

/**
 * HTTP API — тот же origin + префикс /api/.
 * ВАЖНО: reverse-proxy (nginx) должен пробрасывать /api/ на backend
 * БЕЗ срезания префикса (proxy_pass http://localhost:4000;).
 */
const api = `${scheme}//${uri}/api/`;

/**
 * Socket.IO — тот же origin, что и страница.
 */
const socket = `${scheme}//${uri}`;

/**
 * Адрес backend Angar для запросов напрямую к конкретному PC по IP.
 * Используется страницей «Сервис»: обращение к service-эндпоинтам конкретного
 * терминала (а не к тому, где открыта страница).
 *
 * @param {string} ip IP-адрес PC (или host[:port])
 * @returns {string} Базовый URL backend PC, например http://192.168.21.57:4000/api/
 */
function pcApi(ip) {
  return `${scheme}//${ip}:${apiPort}/api/`;
}

export { host, scheme, api, socket, pcApi };
export default { uri, host, scheme, socket, api, pcApi };
