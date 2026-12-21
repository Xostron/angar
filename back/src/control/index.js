const hrtime = process.hrtime.bigint
const os = require('os')
const writeVal = require('@tool/control/write/index')
const { cValue, cAlarm } = require('@socket/emit')
const { data: store, isRead } = require('@store/index')
const { delay } = require('@tool/command/time')
const webAlarm = require('@tool/web_alarm')
const { statOnChange } = require('../stat')
const analysis = require('./analysis')
const writeLock = require('./lock')
const convCmd = require('./output')
const main = require('./main')
const save = require('./save')
const data = require('./data')
const battery = require('@tool/scripts/battery')
const Aboc = require('@tool/abort_controller')
const writeStore = require('./save/extra')
const writeIO = require('../client/plc_io/write')
const resetIO = require('../client/plc_io/reset')
const { reset } = require('@tool/reset')

// Контроль работы склада
async function control() {
	// obj создаётся до try: режим (микросервис/монолит) должен возвращаться
	// даже при прерывании цикла командой оператора (Aboc)
	const obj = JSON.parse(data)
	// Режим опроса: из рамы (data/pc.json), при обрыве цикла - прошлое значение,
	// иначе store.isIo на один цикл переключался бы в «монолит»
	let isIo = store.isIo
	try {
		// Проверка состояния батареи
		battery()
		// testBattery()
		// Начало отсчета цикла
		// Анализ данных с модулей ПЛК и отправка на Web-клиент
		await Aboc.asycall(analysis)(obj)
		// await analysis(obj)
		isIo = obj.data.pc?.isIo ?? store.isIo
		// Логика
		Aboc.call(main)(obj)
		// Выхода: Команды управления
		Aboc.call(convCmd)(obj)
		// Выхода: Блокировки
		Aboc.call(writeLock)(obj)
		// writeLock(obj)
		// Выхода: Запись в модули: [микросервис] : [монолит]
		// В режиме READ (data/config.json -> mode) управляющие записи запрещены:
		// writeVal/writeIO отключаются сами, сброс аварии (resetIO) - здесь
		isIo ? await writeIO(obj.output) : await writeVal(obj.output)
		isIo && !isRead() ? await resetIO(obj.output) : null
		// Аварии для web
		const alr = await Aboc.asycall(webAlarm)(obj)
		// Статистика
		Aboc.call(statOnChange)(obj, alr?.history)
		// Сохранение пользовательских настроек склада retain/data.json
		await Aboc.asycall(save)(obj)

		// В режиме микросервиса
		isIo ? await delay(300) : null
		// await delay(4000)
		Aboc.refresh()
	} catch (error) {
		await delay(5000)
		exception(error)
	}
	return isIo
}

// Главный цикл управления
async function loop() {
	// Кол-во ядер ПЛК
	const total = os.cpus().length

	while (!store.shutdown) {
		// Точка отсчета цикла
		const bgn = hrtime()

		titleLog(total)

		// Инициализация глобального аккумулятора
		await writeStore()
		// Основной цикл программы
		store.isIo = await control()

		// Счетчик циклов
		store.cycleId = store.cycleId >= 32767 ? 0 : ++store.cycleId
		// Сброс флага первого цикла
		store._first = false

		// Время цикла, мс
		store._cycle_ms_ = (Number(hrtime() - bgn) / 1e6) | 0

		// Доп задержка при слишком быстрых циклах (время обычного цикла от 300 мс)
		if (store._cycle_ms_ < 70) {
			await delay(5000)
			console.log('Включена защита при быстрых циклах < 0.07c => 5с')
		}

		// Сброс флага store.reset
		store.isIo ? null : reset(null, false, false)

		infoLog(store._cycle_ms_)

		// console.log('Использовано памяти: ', process.memoryUsage())
		// console.log('Статистика: ', v8.getHeapStatistics())
	}
	// Graceful Shutdown
	store.end = true
}

// Обработка ошибок сервера
function exception(err) {
	console.log('Control error: ', err)
	// Web: socket ошибка сервера
	const e = err.toString().slice(7)
	cAlarm([{ type: 'alr', message: e }])
	// Web: socket пустые значения
	cValue({})
}

function testBattery() {
	// store.battery = true
	// blink
	// if (!store.battery) return (store.battery = true)
	// if (store.battery) return (store.battery = false)
}

function titleLog(total, x = 30) {
	// В режиме микросервиса отображаем через каждые 8 циклов
	const t = `\n-------------------Начало Process ID: ${process.pid}. ID CYCLE ${store.cycleId}. Кол-во ядер ${total}-------------------`
	if (store.isIo && store.cycleId % x === 0) console.log('\x1b[35m%s\x1b[0m', t)
	// В режиме монолита отображаем всегда
	else if (!store.isIo) console.log('\x1b[35m%s\x1b[0m', t)
}

function infoLog(cycle, x = 30) {
	const t1 = `Режим  ${store.isIo ? 'микросервиса' : 'монолита'} `
	const t2 = `Время цикла ${(cycle / 1000).toFixed(2) + ' сек'}`

	// В режиме микросервиса отображаем через каждые 8 циклов
	if (store.isIo && store.cycleId % x === 0) {
		console.log('\x1b[35m%s\x1b[0m', t1)
		console.log('\x1b[35m%s\x1b[0m', t2)
	}
	// В режиме монолита отображаем всегда
	else if (!store.isIo) {
		console.log('\x1b[35m%s\x1b[0m', t1)
		console.log('\x1b[35m%s\x1b[0m', t2)
	}
}

module.exports = loop
