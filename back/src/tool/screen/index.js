const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const { dataDir } = require('@store');

// Папка с кадрами рабочего стола
const dir = path.join(dataDir, 'screen');
// Сколько последних кадров хранить на диске
const LIMIT = 5;
// Ожидание утилиты захвата, мс
const TIMEOUT = 20000;
// Ширина кадра, px (0 - без масштабирования)
const WIDTH = 1280;
// Качество JPEG кадра, %
const QUALITY = 70;
/**
 * Утилиты захвата экрана (Linux), проверяются по порядку: сначала простые
 * скриншот-утилиты, затем ffmpeg (x11grab) и xwd из x11-apps.
 * ext - формат, в котором утилита пишет кадр (по нему выбирается расширение),
 * args(base) - аргументы командной строки, путь собирается из base + ext.
 */
const X11 = [
	// Простые утилиты без GTK/DBus - пробуем первыми
	{ bin: 'scrot', ext: 'jpg', args: (base) => ['-o', `${base}.jpg`] },
	{ bin: 'maim', ext: 'jpg', args: (base) => [`${base}.jpg`] },
	{ bin: 'import', ext: 'jpg', args: (base) => ['-window', 'root', `${base}.jpg`] },
	{ bin: 'gnome-screenshot', ext: 'jpg', args: (base) => ['-f', `${base}.jpg`] },
	{
		bin: 'xfce4-screenshooter',
		ext: 'png',
		args: (base) => ['-f', '-s', `${base}.png`],
	},
	{
		bin: 'spectacle',
		ext: 'png',
		args: (base) => ['--fullscreen', '--background', '--output', `${base}.png`],
	},
	{ bin: 'grim', ext: 'png', args: (base) => [`${base}.png`] },
	{
		bin: 'ffmpeg',
		ext: 'jpg',
		args: (base) => [
			'-loglevel',
			'error',
			'-y',
			'-f',
			'x11grab',
			'-frames:v',
			'1',
			'-i',
			display(),
			`${base}.jpg`,
		],
	},
	{ bin: 'xwd', ext: 'xwd', args: (base) => ['-root', '-silent', '-out', `${base}.xwd`] },
];

// Каталог сокетов X-сервера (X0, X1, ...)
const XSOCK = '/tmp/.X11-unix';

// Дисплей X11 для утилит захвата: агент обычно работает вне графической
// сессии (pm2 от root, systemd), поэтому дисплей определяется по сокету
function display() {
	try {
		const list = fs
			.readdirSync(XSOCK)
			.filter((name) => /^X\d+$/.test(name))
			.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
		if (list.length) return `:${list[0].slice(1)}`;
	} catch (error) {
		// Каталога нет: X-сервер не запущен
	}
	return ':0';
}

/**
 * Кандидаты cookie X11 в порядке вероятности: свои, затем сессии пользователей
 * и LightDM/GDM. Пустые файлы (создаются при ssh) не берём.
 *
 * @returns {String[]} Существующие непустые файлы cookie
 */
function xauthFiles() {
	const list = [];
	const uid = typeof process.getuid === 'function' ? process.getuid() : null;
	if (uid !== null) list.push(`/run/user/${uid}/Xauthority`);
	try {
		// Сначала свой uid, затем остальные сессии
		const own = uid === null ? null : String(uid);
		const users = fs
			.readdirSync('/run/user')
			.filter((name) => /^\d+$/.test(name))
			.sort((a, b) => {
				if (a === own) return -1;
				if (b === own) return 1;
				return Number(a) - Number(b);
			});
		users.forEach((name) =>
			list.push(
				`/run/user/${name}/gdm/Xauthority`,
				`/run/user/${name}/xauth/Xauthority`,
				`/run/user/${name}/Xauthority`,
			),
		);
	} catch (error) {
		// /run/user может отсутствовать (контейнер)
	}
	// LightDM: cookie текущей сессии лежит рядом с дисплеем
	list.push('/var/run/lightdm/root/:0', '/var/lib/lightdm/.Xauthority');
	// Домашние папки: root и пользователей сессии
	list.push(path.join(process.env.HOME || '/root', '.Xauthority'));
	try {
		fs.readdirSync('/home')
			.sort()
			.forEach((name) => list.push(path.join('/home', name, '.Xauthority')));
	} catch (error) {
		// /home может отсутствовать
	}

	// Только непустые: пустой ~/.Xauthority создаётся при ssh и не подойдёт
	return list.filter((file) => {
		try {
			return fs.statSync(file).size > 0;
		} catch (error) {
			return false;
		}
	});
}

