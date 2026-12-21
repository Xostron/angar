import { useEffect } from 'react'
import { socket } from '@socket/index'
import useSocketStore from '@store/socket'

// Журнал событий подключения (для отладки)
function defEvent(name, doc) {
	console.log(new Date().toLocaleString(), 'Event:', name, doc)
}

/**
 * Хук: Запуск сокета и событий
 *
 * Все обработчики объявлены именованными функциями и снимаются точечно
 * в cleanup. removeAllListeners()/offAny() здесь недопустимы: на том же
 * экземпляре сокета подписаны обработчики данных (c_input, c_equip,
 * c_alarm, c_warm в @socket/on/*), и очистка «всего» могла бы снести
 * живые подписки при размонтировании/переподключении хука.
 * @returns
 */
export default function useSocket() {
	const updateOn = useSocketStore((s) => s.updateOn)

	useEffect(() => {
		// происходит при подключении / повторном подключении
		function connect() {
			// По умолчанию при отсутствии подключения происходит буферизация данных.
			// В некоторых случаях может потребоваться другое поведение:
			// очистка буфера перед повторным подключением
			socket.sendBuffer = []
			console.log('Соединение установлено', socket.id)
			updateOn(true)
		}
		// происходит при отключении
		function disconnect() {
			console.log('Соединение разорвано')
			updateOn(false)
		}
		// происходит при отказе в подключении, требуется ручное переподключение
		function connectError(error) {
			defEvent('connect_error', error)
		}
		function ping() {
			updateOn(true)
		}
		function reconnectFailed() {
			defEvent('reconnect_failed')
		}
		function reconnectAttempt(attempt) {
			defEvent('reconnect_attempt', attempt)
		}
		function reconnectError(error) {
			defEvent('reconnect_error', error)
		}

		socket.on('connect', connect)
		socket.on('disconnect', disconnect)
		socket.on('connect_error', connectError)
		socket.io.on('ping', ping)
		socket.io.on('reconnect_failed', reconnectFailed)
		socket.io.on('reconnect_attempt', reconnectAttempt)
		socket.io.on('reconnect_error', reconnectError)

		return () => {
			socket.off('connect', connect)
			socket.off('disconnect', disconnect)
			socket.off('connect_error', connectError)
			socket.io.off('ping', ping)
			socket.io.off('reconnect_failed', reconnectFailed)
			socket.io.off('reconnect_attempt', reconnectAttempt)
			socket.io.off('reconnect_error', reconnectError)
		}
	}, [updateOn])
}
