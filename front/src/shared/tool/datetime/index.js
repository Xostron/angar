import useEquipStore from '@src/entities/store/equipment';

// Смещение зоны PC (минут, как Date#getTimezoneOffset). null — неизвестно
function pcOffsetMin() {
	const off = useEquipStore.getState()?.apiInfo?.offset;
	return off === null || off === undefined || off === '' ? null : Number(off);
}

const MIN_MS = 60 * 1000;
const pad2 = (n) => String(n).padStart(2, '0');

// Сдвиг «UTC -> зона PC» в мс (null — зона неизвестна)
function pcShiftMs() {
	const off = pcOffsetMin();
	return off === null ? null : -off * MIN_MS;
}

/**
 * Текущее время (мс). Зону PC не учитывает — это метка «сейчас».
 * @returns {number}
 */
function pcNow() {
	return Date.now();
}

/**
 * Компоненты даты/времени в зоне PC (или клиента, если зона неизвестна).
 * @param {Date|number|string} ts
 * @returns {{y:number,mo:number,d:number,h:number,mi:number,s:number}|null}
 */
function pcParts(ts) {
	const d = ts instanceof Date ? ts : new Date(ts);
	if (!d || isNaN(d.getTime())) return null;
	const shift = pcShiftMs();
	if (shift === null)
		return {
			y: d.getFullYear(),
			mo: d.getMonth() + 1,
			d: d.getDate(),
			h: d.getHours(),
			mi: d.getMinutes(),
			s: d.getSeconds(),
		};
	const w = new Date(d.getTime() + shift);
	return {
		y: w.getUTCFullYear(),
		mo: w.getUTCMonth() + 1,
		d: w.getUTCDate(),
		h: w.getUTCHours(),
		mi: w.getUTCMinutes(),
		s: w.getUTCSeconds(),
	};
}

/**
 * Дата и время PC: ДД.ММ.ГГГГ ЧЧ:ММ:СС
 * @param {Date|number|string} ts
 * @returns {string}
 */
function pcDateTime(ts) {
	const p = pcParts(ts);
	return p
		? `${pad2(p.d)}.${pad2(p.mo)}.${p.y} ${pad2(p.h)}:${pad2(p.mi)}:${pad2(p.s)}`
		: '—';
}

/**
 * Дата PC для input[type=date]: ГГГГ-ММ-ДД
 * @param {Date|number|string} ts
 * @returns {string}
 */
function pcDayStr(ts) {
	const p = pcParts(ts);
	return p ? `${p.y}-${pad2(p.mo)}-${pad2(p.d)}` : '';
}

/**
 * Миллисекунды из значения input (трактуется как время PC).
 * @param {string} value
 * @returns {number|null}
 */
function pcFromInput(value) {
	if (!value) return null;
	const m = String(value).match(
		/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d{1,3}))?)?$/,
	);
	if (!m) return null;
	const y = +m[1];
	const mo = +m[2];
	const d = +m[3];
	const h = +(m[4] || 0);
	const mi = +(m[5] || 0);
	const s = +(m[6] || 0);
	const msec = +(m[7] || '0').padEnd(3, '0');
	const shift = pcShiftMs();
	if (shift === null) return new Date(y, mo - 1, d, h, mi, s, msec).getTime();
	return Date.UTC(y, mo - 1, d, h, mi, s, msec) - shift;
}

/**
 * Дата PC: ДД.ММ.ГГГГ
 * @param {Date|number|string} ts
 * @returns {string}
 */
function pcDate(ts) {
	const p = pcParts(ts);
	return p ? `${pad2(p.d)}.${pad2(p.mo)}.${p.y}` : '—';
}

/**
 * Время PC: ЧЧ:ММ
 * @param {Date|number|string} ts
 * @returns {string}
 */
function pcTime(ts) {
	const p = pcParts(ts);
	return p ? `${pad2(p.h)}:${pad2(p.mi)}` : '—';
}

/**
 * Начало часа (мс) в зоне PC для указанного момента.
 * @param {Date|number|string} ts
 * @returns {number|null}
 */
function pcHourStart(ts) {
	const p = pcParts(ts);
	if (!p) return null;
	const shift = pcShiftMs();
	if (shift === null)
		return new Date(p.y, p.mo - 1, p.d, p.h, 0, 0, 0).getTime();
	return Date.UTC(p.y, p.mo - 1, p.d, p.h, 0, 0, 0) - shift;
}

/**
 * Значение для input[type=datetime-local] по времени PC: ГГГГ-ММ-ДДТЧЧ:ММ
 * @param {Date|number|string} ts
 * @returns {string}
 */
function pcInput(ts) {
	const p = pcParts(ts);
	return p ? `${p.y}-${pad2(p.mo)}-${pad2(p.d)}T${pad2(p.h)}:${pad2(p.mi)}` : '';
}

export {
	pcNow,
	pcOffsetMin,
	pcParts,
	pcDateTime,
	pcDayStr,
	pcFromInput,
	pcDate,
	pcTime,
	pcHourStart,
	pcInput,
	pad2,
};
