const { timeout } = require('@tool/message/plc_module')
const make = require('../make')
const Aboc = require('@tool/abort_controller')
const {data:store, isRead} = require('@store/index')
/**
 * Записать данные в модули
 * @param {*} obj Глобальные данные о складе
 * @returns
 */
async function write(arr) {
	// console.log(9911, arr)
	try {
		// Режим только чтения без записи в модули (data/config.json -> mode)
		if (isRead()) {
			console.log('Режим READ: запись в модули отключена')
			return null
		}
		if (!Array.isArray(arr) || !arr.length) return null

		const ok = {}
		for (const m of arr) {
			if (Aboc.check()) return

			const idsM = m._id
			const idsB = m.buildingId

			// Проверка модуля (антидребезг или ошибка модуля)
			if (!timeout(idsB, idsM, m.ip, m)) continue

			// Запись данных в модуль
			const v = await make(m, 'write')

			await pause(store.tPause)

			const k = m.name + m.ip + (m.slave ?? '')
			ok[k] = v
		}
		// console.log(9922, ok)
		return ok
	} catch (error) {
		console.error(error)
	}
}

// Пауза
function pause(n) {
	return new Promise((res) => setTimeout(res, n))
}

module.exports = write
