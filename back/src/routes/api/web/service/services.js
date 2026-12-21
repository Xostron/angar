const reboot = require('@tool/scripts/reboot');
const _shutdown = require('@tool/scripts/shutdown');
const update = require('@tool/scripts/update');
const pm2 = require('@tool/scripts/pm2');
const rebuild = require('@tool/scripts/rebuild');
const get_net_info = require('@tool/scripts/get_net_info');
const set_new_ip = require('@tool/scripts/set_new_ip');
const _close_chrom = require('@tool/scripts/close_chrom');
const auto_login = require('@tool/scripts/auto_login');
const reload_net = require('@tool/scripts/reload_net');
const network = require('@tool/scripts/network');
const eth = require('@tool/scripts/eth');
const time = require('@tool/scripts/time');
const statistic = require('@tool/scripts/statistic');
const logs_pm2 = require('@tool/scripts/logs_pm2');
const _ping = require('@tool/scripts/ping');
const fsp = require('fs').promises;
const { writeConfig } = require('@tool/init');
const changeCode = require('@tool/init/set_code');
const { data } = require('@store');
const api = require('@tool/api');

// Допустимые режимы запуска PC (поле mode файла data/config.json)
const MODES = ['PROD', 'DEV', 'READ'];

// Настройки PC (code, mode, socket) из data/config.json
function getConfig() {
	return (req, res) => {
		try {
			res.json({ ...data.config });
		} catch (error) {
			res.status(400).json({ error: error.toString() });
		}
	};
}

// Сохранение настроек PC в data/config.json
// Смена кода PC дополнительно очищает структуру и повторно запрашивает
// конфигурацию у AdminServer (tool/init/set_code), поэтому терминал не
// продолжает работу по конфигурации предыдущего склада.
function setConfig() {
	return async (req, res) => {
		try {
			const { code, mode, socket } = req.body ?? {};
			// Код PC проверяем до применения остальных настроек
			const hasCode = code !== undefined;
			const value = hasCode ? String(code ?? '').trim() : null;
			if (hasCode && !value)
				return res.status(400).json({ error: 'Не передан код' });

			const next = { ...data.config };
			if (mode !== undefined) {
				if (!MODES.includes(mode))
					return res
						.status(400)
						.json({ error: `Некорректный режим запуска: ${mode}` });
				next.mode = mode;
			}
			if (socket !== undefined) next.socket = !!socket;
			data.config = next;

			let changed = false;
			let pcInit = null;
			if (hasCode) {
				changed = String(data.config?.code ?? '') !== value;
				const result = await changeCode(value);
				pcInit = result?.init ?? null;
			} else {
				data.saveConfig();
			}

			res.json({
				result: 'ok',
				config: { ...data.config },
				changed,
				init: pcInit,
			});
		} catch (error) {
			res.status(400).json({ error: error.toString() });
		}
	};
}

// Смена кода PC (POST /api/web/service/code)
function setPcCode() {
	return async (req, res) => {
		const value = String(req.body?.code ?? '').trim();
		if (!value) return res.status(400).json({ error: 'Не передан код' });
		try {
			const result = await changeCode(value);
			res.json({ result: 'ok', ...result, config: { ...data.config } });
		} catch (error) {
			res.status(400).json({ error: error.toString() });
		}
	};
}

// Лог PC: последние строки вывода `pm2 logs` (?lines=300)
function pm2Log() {
	return (req, res) => {
		logs_pm2(req.query?.lines)
			.then((r) => res.json({ ...r, date: new Date() }))
			.catch((err) => {
				console.log('pm2Log', err);
				res.status(400).json({ error: err.message || err.toString() });
			});
	};
}

function statInfo() {
	return (req, res) => {
		statistic
			.info()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ txt: err.toString() }));
	};
}

function statClear() {
	return (req, res) => {
		statistic
			.clear()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ txt: err.toString() }));
	};
}

function net_info() {
	return (req, res) => {
		get_net_info()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ txt: err.toString() }));
	};
}

