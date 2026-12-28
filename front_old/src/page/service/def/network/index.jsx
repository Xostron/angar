import Btn from '@cmp/fields/btn'
import useWarn from '@store/warn'
import useServiceStore from '@store/service'
import Accordion from '@cmp/accordion'
import { get, post } from '@tool/api/service'
import { notification } from '@cmp/notification'
import axios from 'axios'

export default function Network() {
	const info = useServiceStore((s) => s.info)
	const ttyS = useServiceStore((s) => s.ttyS)
	const fetchNetInfo = useServiceStore((s) => s.fetchNetInfo)
	const warn = useWarn((s) => s.warn)

	return (
		<>
			
			<span style={{ fontSize: '20px', fontWeight: 'bold' }}>Настройка сети:</span>
			<div className='page-service-row'>
				<div className='page-service-row'>
					<Btn title='Обновить список' onClick={() => fetchNetInfo()} />
						<Btn title='Перезагрузка сети' onClick={() => onReloadNet()} />
				<Btn title='Проверка связи' onClick={()=>checkInternet()} />
				</div>
			</div>
			<Accordion
				title={`Список сетевых интерфейсов (${info?.length || 0})`}
				defaultOpen={true}
			>
				{info && !info.error ? (
					info.map((el, i) => {
						return (
							<div
								key={i}
								style={{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									padding: '5px',
								}}
							>
								<span style={{ width: '100px' }}>{el.interface} [{el.state}]</span>
								<span style={{ width: '160px' }}>mac: {el.mac || '--'}</span>
								<span style={{ width: '160px' }}>ip: {el.ip || '--'}</span>
								{/* {el.ip ? (
									<Btn
										title={'Установить ' + el.ip}
										onClick={() => set_ip(el.ip)}
									/>
								) : (
									<span style={{ width: '310px' }}></span>
								)} */}
								{ el.interface.startsWith('enp') ? (
									<Btn
										title='Настроить'
										onClick={() =>
											warn(
												{
													cls: 'network-modal',
													info,
													resload: () => fetchNetInfo(),
												},
												'ethernet'
											)
										}
									/>
								): el.interface.startsWith('wl') ? (
									<Btn
										title='Настроить'
										onClick={() =>
											warn(
												{
													cls: 'network-modal wifi-modal',
													info,
													resload: () => fetchNetInfo(),
												},
												'wifi'
											)
										}
									/>
								):(<span style={{ width: '310px' }}></span>)}

							</div>
						)
					})
				) : (
					<div className='page-service-row'>
						<span>Нет доступных сетевых интерфейсов</span>
					</div>
				)}
			</Accordion>

			<span style={{ fontSize: '20px', fontWeight: 'bold' }}>COM/USB</span>
			<Accordion
				title={`Устройства последовательных портов (${ttyS?.length || 0})`}
				defaultOpen={true}
			>
				{ttyS && !ttyS.error ? (
					ttyS.map((el, i) => {
						return (
							<div key={i} className='page-service-row'>
								<span>
									[ {i} ]: {el.raw}
								</span>
							</div>
						)
					})
				) : (
					<div className='page-service-row'>
						<span>Нет доступных устройств</span>
					</div>
				)}
			</Accordion>

			

		</>
	)
}

function validateIP(ip) {
	if (!ip) return false
	const ipRegex =
		/^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
	return ipRegex.test(ip) && ip !== '0.0.0.0'
}

function set_ip(ip) {
	if (!validateIP(ip)) {
		notification.warning(
			'Некорректный IP адрес. Укажите валидный IP адрес (например: 192.168.1.100)'
		)
		return
	}
	post('set_ip', { ip })
		.then((r) => {
			if (r.success) {
				notification.success(`IP адрес установлен: ${r.message}`)
			} else {
				notification.error(`Ошибка установки IP: ${r.message}`)
			}
		})
		.catch((e) => {
			notification.error(e.message || 'Ошибка установки IP адреса', {
				errorId: e.id,
			})
		})
}

function onReloadNet() {
	get('reload_net')
		.then(() => {
			notification.success('Перезагрузка сети запущена')
			useServiceStore.getState().fetchNetInfo()
		})
		.catch((e) => {
			notification.error(e.message || 'Ошибка перезагрузки сети', {
				errorId: e.id,
			})
		})
}

function checkInternet() {
	axios.get('https://tenta-api.flet.su/').then((result) => {
		notification.success('Связь с Tenta установлена')
	}).catch((e) => {
		notification.error(e.message || 'Ошибка связи с Tenta', {
			errorId: e.id,
		})
	})
}
