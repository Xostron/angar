import { useCallback, useEffect, useRef, useState } from 'react'
import Btn from '@cmp/fields/btn'
import Switch from '@cmp/fields/switch'
import { get } from '@tool/api/service'
import { notification } from '@cmp/notification'
import { pcDateTime } from '@tool/datetime'

// Строк лога в одном запросе
const LINES = 300
// Период автообновления, мс
const PERIOD = 1000

// Лог PC: терминальный вывод `pm2 logs`
export default function Terminal() {
	const [text, setText] = useState('')
	const [date, setDate] = useState()
	const [source, setSource] = useState('')
	const [auto, setAuto] = useState(false)
	const [loading, setLoading] = useState(false)
	const box = useRef(null)
	// Запрос уже выполняется (защита от наслоения при автообновлении)
	const busy = useRef(false)
	// Актуальный режим автообновления для обработчика ошибки
	const autoRef = useRef(false)

	useEffect(() => {
		autoRef.current = auto
	}, [auto])

	// Прокрутка к последней строке (как в терминале)
	const toBottom = () => {
		const el = box.current
		if (el) el.scrollTop = el.scrollHeight
	}

	// Загрузка снимка лога
	const fetchLog = useCallback((scroll) => {
		if (busy.current) return
		busy.current = true
		setLoading(true)
		get(`log?lines=${LINES}`)
			.then((o) => {
				setText(o?.log ?? '')
				setSource(o?.source === 'file' ? 'файлы pm2' : 'pm2 logs')
				setDate(o?.date ? pcDateTime(o.date) : undefined)
				if (scroll) setTimeout(toBottom, 0)
			})
			.catch((e) => {
				const message = e?.message || 'Ошибка получения лога PC'
				// Текст ошибки виден в терминале, уведомление - только при ручном запросе
				setText(`[ошибка] ${message}`)
				if (!autoRef.current) notification.error(message, { errorId: e?.id })
			})
			.finally(() => {
				busy.current = false
				setLoading(false)
			})
	}, [])

	// Первая загрузка при открытии страницы
	useEffect(() => {
		fetchLog(true)
	}, [fetchLog])

	// Автообновление лога
	useEffect(() => {
		if (!auto) return
		const timer = setInterval(() => fetchLog(true), PERIOD)
		return () => clearInterval(timer)
	}, [auto, fetchLog])

	return (
		<>
			<span className='page-service-title'>Лог PC (pm2 logs):</span>
			<div className='page-service-row'>
				<Btn title={loading ? 'Загрузка...' : 'Обновить'} onClick={() => fetchLog(true)} />
				<Btn title='Вниз' onClick={toBottom} />
				<Btn title='Очистить' onClick={() => setText('')} />
				{/* <Switch value={auto} setValue={setAuto} title='Автообновление лога' /> */}
				<label className='switch' style={{minWidth: '90px'}}>
					<input
						type='checkbox'
						checked={auto}
						onChange={() => setAuto(!auto)}
					/>
					<span className='slider'>
						<p>{auto ? 'Вкл' : 'Выкл'}</p>
					</span>
				</label>

				<span className='page-service-term-info' style={{ minWidth: '250px' }}>
					{auto ? 'Авто ' : ''}
					{date ? `Обновлено: ${date.toLocaleString()}` : 'Лог не загружен'}
				</span>
			</div>
			<pre className='page-service-terminal' ref={box}>
				{text || 'Логи не получены'}
			</pre>
		</>
	)
}
