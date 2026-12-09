const { ctrlDO, ctrlAO } = require('@tool/command/module_output')
const { compareTime } = require('@tool/command/time')

/**
 * Комби-холод: Постоянная вентиляция
 * работает совместно с основным алгоритмом управления ВНО.
 * Всегда держит включенными определенное кол-во ВНО, в режиме холода.
 */
function fnCCfanConst(bld, idS, obj, fanFC, fans, on, off, s, isCC, acc) {
	const max = s?.coolerCombi?.maxVnoConst
	const startConst = s?.coolerCombi?.ccVnoConst
	const ff = [fanFC, ...fans].filter(Boolean)
	if (!isCC || !ff.length || !max || !startConst) {
		delete acc?.vnoConst?.[idS]
		return
	}
	const _MAX_SP = s?.fan?.maxsp ?? 100

	fnDelay(acc, max, idS)
	// Постоянная вентиляция включена
	ff.forEach((f, i) => {
		if (i + 1 > max) return
		if (i > acc.vnoConst.order) return
		ctrlDO(f, bld._id, 'on')
		f?.ao?.id ? ctrlAO(f, bld._id, _MAX_SP) : null
		acc.vnoConst.date ??= new Date()
	})
	// console.log(22, max, acc.vnoConst)
}

function fnDelay(acc, max, idS) {
	acc.vnoConst ??= {}
	acc.vnoConst ??= {}
	acc.vnoConst.order ??= 0
	const t = acc.vnoConst.date && compareTime(acc.vnoConst.date, 5000)
	if (t) {
		if (++acc.vnoConst.order > max) acc.vnoConst.order = max
		acc.vnoConst.date = null
	}
}

module.exports = { fnCCfanConst }

// function fnCCfanConstRelay(bld, idS, obj, fanFC, fans, on, off, s, isCC, acc) {

// 	const max = s?.coolerCombi?.maxVnoConst
// 	const startConst = s?.coolerCombi?.ccVnoConst
// 	if (!isCC || !fans.length || !max || !startConst) {
// 		delete acc?.vnoConst
// 		return
// 	}
// 	const _MAX_SP = s?.fan?.maxsp ?? 100

// 	fnDelay(acc, max)
// 	// Постоянная вентиляция включена
// 	fans.forEach((f, i) => {
// 		if (i + 1 > max) return
// 		if (i > acc.vnoConst.order) return
// 		ctrlDO(f, bld._id, 'on')
// 		f?.ao?.id ? ctrlAO(f, bld._id, _MAX_SP) : null
// 		acc.vnoConst.date ??= new Date()
// 	})
// 	console.log(22, acc.vnoConst)
// }
