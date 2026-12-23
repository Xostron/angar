import { useState, useEffect } from 'react'
import Btn from '@cmp/fields/btn'
import Input from '@cmp/fields/input'
import Switch from '@cmp/fields/switch'
import { get, post, del } from '@tool/api/service'
import { notification } from '@cmp/notification'
import { pcDateTime, pcZoneLabel } from '@tool/datetime'
import useEquipStore from '@store/equipment'
import { useTimeStore } from '@store/time'
import useSocketStore from '@store/socket'

// Режимы запуска PC (поле mode файла data/config.json)
const MODES = [
	{ code: 'PROD', name: 'PROD - продакшн' },
	{ code: 'DEV', name: 'DEV - разработка' },
	{ code: 'READ', name: 'READ - только чтение' },
]

export default function Config() {
	const [file, setFile] = useState()
	const apiInfo = useEquipStore((s) => s.apiInfo)
	const timezone = useTimeStore((s) => s.timezone)
	// Соединение с сервером по socket.io: null - событий ещё не было,
	// true - подключено, false - связь потеряна (хранится в @socket/useSocket)
	const socketOn = useSocketStore((s) => s.on)
	// Зона PC: имя зоны и смещение от UTC (приходит в раме c_equip)
	const zone = pcZoneLabel(apiInfo?.timezone ?? timezone, apiInfo?.offset)
	const [statInfo, setStatInfo] = useState()
	// Настройки PC (data/config.json)
	const [code, setCode] = useState('')
	const [mode, setMode] = useState(MODES[0].code)
	const [socket, setSocket] = useState(true)
	const [configLoading, setConfigLoading] = useState(false)
	useEffect(() => {
		get('stat')
			.then((o) => {
				console.log('stat',o)
				setStatInfo(o)
			})
			.catch((e) => {
				notification.error(e.message)
			})
	}, [])
	// Загрузка настроек PC
	useEffect(() => {
		fetchConfig()
	}, [])

	function fetchConfig() {
		setConfigLoading(true)
		get('config')
			.then((o) => {
				setCode(o?.code ?? '')
				setMode(MODES.some((el) => el.code === o?.mode) ? o.mode : MODES[0].code)
				setSocket(o?.socket ?? true)
			})
			.catch((e) => {
				notification.error(e.message || 'Ошибка получения настроек PC', {
					errorId: e.id,
				})
			})
			.finally(() => setConfigLoading(false))
	}

	function onSaveConfig() {
		if (!code) {
			notification.warning('Укажите код склада')
			return
		}
		setConfigLoading(true)
		post('config', { code, mode, socket })
			.then((o) => {
				setCode(o?.config?.code ?? code)
				setMode(o?.config?.mode ?? mode)
				setSocket(o?.config?.socket ?? socket)
				notification.success('Настройки PC сохранены')
			})
			.catch((e) => {
				notification.error(e.message || 'Ошибка сохранения настроек PC', {
					errorId: e.id,
				})
			})
			.finally(() => setConfigLoading(false))
	}
	

	// Стили для таблицы
	const tableStyles = {
		borderCollapse: 'collapse',
		minWidth: '350px'
	}

	const cellStyles = {
		padding: '4px 8px',
		border: '1px solid #ccc'
	}
	
	const cellStyles2 = {
		padding: '4px 8px',
		border: '1px solid #ccc',
		display: 'flex',
		justifyContent: 'space-between',
	}

	const headerCellStyles = {
		...cellStyles,
		fontWeight: 'bold'
	}

	const titleStyles = {
		fontSize: '20px',
		fontWeight: 'bold'
	}

	// Статус сокет-подключения в «Информации о сервере»
	const socketOkStyle = { color: '#1a7f37', fontWeight: 'bold' }
	const socketErrStyle = { color: '#c00', fontWeight: 'bold' }

	return (
		<>
			<span style={titleStyles}>Настройка PC:</span>
			<div className='page-service-row'>
				<Input
					value={code}
					setValue={setCode}
					auth={false}
					keyboard='numeric'
					placeholder='Код PC (например 2022-1)'
				/>
				<select
					className='page-service-select'
					value={mode}
					onChange={(e) => setMode(e.target.value)}
					disabled={configLoading}
					title='Режим запуска PC'
				>
					{MODES.map((el) => (
						<option key={el.code} value={el.code}>
							{el.name}
						</option>
					))}
				</select>
				<span style={{ minWidth: '126px' }}>Сокет (socket.io):</span>
				{/* <Switch value={socket} setValue={setSocket} title='Соединение по socket.io' /> */}

				<label className='switch' style={{ minWidth: '90px' }}>
					<input
						type='checkbox'
						checked={socket}
						onChange={() => setSocket(!socket)}
					/>
					<span className='slider'>
						<p>{socket ? 'Вкл' : 'Выкл'}</p>
					</span>
				</label>
			</div>
			<div className='page-service-row'>
				<Btn
					title={configLoading ? 'Загрузка...' : 'Сохранить'}
					onClick={onSaveConfig}
				/>
				//<Btn title='Обновить настройки' onClick={fetchConfig} />
			</div>
			<hr />
			<span style={titleStyles}>
				Конфигурация оборудования:
			</span>
			<div className='page-service-row'>
				<input
					className='cell input auth-input'
					type='file'
					onChange={(e) => setFile(e.target.files[0])}
				/>
				<Btn title='Из файла' onClick={() => onEquipFile(file)} />
				<Btn title='По сети' onClick={() => onEquip()} />
			</div>
			<hr/>
			<span style={titleStyles}>
				Управление настройками (Интернет-соединение):
			</span>
			<div className='page-service-row'>
				<Btn title='Сохранить на сервере' onClick={() => onSaveSettings()} />
				<Btn title='Получить с сервера' onClick={() => onGetSettings()} />
			</div>
			<hr />
			<span style={titleStyles}>
				Информация о сервере:
			</span>
			<table className='page-service-info' style={tableStyles}>
				<tbody>
					<tr>
						<td style={headerCellStyles}>Версия API</td>
						<td style={cellStyles}>{apiInfo?.back || '--'}</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>Версия WEB</td>
						<td style={cellStyles}>{apiInfo?.front || '--'}</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>IP</td>
						<td style={cellStyles}>{apiInfo?.ip || '--'}</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>ЦП</td>
						<td style={cellStyles}>{apiInfo?.cpu || '--'}</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>API URI</td>
						<td style={cellStyles}>{apiInfo?.apiUri || '--'}</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>Сокет</td>
						<td style={cellStyles} title='Соединение front и сервера Angar по socket.io'>
							<span
								style={
									socketOn === null
										? undefined
										: socketOn
											? socketOkStyle
											: socketErrStyle
								}
							>
								{socketOn === null ? '--' : socketOn ? 'Успешно' : 'Не успешно'}
							</span>
						</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>Батарея</td>
						<td style={cellStyles}>
							{apiInfo?.battery?.status ? "От батареи ": "От сети "}
							{apiInfo?.battery?.level ?( apiInfo?.battery?.level + ' %') : "--"}
						</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>Статистика</td>
						<td style={cellStyles2}>
							<span>Стаутус: ВКЛ</span>
							{/* <span>Стаутус: {statInfo?.status ? "ВКЛ" : 'ВЫКЛ'}</span> */}
							<span>Документов: {statInfo?.count ? statInfo?.count : '-- '}</span>
							<span>Размер:{statInfo?.formatted ? statInfo?.formatted : '-- '}</span>
							<button title='Очистить' onClick={() => onClearStatistic()} >Очистить статистику</button>
						</td>
					</tr>
					<tr>
						<td style={headerCellStyles}>Дата</td>
						<td style={cellStyles}>
							{apiInfo?.date ? pcDateTime(apiInfo?.date) : '--'}
							{zone ? ` (${zone})` : ''}
						</td>
					</tr>
				</tbody>
			</table>
		</>
	)
}