function reload() {
	return (req, res) => {
		reboot()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function shutdown() {
	return (req, res) => {
		_shutdown()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function upt_soft() {
	return (req, res) => {
		update()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function pm2_cmd() {
	return (req, res) => {
		const { code } = req.params;
		pm2(code)
			.then((r) => res.json(r))
			.catch((err) => {
				console.log('pm2_cmd', err);
				res.status(400).json({ error: err.toString() });
			});
	};
}

function set_ip() {
	return (req, res) => {
		const { ip } = req.body;
		try {
			const r = set_new_ip(ip);
			res.json(r);
		} catch (err) {
			console.log('set_ip', err);
			res.status(400).json({ error: err.toString() });
		}
	};
}

function build() {
	return (req, res) => {
		rebuild()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function autoLogin() {
	return (req, res) => {
		const { flag } = req.params;
		if (!flag) {
			return res.status(400).json({ error: 'Не передан флаг' });
		}
		auto_login(flag === true || flag === 'true')
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function reload_netmanager() {
	return (req, res) => {
		reload_net()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function wifi_list() {
	return (req, res) => {
		network
			.wifi_list()
			.then((result) => {
				console.log('r', result);
				res.json({ result });
			})
			.catch((err) => {
				console.error('wifi_list error:', err);
				res.status(400).json({ error: err.toString() });
			});
	};
}

function wifi_connect() {
	return (req, res) => {
		const { bssid, ssid, password } = req.body;
		console.log('req.body', req.body);
		if ((!bssid || !ssid) && !password) {
			return res
				.status(400)
				.json({ error: 'SSID and password are required' });
		}
		network
			.wifi_connect(bssid, ssid, password)
			.then((r) => {
				console.log('wifi_connect3', r);
				if (r.success) {
					res.json(r);
				} else {
					res.status(400).json({ error: r.message });
				}
			})
			.catch((err) => {
				console.log('wifi_connect error:', err);
				const errorMessage = err.message || err.toString();
				res.status(400).json({ error: errorMessage });
			});
	};
}

function disconnect_wifi() {
	return (req, res) => {
		network
			.disconnect_wifi()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function switching() {
	return (req, res) => {
		const { type = 'wifi', state = 'on' } = req.body || {};
		network
			.switching(type, state)
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function eth_info() {
	return (req, res) => {
		eth.info()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function eth_manager() {
	return (req, res) => {
		eth.manager(req.body)
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function ping() {
	return (req, res) => {
		const hosts = req.body?.hosts ?? req.body?.host;
		const list = Array.isArray(hosts) ? hosts : [hosts];
		if (!hosts || !list.filter(Boolean).length)
			return res.status(400).json({ error: 'Не переданы адреса' });
		_ping
			.ping(list)
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function file() {
	return async (req, res) => {
		// Получение файла
		const f = req?.files?.file;
		if (!f) return res.status(400).json({ error: 'Нет файла' });
		// Прочитали файл
		const ff = await fsp.readFile(f.tempFilePath, { encoding: 'utf8' });
		if (!ff) return res.status(404).json({ error: 'Файл пуст' });
		// Дисериализуем и сохраняем в root/data
		try {
			const result = JSON.parse(ff);
			if (!result.pc) throw Error('Некорректный файл');
			console.log(
				99010,
				'Конфигурация из файла обработана -> Устанавливаем...',
			);
			writeConfig(result);
			console.log(99011, 'Конфигурация из файла успешно установлена!');
			res.status(200).json({ result: 'ok' });
		} catch (error) {
			res.status(409).json({ error: error.toString() });
		}
	};
}

function sync_time() {
	return (req, res) => {
		time.sync()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function set_time() {
	return (req, res) => {
		time.set(req.body.dt)
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

// Список часовых поясов и текущая зона PC
function timezoneInfo() {
	return (req, res) => {
		time
			.zones()
			.then((zones) => {
				const current = time.systemZone();
				res.json({
					current,
					offset: time.zoneOffsetMin(current),
					zones,
				});
			})
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

// Установка часового пояса PC
function timezoneSet() {
	return (req, res) => {
		time
			.setZone(req.body?.zone)
			.then((r) => res.json({ result: 'ok', ...r }))
			.catch((err) =>
				res.status(400).json({ error: err.message || err.toString() }),
			);
	};
}

function close_chrom() {
	return (req, res) => {
		_close_chrom()
			.then((r) => res.json(r))
			.catch((err) => res.status(400).json({ error: err.toString() }));
	};
}

function saveSettings() {
	return (req, res) => {
		const config = {
			method: 'POST',
			url: 'angar/retain',
			data: { retain: JSON.stringify(data.retain) },
		};
		api(config)
			.then((r) => res.status(200).json({ result: 'ok' }))
			.catch((err) => {
				console.error('service/saveSettings error:', err);
				res.status(400).json({ error: err.toString() });
			});
	};
}

function getSettings() {
	return (req, res) => {
		const config = {
			method: 'GET',
			url: 'angar/retain',
		};
		api(config)
			.then((r) => {
				if (!r?.data)
					return res
						.status(400)
						.json({ error: 'Нет сохраненных данных' });
				data.retain = JSON.parse(r.data.retain);
				res.status(200).json({ result: 'ok' });
			})
			.catch((err) => {
				console.error('service/getSettings error:', err);
				res.status(400).json({ error: err.toString() });
			});
	};
}

module.exports = {
	reload,
	shutdown,
	upt_soft,
	pm2_cmd,
	pm2Log,
	build,
	net_info,
	set_ip,
	autoLogin,
	reload_netmanager,
	eth_info,
	eth_manager,
	ping,
	file,
	wifi_list,
	wifi_connect,
	sync_time,
	set_time,
	timezoneInfo,
	timezoneSet,
	disconnect_wifi,
	switching,
	getConfig,
	setConfig,
	setPcCode,
	statInfo,
	statClear,
	getSettings,
	saveSettings,
	close_chrom,
};