// Первый найденный cookie (для сообщений об ошибке)
function xauth() {
	return xauthFiles()[0] || '';
}

/**
 * Cookie для перебора при захвате: все найденные файлы и попытка без cookie
 * (когда экран открыт через `xhost +SI:localuser:root`).
 *
 * @returns {String[]} Значения XAUTHORITY ('' - не задавать)
 */
function xauthList() {
	return [...xauthFiles(), ''];
}

/**
 * Окружение для утилит X11: DISPLAY и XAUTHORITY. Нужно, когда PC-агент
 * запущен не из графической сессии (pm2/systemd/ssh) и не видит экран.
 *
 * @param {String} [auth] Cookie; без аргумента берётся первый найденный
 */
function xEnv(auth) {
	const env = { DISPLAY: display() };
	const cookie = auth === undefined ? xauth() : auth;
	if (cookie) env.XAUTHORITY = cookie;
	return env;
}

// Ошибка доступа к X11: неверный cookie, нет авторизации, нет дисплея
function isAccess(message) {
	return /display|x server|protocol|authoriz|xauth|cookie|magic|permission/i.test(
		String(message ?? ''),
	);
}

// Размер кадра из строки "1280x720"
function parseSize(str) {
	const m = /(\d+)\s*x\s*(\d+)/.exec(String(str ?? ''));
	if (!m) return { width: null, height: null };
	return { width: Number(m[1]), height: Number(m[2]) };
}

