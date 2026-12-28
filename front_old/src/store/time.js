import { create } from 'zustand'

/**
 * Время PC-сервера.
 *
 * Интерфейс может быть открыт не на PC (ноутбук, удалённый доступ),
 * поэтому все отметки времени в интерфейсе показываем в зоне PC,
 * а часы тикают по времени PC, а не клиента.
 *
 * Время и зона PC приходят в раме оборудования (c_equip.apiInfo) по сокету —
 * отдельный запрос за временем не нужен.
 *
 * offset   — смещение зоны PC относительно UTC в минутах
 *            (как Date#getTimezoneOffset: UTC+4 -> -240)
 * timezone — имя зоны PC (например, Europe/Astrakhan)
 * delta    — разница «время PC − время клиента» в мс
 */
const useTimeStore = create((set, getState) => ({
	offset: null,
	timezone: null,
	delta: 0,
	synced: false,
	lastSync: 0,

	/**
	 * Обновление времени PC из рамы c_equip (поле apiInfo)
	 * @param {Object} apiInfo Информация о сервере PC
	 * @param {Date|number|string} [apiInfo.date] Дата формирования рамы на PC
	 * @param {number} [apiInfo.offset] Смещение зоны PC в минутах
	 * @param {string} [apiInfo.timezone] Имя зоны PC
	 * @returns {void}
	 */
	init: (apiInfo) => {
		if (!apiInfo) return
		const prev = getState()
		const offset =
			apiInfo.offset === null || apiInfo.offset === undefined
				? NaN
				: Number(apiInfo.offset)
		const ts = apiInfo.date ? new Date(apiInfo.date).getTime() : NaN
		set({
			offset: Number.isFinite(offset) ? offset : prev.offset,
			timezone: apiInfo.timezone ?? prev.timezone,
			// Время PC соответствует моменту формирования рамы на сервере
			delta: Number.isFinite(ts) ? ts - Date.now() : prev.delta,
			synced: true,
			lastSync: Date.now(),
		})
	},
}))

/**
 * Смещение зоны PC относительно UTC в минутах (как Date#getTimezoneOffset)
 * @returns {number|null} null — зона PC ещё не известна
 */
const pcOffsetMin = () => useTimeStore.getState().offset

/**
 * Текущее время PC в мс
 * @returns {number}
 */
const pcNow = () => Date.now() + useTimeStore.getState().delta

// export default useTimeStore
export { pcOffsetMin, pcNow, useTimeStore }
