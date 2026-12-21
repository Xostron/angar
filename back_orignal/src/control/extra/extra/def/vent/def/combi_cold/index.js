const { msgB } = require('@tool/message')
const { delExtra, wrExtra } = require('@tool/message/extra')
const { compareTime, remTime } = require('@tool/command/time')
const { readAcc } = require('@store/index')

// Комби-холод. Тпродукта достигла задания.
// Периодическое включение ВНО с проверкой темп
// задания в конце обудва.
function fnCC(obj, s, m, bld, alarm, prepare, acc, resultFan) {
	delExtra(bld._id, null, 'vent', 'on')
	acc.CC ??= {}
	// Аккумулятор склада комби-холодильника
	const accCold = readAcc(bld._id, 'combi')?.cold
	// Если время ожидания = 0 , то ВНО выключаем
	if (s.coolerCombi.stop === 0) {
		resultFan.force.push(false)
		resultFan.stg.push(null)
		delExtra(bld._id, null, 'vent', 'work')
		delExtra(bld._id, null, 'vent', 'wait')
		return
	}
	// Ожидание обдува начинается после достижения задания
	acc.CC.wait = accCold?.finishTarget
	let time = compareTime(acc.CC.wait, s.coolerCombi.stop)

	if (!time) {
		// Время ожидание достижения задания не прошло
		wrExtra(
			bld._id,
			null,
			'vent',
			msgB(bld, 87, `${remTime(acc.CC.wait, s.coolerCombi.stop)}`),
			'wait',
		)
		delExtra(bld._id, null, 'vent', 'work')
		return
	}
	// Время ожидания достижения задания прошло. Работа ВВ
	acc.CC.work ??= new Date()
	delExtra(bld._id, null, 'vent', 'wait')
	wrExtra(
		bld._id,
		null,
		'vent',
		msgB(bld, 88, `${remTime(acc.CC.work, s.coolerCombi.work)}`),
		'work',
	)
	resultFan.force.push(true)
	resultFan.stg.push('coolerCombi')
	time = compareTime(acc.CC.work, s.coolerCombi.work)

	if (time) {
		// Время работы прошло
		delete acc.CC?.wait
		delete acc.CC?.work
		accCold.finishTarget = null
		// accCold.blow = null
		delExtra(bld._id, null, 'vent', 'work')
		resultFan.force.push(false)
		resultFan.stg.push(null)
	}
}

module.exports = fnCC