// Создание папки кадров
function ensureDir() {
	if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// Удаление старых кадров (оставляем LIMIT последних)
function prune() {
	try {
		const files = fs
			.readdirSync(dir)
			.filter((name) => /^screen-\d+.*\.(png|jpg|xwd)$/.test(name))
			.map((name) => path.join(dir, name))
			.map((file) => ({ file, time: fs.statSync(file).mtimeMs }))
			.sort((a, b) => b.time - a.time);
		files.slice(LIMIT).forEach((el) => fs.unlinkSync(el.file));
	} catch (error) {
		// Чистка не критична для захвата
	}
}

// Запуск внешней программы
function run(bin, args, opts = {}) {
	// Утилиты X11 должны видеть DISPLAY/XAUTHORITY, даже если агент запущен
	// вне графической сессии (pm2 от root, systemd, ssh)
	const env = process.platform === 'win32' ? process.env : { ...process.env, ...xEnv() };
	return new Promise((resolve, reject) => {
		execFile(
			bin,
			args,
			{ timeout: TIMEOUT, encoding: 'utf8', env, ...opts },
			(error, stdout, stderr) => {
				if (error) {
					const err = new Error(`${bin}: ${String(stderr || error.message).trim()}`);
					// Программы нет в системе (ENOENT) - отличаем от ошибки запуска
					err.missing = error.code === 'ENOENT';
					return reject(err);
				}
				resolve(String(stdout ?? '').trim());
			},
		);
	});
}

/**
 * Захват рабочего стола на Windows (PowerShell + System.Drawing):
 * все мониторы, масштабирование по ширине, сжатие в JPEG.
 *
 * @param {String} base Путь к кадру без расширения
 * @param {Number} width Ширина кадра, px (0 - без масштабирования)
 * @param {Number} quality Качество JPEG, %
 * @returns {Promise<Object>} { file, mime, width, height }
 */
async function captureWin(base, width, quality) {
	const file = base + '.jpg';
	const script = path.join(__dirname, 'capture.ps1');
	const out = await run('powershell', [
		'-NoProfile',
		'-NonInteractive',
		'-ExecutionPolicy',
		'Bypass',
		'-File',
		script,
		'-file',
		file,
		'-width',
		String(width),
		'-quality',
		String(quality),
	]);
	const { width: w, height: h } = parseSize(out);
	return { file, mime: 'image/jpeg', width: w, height: h };
}

/**
 * Захват рабочего стола на Linux (X11): первый сработавший кандидат из X11,
 * затем сжатие/масштабирование в JPEG (ImageMagick convert, при отсутствии -
 * ffmpeg). Если ни convert, ни ffmpeg нет - отдаём кадр как есть.
 *
 * @param {String} base Путь к кадру без расширения
 * @param {Number} width Ширина кадра, px (0 - без масштабирования)
 * @param {Number} quality Качество JPEG, %
 * @returns {Promise<Object>} { file, mime, width, height }
 */
async function captureLinux(base, width, quality) {
	const list = X11;
	const auths = xauthList();
	// Утилиты, которых нет в системе, повторно не запускаем
	const skip = new Set();
	const errs = [];
	let shot = null;

	// Перебор cookie: первый рабочий даёт кадр (root на чужой сессии)
	for (const auth of auths) {
		for (const tool of list) {
			if (skip.has(tool.bin)) continue;
			const file = `${base}.${tool.ext}`;
			try {
				// env передаётся явно: XAUTHORITY меняется от попытки к попытке
				await run(tool.bin, tool.args(base), {
					env: { ...process.env, ...xEnv(auth) },
				});
				if (!ready(file)) throw new Error('кадр не создан');
				shot = { file, ext: tool.ext, auth };
				break;
			} catch (error) {
				if (error.missing) skip.add(tool.bin);
				errs.push({
					bin: tool.bin,
					message: error.message,
					missing: error.missing,
					auth,
				});
				remove(file);
				// Cookie не подошёл: с ним и остальные утилиты экран не откроют
				if (!error.missing && isAccess(error.message)) break;
			}
		}
		if (shot) break;
	}

	if (!shot) throw captureError(list, errs, auths);

	// xwd отдаёт сырой формат X11: без конвертера кадр не прочитать
	if (shot.ext === 'xwd') shot = { file: await toPng(base, shot.file), ext: 'png' };

	const size = await dimensions(shot.file);
	const mime = shot.ext === 'jpg' ? 'image/jpeg' : `image/${shot.ext}`;

	// Сжатие в JPEG: меньше трафик по сокету (кадр уходит в base64)
	const jpg = await compress(shot.file, base, width, quality);
	if (!jpg) return { file: shot.file, mime, ...size };

	const resized = await dimensions(jpg);
	return {
		file: jpg,
		mime: 'image/jpeg',
		width: resized.width ?? size.width,
		height: resized.height ?? size.height,
	};
}

/**
 * Признак запущенного X-сервера: в /tmp/.X11-unix есть сокет X0/X1/…
 */
function xserver() {
	try {
		return fs.readdirSync(XSOCK).some((name) => /^X\d+$/.test(name));
	} catch (error) {
		return false;
	}
}

/**
 * Причина, по которой кадр не получен: утилиты нет в системе, нет доступа к
 * X11 (пустой DISPLAY/XAUTHORITY) или утилита упала по другой причине.
 *
 * @param {Array} list Проверенные кандидаты
 * @param {Array} errs Ошибки: { bin, message, missing }
 * @returns {Error}
 */
function captureError(list, errs, auths = []) {
	const bins = list.map((el) => el.bin).join(', ');
	const found = errs.filter((el) => !el.missing);
	// Уникальные сообщения: один и тот же отказ повторяется на каждом cookie
	const uniq = [...new Set(found.map((el) => el.message))];

	// Ни одной утилиты в системе
	if (!found.length)
		return new Error(
			'Нет утилиты захвата экрана. Установите одну из них: ' +
				'sudo apt install scrot (или imagemagick, maim). Проверены: ' +
				bins,
		);

	// Утилиты есть, но экран не открывается: агент вне графической сессии
	const access = found.filter((el) => isAccess(el.message));
	if (access.length === found.length) {
		// X-сервера нет вовсе: PC запущен без графической сессии
		if (!xserver())
			return new Error(
				'Нет графической сессии X11: не найден ни один X-сервер (/tmp/.X11-unix ' +
					'пуст). Скриншот возможен только при активном графическом сеансе ' +
					`пользователя PC. Утилиты найдены: ${bins}. Проверка: ls /tmp/.X11-unix/`,
			);

		const tried = auths.length
			? auths.map((el) => el || 'без cookie').join(', ')
			: 'нет';
		return new Error(
			`Нет доступа к графической сессии X11 (${access[0].message}). ` +
				`Дисплей ${display()}, утилиты найдены: ${bins}. Проверены cookie: ${tried}. ` +
				'Откройте экран для агента: выполните xhost +SI:localuser:root ' +
				'в графической сессии пользователя PC (cookie тогда не нужен). ' +
				'Проверка на PC: DISPLAY=:0 scrot /tmp/test.jpg',
		);
	}

	// Прочие причины: показываем ошибку каждой утилиты
	return new Error(
		`Не удалось снять экран. Проверены: ${bins}. Ошибки: ${uniq.join(' | ')}`,
	);
}

// Кадр готов: файл существует и не пуст
function ready(file) {
	try {
		return fs.statSync(file).size > 0;
	} catch (error) {
		return false;
	}
}

// Удаление промежуточного файла (не критично для захвата)
function remove(file) {
	try {
		fs.unlinkSync(file);
	} catch (error) {
		// Файла нет - и хорошо
	}
}

/**
 * Приведение кадра xwd к PNG: ImageMagick convert, при отсутствии - ffmpeg.
 *
 * @param {String} base Путь к кадру без расширения
 * @param {String} raw Путь к файлу xwd
 * @returns {Promise<String>} Путь к PNG
 */
async function toPng(base, raw) {
	const png = `${base}.png`;
	try {
		await run('convert', [raw, png]);
	} catch (error) {
		try {
			await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, png]);
		} catch (err) {
			throw new Error(
				`Кадр xwd не преобразован: установите imagemagick или ffmpeg (${err.message})`,
			);
		}
	}
	remove(raw);
	if (!ready(png)) throw new Error('Кадр xwd не преобразован в PNG');
	return png;
}

