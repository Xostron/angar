const { readAcc } = require('@store/index')
const { data: store } = require('@store')

function sp(bldId, type, automode) {
	const t = type === 'normal' ? (automode ?? type) : type
	const acc = readAcc(bldId, t)
	// Холодильник
	if (type === 'cold') {
		const r = { tprd: acc.target }
		// console.log(9999, r)
		return r
	}
	// Комбинированный
	if (type === 'combi') {
		let tcnl, tprd
		if (!isNaN(acc?.cold?.tgtTcnl) && acc?.cold?.tgtTcnl !== null)
			tcnl = +acc?.cold?.tgtTcnl?.toFixed(1)
		else if (!isNaN(acc?.tcnl) && acc?.tcnl !== null) tcnl = +acc?.tcnl?.toFixed(1)

		if (!isNaN(acc?.cold?.tgtTprd) && acc?.cold?.tgtTprd !== null)
			tprd = +acc?.cold?.tgtTprd?.toFixed(1)
		else if (!isNaN(acc?.tgt) && acc?.tgt !== null) tprd = +acc?.tgt?.toFixed(1)

		const r = {
			tprd,
			tcnl,
			p: store.calcSetting?.[bldId]?.fan?.pressure?.p,
			hin: acc.setting?.mois?.humidity,
		}
		// console.log(999, r, acc?.cold?.tgtTcnl, acc?.tprd, acc)
		return r
	}
	// Обычный
	const r = {
		tprd: isNaN(acc.tgt) ? acc.tgt : +acc.tgt.toFixed(1),
		tcnl: isNaN(acc.tcnl) ? acc.tcnl : +acc.tcnl.toFixed(1),
		p: store.calcSetting?.[bldId]?.fan?.pressure?.p,
		hin: acc.setting?.mois?.humidity,
	}
	// console.log(99, r)
	return r
}

module.exports = sp
