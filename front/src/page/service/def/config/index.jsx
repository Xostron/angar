import { useEffect, useState } from 'react';
import Button from '@src/shared/ui/button/btn';
import Switch from '@src/shared/ui/button/switch';
import { notification } from '@src/shared/ui/notification';
import useEquipStore from '@src/entities/store/equipment';
import useSocketStore from '@src/entities/store/socket';
import { get, post, del } from '@src/providers/api/service';
import { pcDateTime } from '@src/shared/tool/datetime';
import style from '../../style.module.css';

// Режимы запуска PC (поле mode файла data/config.json)
const MODES = [
  { code: 'PROD', name: 'PROD — продакшн' },
  { code: 'DEV', name: 'DEV — разработка' },
  { code: 'READ', name: 'READ — только чтение' },
];

/**
 * Раздел «Настройка PC»: код/режим/сокет, конфигурация оборудования,
 * сохранение настроек на сервере, информация о сервере.
 * Запросы идут на тот же origin (страница открыта на самом PC).
 */
export default function Config() {
  const apiInfo = useEquipStore((s) => s.apiInfo);
  const socketOn = useSocketStore((s) => s.on);

  const [file, setFile] = useState(null);
  const [code, setCode] = useState('');
  const [mode, setMode] = useState(MODES[0].code);
  const [socket, setSocket] = useState(true);
  const [loading, setLoading] = useState(false);
  const [stat, setStat] = useState(null);

  const fetchConfig = () => {
    setLoading(true);
    get('config')
      .then((o) => {
        setCode(o?.code ?? '');
        setMode(MODES.some((el) => el.code === o?.mode) ? o.mode : MODES[0].code);
        setSocket(o?.socket ?? true);
      })
      .catch((e) =>
        notification.error(e.message || 'Ошибка получения настроек PC', {
          errorId: e.id,
        }),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchConfig();
    get('stat')
      .then(setStat)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSaveConfig = () => {
    if (!code) return notification.warning('Укажите код склада');
    setLoading(true);
    post('config', { code, mode, socket })
      .then((o) => {
        setCode(o?.config?.code ?? code);
        setMode(o?.config?.mode ?? mode);
        setSocket(o?.config?.socket ?? socket);
        notification.success('Настройки PC сохранены');
      })
      .catch((e) =>
        notification.error(e.message || 'Ошибка сохранения настроек PC', {
          errorId: e.id,
        }),
      )
      .finally(() => setLoading(false));
  };

  const onEquipFile = () => {
    if (!file) return notification.error('Файл не выбран');
    const formData = new FormData();
    formData.append('file', file);
    post('file', formData)
      .then(() => notification.success('Конфигурация оборудования установлена'))
      .catch((e) =>
        notification.error(
          e.message || 'Ошибка установки конфигурации оборудования',
          { errorId: e.id },
        ),
      );
  };

  const onEquip = () => {
    get('equipment')
      .then(() => notification.success('Конфигурация оборудования обновлена'))
      .catch((e) =>
        notification.error(
          e.message || 'Ошибка обновления конфигурации оборудования',
          { errorId: e.id },
        ),
      );
  };

  const onSaveSettings = () => {
    post('settings')
      .then(() => notification.success('Настройки сохранены на сервере'))
      .catch((e) =>
        notification.error(e.message || 'Ошибка сохранения настроек', {
          errorId: e.id,
        }),
      );
  };

  const onGetSettings = () => {
    get('settings')
      .then(() => notification.success('Настройки получены с сервера'))
      .catch((e) =>
        notification.error(e.message || 'Ошибка получения настроек', {
          errorId: e.id,
        }),
      );
  };

  const onClearStat = () => {
    del('stat')
      .then(() => {
        notification.success('Документы статистики удалены');
        setTimeout(() => window.location.reload(), 3000);
      })
      .catch((e) =>
        notification.error(e.message || 'Ошибка очистки статистики', {
          errorId: e.id,
        }),
      );
  };

  // Статус БД MongoDB (приходит в apiInfo.db)
  const dbStatus = apiInfo?.db?.status;
  const dbOk = dbStatus === 'active';

  return (
    <div className={style.card}>
      <div className={style.title}>Настройка PC</div>
      <div className={style.row}>
        <input
          className={style.input}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Код PC (например 2022-1)"
          disabled={loading}
        />
        <select
          className={style.select}
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          disabled={loading}
        >
          {MODES.map((el) => (
            <option key={el.code} value={el.code}>
              {el.name}
            </option>
          ))}
        </select>
        <Button
          label={loading ? 'Загрузка...' : 'Сохранить'}
          disabled={loading}
          onClick={onSaveConfig}
        />
      </div>

      <div className={style.row}>
        <span style={{ minWidth: 160 }}>Соединение по socket.io:</span>
        <Switch
          value={socket}
          setValue={() => setSocket((v) => !v)}
          disabled={loading}
        />
        <span className={style.hint}>{socket ? 'Вкл' : 'Выкл'}</span>
      </div>

      <hr className={style.hr} />

      <div className={style.title} style={{ fontSize: 16 }}>
        Конфигурация оборудования
      </div>
      <div className={style.row}>
        <input
          type="file"
          className={style.input}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <Button label="Из файла" onClick={onEquipFile} />
        <Button label="По сети" onClick={onEquip} />
      </div>

      <hr className={style.hr} />

      <div className={style.title} style={{ fontSize: 16 }}>
        Управление настройками (Интернет-соединение)
      </div>
      <div className={style.row}>
        <Button label="Сохранить на сервере" onClick={onSaveSettings} />
        <Button label="Получить с сервера" onClick={onGetSettings} />
      </div>

      <hr className={style.hr} />

      <div className={style.title} style={{ fontSize: 16 }}>
        Информация о сервере
      </div>
      <table className={style.info}>
        <tbody>
          <tr>
            <th>Версия API</th>
            <td>{apiInfo?.back || '--'}</td>
          </tr>
          <tr>
            <th>Версия WEB</th>
            <td>{apiInfo?.front || '--'}</td>
          </tr>
          <tr>
            <th>IP</th>
            <td className={style.mono}>{apiInfo?.ip || '--'}</td>
          </tr>
          <tr>
            <th>ЦП</th>
            <td>{apiInfo?.cpu || '--'}</td>
          </tr>
          <tr>
            <th>API URI</th>
            <td className={style.mono}>{apiInfo?.apiUri || '--'}</td>
          </tr>
          <tr>
            <th>БД MongoDB</th>
            <td>
              {dbStatus ? (
                <>
                  <span className={dbOk ? style.ok : style.err}>
                    {dbOk ? 'активна' : dbStatus}
                  </span>
                  {apiInfo?.db?.version ? (
                    <span className={style.mono}> v{apiInfo.db.version}</span>
                  ) : null}
                </>
              ) : (
                '--'
              )}
            </td>
          </tr>
          <tr>
            <th>Сокет</th>
            <td>
              {socketOn === null ? (
                '--'
              ) : socketOn ? (
                <span className={style.ok}>Успешно</span>
              ) : (
                <span className={style.err}>Не успешно</span>
              )}
            </td>
          </tr>
          <tr>
            <th>Батарея</th>
            <td>
              {apiInfo?.battery?.status ? 'От батареи ' : 'От сети '}
              {apiInfo?.battery?.level ? `${apiInfo.battery.level} %` : '--'}
            </td>
          </tr>
          <tr>
            <th>Статистика</th>
            <td className={style.row} style={{ marginBottom: 0 }}>
              <span>Документов: {stat?.count ?? '--'}</span>
              <span>Размер: {stat?.formatted ?? '--'}</span>
              <Button label="Очистить" onClick={onClearStat} />
            </td>
          </tr>
          <tr>
            <th>Дата</th>
            <td>
              {apiInfo?.date ? pcDateTime(apiInfo.date) : '--'}
              {apiInfo?.timezone ? ` (${apiInfo.timezone})` : ''}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