function onEquipFile(file) {
	if(!file) {
		notification.error('Файл не выбран')
		return
	}
	const formData = new FormData()
	formData.append('file', file)
	post('file', formData)
		.then((o) => {
			notification.success('Конфигурация оборудования установлена: ' + o.message)
		})
		.catch((e) => {
			notification.error(
				e.message || 'Ошибка установки конфигурации оборудования: ' + e.error || e.message,
				{
					errorId: e.id,
				}
			)
		})
}

function onEquip() {
	get('equipment')
		.then((o) => {
			if(o.result) {
				notification.success('Конфигурация оборудования обновлена: ' + pcDateTime(o.result))
			} else {
				notification.success('Конфигурация оборудования обновлена: ' + JSON.stringify(o))
			}
		})
		.catch((e) => {
			notification.error(
				e.message || 'Ошибка обновления конфигурации оборудования: ' + e.error || e.message,
				{
					errorId: e.id,
				}
			)
		})
}

function onSaveSettings() {
	post('settings')
		.then((o) => {
			notification.success('Настройки сохранены')
		})
		.catch((e) => {
			notification.error(e.message || 'Ошибка сохранения настроек: ' + e.error || e.message)
		})
}

function onGetSettings() {
	get('settings')
		.then((o) => {
			notification.success('Настройки получены')
		})
		.catch((e) => {
			notification.error(e.message || 'Ошибка получения настроек: ' + e.error || e.message)
		})
}

function onClearStatistic() {
	del('stat').then((o) => {
		notification.success('Документы Статистики удалены', JSON.stringify(o))
		setTimeout(() => {
			window.location.reload();
		}, 3000);
	})
	.catch((e) => {
		notification.error(
			e.message || 'Ошибка очистки статистики: ' + e.error || e.message,
			{
				errorId: e.id,
			}
		)
	})
	
}
