// Настройки uri
// Протокол берём у текущей страницы (http/https): за TLS-прокси/NAT запросы
// должны идти по тому же протоколу, иначе браузер блокирует их (mixed content).
const scheme = window.location.protocol; // 'http:' | 'https:'
// Host вместе с портом, с которого загружена страница. Благодаря этому фронт
// работает и напрямую (10.20.110.198), и через NAT (например
// http://192.168.21.98:8080) без пересборки.
let uri = window.location.host;

if (process.env.NODE_ENV === 'development') {
  console.log('Development');
  const test = '192.168.21.41:4000';
//   const test = '10.20.77.22';
  uri = test;

  console.log('В режиме development, uri: ' + uri);
}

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

export { scheme, api, socket };
export default { uri, scheme, socket, api };
