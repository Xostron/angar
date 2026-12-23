import Btn from '@cmp/fields/btn'
import { get } from '@tool/api/service'
import { notification } from '@cmp/notification'
import Terminal from './terminal'

export default function Soft() {
	return (
		<>
			<div className='page-service-row'>Первоначальная настройка. Обновить - Пересобрать - Сохранить (! Не забудь настроить сначала ip) </div>
			<div className='page-service-row'>
				<Btn title='Обновить ПО' onClick={() => onUptSoft()} />
				<Btn title='Перезапуск PM2' onClick={() => onPm2('restart')} />
				<Btn title='Очистка логов PM2' onClick={() => onPm2('flush')} />
			</div>
			<Terminal />
		</>
	)
}

function onNpm() {
	get('build')
		.then((result) => {
			notification.success('Сборка проекта запущена подождите 10-20 секунд')
		})
		.catch((e) => {
			notification.error(e.message || 'Ошибка сборки проекта', {
				errorId: e.id,
			})
		})
}

function onPm2(cmd='restart') {
	get('pm2/'+cmd)
		.then((result) => {
			notification.success('Команда pm2 запущена подождите 10-20 секунд')
		})
		.catch((e) => {
			notification.error(e.message || 'Ошибка выполнения команды pm2'+cmd, {
				errorId: e.id,
			})
		})
}

function onUptSoft() {
	get('upt_soft')
		.then((result) => {
			notification.success('Обновление ПО запущено')
		})
		.catch((e) => {
			notification.error(e.message || 'Ошибка обновления ПО', {
				errorId: e.id,
			})
		})
}
