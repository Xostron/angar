const run = require('@tool/command/tenta')

// Запись данных (воркирование/таскирование): настройки, команды управления
function write() {
	return function (req, res) {
		const code = req.params.code
		const obj = req.body
		// Выполнение команды, ожидание цикла программы и ответ админке { state, retain }
		run(code, obj, { feedback: true })
			.then((r) => {
				res.status(200).json(r)
			})
			.catch((error) => {
				console.error('error', error)
				res.status(400).json({ error: error?.message ?? error })
			})
	}
}

module.exports = write
