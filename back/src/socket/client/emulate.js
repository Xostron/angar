#!/usr/bin/env node
/**
 * Эмулятор PC-терминала: проверка управления через сокет без реального ангара.
 *
 * Подключается к Tenta как PC-терминал (namespace /pc) и позволяет:
 * - видеть команды, которые Tenta отправляет этому терминалу;
 * - подтверждать команды либо не подтверждать их (проверка повторной доставки);
 * - выполнять команды реально (--exec) либо только принимать (по умолчанию);
 * - отправлять состояние (pc:state) и скриншот рабочего стола (pc:screenshot);
 * - работать без Tenta (--local): команды вводятся в консоли терминала.
 *
 * Запуск:
 *   node src/socket/client/emulate.js            # подключиться к Tenta (без выполнения команд)
 *   node src/socket/client/emulate.js --exec     # выполнять команды на этом PC
 *   node src/socket/client/emulate.js --local    # без Tenta, выполнение команд из консоли
 *   node src/socket/client/emulate.js --ip 10.20.77.22 --pcid <id> --strict
 *
 * Переменные окружения: EMU_IP, EMU_PCID (IP и pcId эмулируемого терминала).
 * --strict - не разрешать подключение с локального хоста (PC_ALLOW_LOCAL=0).
 *
 * Команды консоли: help, state, shot, send, ack, exec, quit
 */
const path = require('path')
require('module-alias/register')
require('dotenv').config({ path: path.join(__dirname, '../../../.env') })

const readline = require('readline')

// Аргументы запуска
const args = process.argv.slice(2)

// Наличие флага
function has(flag) {
	return args.includes(flag)
}

// Значение аргумента (--ip 10.0.0.5)
function value(flag) {
	const index = args.indexOf(flag)
	return index >= 0 ? args[index + 1] : null
}

// IP эмулируемого терминала (иначе - IP из .env)
const ip = value('--ip') ?? process.env.EMU_IP
if (ip) process.env.IP = ip

// Идентификатор PC в базе Tenta
const pcId = value('--pcid') ?? process.env.EMU_PCID

// Эмулятор обычно запускают на рабочей машине, а не на PC
if (!has('--strict')) process.env.PC_ALLOW_LOCAL = '1'

const pc = require('@socket/client')
const config = require('@socket/client/config')
const command = require('@socket/client/command')
const log = require('@socket/client/log')

// pcId эмулируемого терминала (иначе - data/pc.json)
config.setPcId(pcId)
// Без --exec команды только принимаются (эмуляция, не выполнение)
command.setDry(!has('--exec'))

// Консоль эмулятора
const rl = readline.createInterface({
	input: process.stdin,
	output: process.stdout,
	prompt: 'emu> ',
})

// Справка по командам консоли
function help() {
	console.log(`
Команды эмулятора:
  help                - эта справка
  state [json]        - отправить состояние на Tenta (pc:state)
  shot [json]         - скриншот рабочего стола на Tenta (pc:screenshot)
  send <code> [json]  - выполнить команду локально (как Tenta по сокету)
  ack on|off          - подтверждать команды Tenta (off - проверка повторов)
  exec on|off         - выполнять команды Tenta на этом PC (on) или только принимать
  quit / exit         - выход
`)
}

// Отправка состояния (демо-данные, если json не передан)
async function sendState(tail) {
	const data = tail
		? JSON.parse(tail)
		: [{ key: 'emulate', value: new Date().toISOString(), owner: 'emulator' }]
	const ack = await pc.emit('pc:state', { data, type: 'update' })
	console.log('Ответ Tenta:', ack)
}

// Отправка скриншота рабочего стола
async function sendShot(tail) {
	const params = tail ? JSON.parse(tail) : {}
	const screenshot = require('@socket/client/screen')
	const result = await screenshot(params)
	console.log('Скриншот отправлен:', result)
}

// Выполнение команды локально (без Tenta)
async function sendLocal(tail) {
	const [code, ...rest] = String(tail ?? '').split(/\s+/)
	if (!code) throw new Error('Укажите код команды: send <code> [json]')
	const data = rest.length ? JSON.parse(rest.join(' ')) : {}
	const run = require('@tool/command/tenta')
	const result = await run(code, data)
	console.log('Результат:', result)
}

// Обработка строки консоли
async function handle(input) {
	const line = String(input ?? '').trim()
	if (!line) return
	const index = line.indexOf(' ')
	const name = (index < 0 ? line : line.slice(0, index)).toLowerCase()
	const tail = index < 0 ? '' : line.slice(index + 1).trim()

	switch (name) {
		case 'help':
			return help()
		case 'state':
			return sendState(tail)
		case 'shot':
			return sendShot(tail)
		case 'send':
			return sendLocal(tail)
		case 'ack': {
			const on = !['off', '0', 'false', 'no'].includes(tail.toLowerCase())
			command.setAutoAck(on)
			return log.info(`Подтверждение команд Tenta: ${on ? 'включено' : 'выключено'}`)
		}
		case 'exec': {
			const on = ['on', '1', 'true', 'yes'].includes(tail.toLowerCase())
			command.setDry(!on)
			return log.info(`Выполнение команд Tenta: ${on ? 'включено' : 'только прием'}`)
		}
		case 'quit':
		case 'exit':
			return shutdown()
		default:
			return log.warn(`Неизвестная команда ${name}, help - список команд`)
	}
}

// Остановка эмулятора
function shutdown() {
	pc.close()
	rl.close()
	process.exit(0)
}

// Запуск
async function main() {
	if (has('--local')) {
		log.info('Режим без Tenta: команды выполняются локально (send <code> [json])')
	} else {
		const socket = pc.init()
		if (!socket)
			log.warn(
				'Клиент не запущен: проверьте IP/PC_ALLOW_LOCAL и API_URI (см. .env)',
			)
	}
	help()
	rl.prompt()
}

// Очередь команд консоли: выполняются строго по порядку
let chain = Promise.resolve()

// Обработка ввода консоли
rl.on('line', (line) => {
	chain = chain
		.then(() => handle(line))
		.catch((error) => log.error(error.message))
		.finally(() => rl.prompt())
	return chain
})

// Остановка по Ctrl+C
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

main().catch((error) => {
	log.error(error.message)
	process.exit(1)
})