/**
 * Сжатие кадра в JPEG с масштабированием по ширине.
 * ImageMagick convert, затем ffmpeg; без конвертеров возвращает null.
 *
 * @param {String} src Исходный кадр (png или jpg)
 * @param {String} base Путь к кадру без расширения
 * @param {Number} width Ширина кадра, px (0 - без масштабирования)
 * @param {Number} quality Качество JPEG, %
 * @returns {Promise<String|null>} Путь к JPEG или null
 */
async function compress(src, base, width, quality) {
	const jpg = `${base}.jpg`;
	// Исходный кадр уже JPEG: результат пишем рядом и подменяем файл
	const out = src === jpg ? `${base}-q.jpg` : jpg;
	let ok = false;

	try {
		await run('convert', [src, '-resize', width > 0 ? `${width}x` : '100%', '-quality', String(quality), out]);
		ok = ready(out);
	} catch (error) {
		try {
			// -q:v 2..31: меньше значение - выше качество
			const q = String(Math.min(31, Math.max(2, Math.round((100 - quality) / 3))));
			await run('ffmpeg', [
				'-loglevel',
				'error',
				'-y',
				'-i',
				src,
				'-vf',
				width > 0 ? `scale=${width}:-2` : 'scale=iw:ih',
				'-q:v',
				q,
				out,
			]);
			ok = ready(out);
		} catch (err) {
			ok = false;
		}
	}

	if (!ok) {
		remove(out);
		return src === jpg ? jpg : null;
	}

	if (src === jpg) {
		try {
			fs.renameSync(out, jpg);
		} catch (error) {
			return jpg;
		}
		return jpg;
	}

	remove(src);
	return jpg;
}

// Размеры PNG из заголовка IHDR (когда ImageMagick identify недоступен)
function pngSize(file) {
	try {
		const head = Buffer.alloc(24);
		const fd = fs.openSync(file, 'r');
		try {
			fs.readSync(fd, head, 0, 24, 0);
		} finally {
			fs.closeSync(fd);
		}
		if (head.toString('ascii', 1, 4) !== 'PNG') return { width: null, height: null };
		return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
	} catch (error) {
		return { width: null, height: null };
	}
}

// Размеры изображения (ImageMagick identify, для PNG - из заголовка файла)
async function dimensions(file) {
	let size = { width: null, height: null };
	try {
		size = parseSize(await run('identify', ['-format', '%wx%h', file]));
	} catch (error) {
		// ImageMagick не установлен
	}
	if (size.width && size.height) return size;

	return /\.png$/i.test(file) ? pngSize(file) : size;
}

/**
 * Захват рабочего стола PC.
 *
 * @param {Object} params { width, quality } - переопределяют WIDTH / QUALITY
 * @returns {Promise<Object>} { buffer, mime, width, height, size, date, file }
 */
async function capture(params = {}) {
	ensureDir();
	prune();

	const width = Number.isFinite(+params.width) ? +params.width : WIDTH;
	const quality = Math.min(
		100,
		Number.isFinite(+params.quality) ? +params.quality : QUALITY,
	);
	const base = path.join(dir, `screen-${Date.now()}`);

	// Windows - PowerShell, остальные - X11
	const shot =
		process.platform === 'win32'
			? await captureWin(base, width, quality)
			: await captureLinux(base, width, quality);

	const buffer = await fs.promises.readFile(shot.file);
	if (!buffer.length) throw new Error('Получен пустой кадр экрана');

	return {
		buffer,
		mime: shot.mime,
		width: shot.width ?? null,
		height: shot.height ?? null,
		size: buffer.length,
		date: new Date(),
		file: shot.file,
	};
}

module.exports = capture;
module.exports.capture = capture;
module.exports.dir = dir;
