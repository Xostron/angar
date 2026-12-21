// Префикс сообщений клиента Socket.IO
const PREFIX = 'PC->Tenta (socket)'

function out(color, msg, ...args) {
	console.log(`${color}%s\x1b[0m`, `${PREFIX}: ${msg}`, ...args)
}

// Информационное сообщение
function info(msg, ...args) {
	out('\x1b[36m', msg, ...args)
}

// Успешно выполненное действие
function ok(msg, ...args) {
	out('\x1b[32m', msg, ...args)
}

// Предупреждение (связь, повторы, откат на HTTP)
function warn(msg, ...args) {
	out('\x1b[33m', msg, ...args)
}

// Ошибка
function error(msg, ...args) {
	out('\x1b[31m', msg, ...args)
}

module.exports = { info, ok, warn, error }
