const { isExtralrm } = require('@tool/message/extralrm')
const { setACmd } = require('@tool/command/set')
const { isСoolerCombiVNO, isCoolerCombiOn } = require('@tool/combi/is')
const { getStateClr } = require('@tool/cooler')
const { data: store } = require('@store')

/**
 * Команда авторежима на плавный пуск/стоп ВНО секции
 * @param {*} bld Id склада
 * @param {*} resultFan Задание на включение ВНО
 * @param {*} s Настройки склада
 * @param {*} start команда авторежим: пуск/стоп ВНО секции
 */
function fnACmd(bld, resultFan, obj, bdata, isNormal) {
	const start = resultFan.start.includes(true)
	if (!bdata?.s) return
	const idB = bld._id
	const delay = bdata.s.fan.delay * 1000
	// Запрет работы ВНО
	resultFan.list.forEach((idS) => {
		const mode = obj.retain?.[bld._id]?.mode?.[idS]
		const st = getStateClr(idS, obj)
		const a = [
			[!obj?.retain?.[idB]?.start, 'Склад выключен'],
			[isExtralrm(idB, idS, 'local'), 'Переключателя на щите'],
			[isExtralrm(idB, null, 'local'), 'Переключателя на щите'],
			[!obj?.retain?.[idB]?.mode?.[idS], 'Секция не в авто'],
			[!isCoolerCombiOn(bld, bdata), 'Комби-холод: испарители выключены'],
			[
				!isСoolerCombiVNO(bld, idS, obj, bdata),
				'Комби-холод: если ВНО испарителей выключены, то блокировать ВНО секций',
			],
			[
				st.includes('off-off-on') || st.includes('off-off-off-add'),
				'Включена оттайка или слив воды',
			],
			[isExtralrm(bld._id, null, 'alarm'), 'Нажат аварийный стоп'],
			[isExtralrm(idB, idS, 'vlvLim'), 'Нет питания концевиков данной секции'],
			[isExtralrm(idB, null, 'bldOff'), 'Нажата кнопка выключения склада'],
			[isExtralrm(bld._id, null, 'sb'), 'Авария питания'],
			[isExtralrm(idB, idS, 'alrClosed') && mode === true && isNormal, 'Низкая темп. канала'],
			[isExtralrm(idB, null, 'alrClosed') && mode === true, 'Низкая темп. канала'],
		]
		// Выключение ВНО
		if (a.filter((el) => el[0]).length > 0) {
			setACmd('fan', idS, { delay, type: 'off', force: null, max: null })
			return
		}

		// Принудительное включение ВНО: удаление СО2, внутренняя вентиляция - обдув датчиков
		if (resultFan.force.includes(true)) {
			rfs = getRFstg(resultFan.stg)
			// console.log(115, resultFan.stg, rfs, bdata?.s?.[rfs]?.max)
			setACmd('fan', idS, {
				delay,
				type: 'on',
				force: true, // принудительное включение
				max: bdata?.s?.[rfs]?.max, // max кол-во ВНО при принудительном включении
			})
			return
		}

		// Обычная работа вентиляции (температура канала, 
		// постоянная вентиляция-настройка "ХОЛОДИЛЬНИК С")
		setACmd('fan', idS, {
			delay,
			type: start ? 'on' : 'off',
			force: null,
			max: null,
		})
	})
}

/**
 * Прогрев клапанов
 * @param {*} resultFan Задание на включение ВНО
 * @param {*} s Настройки склада
 */
// Задержка включения ВНО при прогреве клапанов
const delay = 3
function fnFanWarm(resultFan, s) {
	const group = Object.values(resultFan.warming)
	for (const o of group) {
		setACmd('fan', o.sectionId, { delay, type: 'on', warming: true })
	}
}

// Получить настройку stg
function getRFstg(stg = []) {
	if (!stg.length) return null
	// все элементы null
	if (stg.every((el) => el === null)) return null
	// Если имеется хотя бы один элемент 'со2'
	if (stg.some((el) => el === 'co2')) return 'co2'
	// если имеется хотя бы один элемент 'coolerCombi'
	if (stg.some((el) => el === 'coolerCombi')) return 'coolerCombi'
	return 'vent'
}

module.exports = { fnACmd, fnFanWarm, getRFstg }
