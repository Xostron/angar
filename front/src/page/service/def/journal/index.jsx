import { useState, useEffect, useCallback, useRef } from 'react';
import Button from '@src/shared/ui/button/btn';
import Switch from '@src/shared/ui/button/switch';
import { notification } from '@src/shared/ui/notification';
import useHistoryStore from '@src/entities/store/history';
import useEquipStore from '@src/entities/store/equipment';
import { clearHistory } from '@src/providers/api/history';
import { getActivity } from '@src/providers/api/activity';
import { pcNow, pcDayStr, pcFromInput, pcDateTime } from '@src/shared/tool/datetime';
import style from '../../style.module.css';

const LIMIT = 15;

// Сегодняшняя дата по времени PC
function todayStr() {
  return pcDayStr(pcNow());
}

// Плоские списки складов и секций для фильтров
function buildMaps(equip) {
  const secList = [];
  const bldList = equip.map((e) => {
    (e.section ?? []).forEach((s) => {
      secList.push({
        _id: s._id,
        name: s.name,
        order: s.order,
        buildingId: s.buildingId,
      });
    });
    return { _id: e._id, code: e.code, name: e.name, order: e.order };
  });
  return { bldList, secList };
}

/**
 * Раздел «Архив действий»: режим истории, очистка, фильтры и таблица
 * записей активности. Дата/время — в зоне PC.
 */
export default function Journal() {
  const equip = useEquipStore((s) => s.list) ?? [];
  const historyActive = useHistoryStore((s) => s.active);
  const toggleHistory = useHistoryStore((s) => s.toggle);
  const apiOffset = useEquipStore((s) => s.apiInfo?.offset);

  const { bldList, secList } = buildMaps(equip);
  const bldMap = Object.fromEntries(bldList.map((b) => [b._id, b.name || b.code]));
  const secMap = Object.fromEntries(secList.map((s) => [s._id, s.name || s._id]));

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [dateFrom, setDateFrom] = useState(todayStr());
  const [dateTo, setDateTo] = useState(todayStr());
  const [filterBld, setFilterBld] = useState('');
  const [filterSec, setFilterSec] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  // Актуальные значения фильтров для запросов
  const ref = useRef({});
  ref.current = { dateFrom, dateTo, filterBld, filterSec };

  const filteredSecList = filterBld
    ? secList.filter((s) => s.buildingId === filterBld)
    : secList;

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const fetchData = useCallback((p, from, to, bld, sec) => {
    const f = from ?? ref.current.dateFrom;
    const t = to ?? ref.current.dateTo;
    const b = bld ?? ref.current.filterBld;
    const s = sec ?? ref.current.filterSec;
    // Границы суток — по времени PC
    const fromMs = f ? pcFromInput(f + 'T00:00') : null;
    const toMs = t ? pcFromInput(t + 'T23:59:59.999') : null;
    const isoFrom = fromMs === null ? undefined : new Date(fromMs).toISOString();
    const isoTo = toMs === null ? undefined : new Date(toMs).toISOString();

    setLoading(true);
    getActivity(p, LIMIT, isoFrom, isoTo, b || undefined, s || undefined)
      .then((r) => {
        setItems(r.items || []);
        setTotal(r.total || 0);
        setPage(r.page || p);
      })
      .catch((e) =>
        notification.error(e?.message || 'Ошибка загрузки архива', {
          errorId: e?.id,
        }),
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  // Зона PC может стать известна позже — уточняем диапазон, если его не меняли
  useEffect(() => {
    if (apiOffset === null || apiOffset === undefined) return;
    const today = todayStr();
    if (dateFrom !== dateTo || dateFrom === today) return;
    setDateFrom(today);
    setDateTo(today);
    fetchData(1, today, today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiOffset]);

  const goPage = (p) => fetchData(Math.max(1, Math.min(totalPages, p)));

  const resetFilter = () => {
    const today = todayStr();
    setDateFrom(today);
    setDateTo(today);
    setFilterBld('');
    setFilterSec('');
    fetchData(1, today, today, '', '');
  };

  const onClearHistory = () => {
    setConfirmClear(false);
    clearHistory()
      .then((r) => {
        const { removed } = r;
        notification.success(
          `Записи удалены: alarm: ${removed?.alarm ?? 0}, input: ${removed?.input ?? 0}, equip: ${removed?.equip ?? 0}`,
        );
      })
      .catch((e) =>
        notification.error(e?.message || 'Ошибка очистки истории', {
          errorId: e?.id,
        }),
      );
  };

  return (
    <div className={style.card}>
      <div className={style.title}>Режим истории за 7 дней</div>
      <div className={style.row}>
        <Switch value={historyActive} setValue={() => toggleHistory(!historyActive)} />
        <span className={style.hint}>{historyActive ? 'Вкл' : 'Выкл'}</span>
        <Button
          label="Очистить записи истории"
          onClick={() => setConfirmClear(true)}
        />
      </div>

      {confirmClear && (
        <div className={style.confirmBox}>
          <span>Вы уверены, что хотите очистить все записи истории?</span>
          <button className={style.dangerBtn} onClick={onClearHistory}>
            Очистить
          </button>
          <button className={style.pageBtn} onClick={() => setConfirmClear(false)}>
            Отмена
          </button>
        </div>
      )}

      <hr className={style.hr} />

      <div className={style.title}>Архив действий</div>
      <div className={style.filters}>
        <label className={style.filterLabel}>
          С:
          <input
            type="date"
            className={style.filterInput}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </label>
        <label className={style.filterLabel}>
          По:
          <input
            type="date"
            className={style.filterInput}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </label>
        <label className={style.filterLabel}>
          Склад:
          <select
            className={style.filterInput}
            value={filterBld}
            onChange={(e) => {
              setFilterBld(e.target.value);
              setFilterSec('');
            }}
          >
            <option value="">Все</option>
            {bldList.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name || b.code}
              </option>
            ))}
          </select>
        </label>
        <label className={style.filterLabel}>
          Секция:
          <select
            className={style.filterInput}
            value={filterSec}
            onChange={(e) => setFilterSec(e.target.value)}
          >
            <option value="">Все</option>
            {filteredSecList.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name || s._id}
              </option>
            ))}
          </select>
        </label>
        <Button label="Показать" onClick={() => fetchData(1)} />
        <Button label="Сегодня" onClick={resetFilter} />
      </div>

      {loading && <span className={style.hint}>Загрузка...</span>}

      <div className={style.tableWrap}>
        <table className={style.table}>
          <thead>
            <tr>
              <th>Дата / Время</th>
              <th>Склад</th>
              <th>Секция</th>
              <th>Пользователь</th>
              <th>Действие</th>
              <th>Тип</th>
              <th>Значение</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && !loading && (
              <tr>
                <td colSpan={7}>Нет данных</td>
              </tr>
            )}
            {items.map((row) => (
              <tr key={row._id}>
                <td className={style.nowrap}>{formatDate(row.ts)}</td>
                <td>{bldMap[row.bldId] || row.bldId || '—'}</td>
                <td>{secMap[row.secId] || row.secId || '—'}</td>
                <td>{row.clientId || row.name || '—'}</td>
                <td>{row.title || '—'}</td>
                <td className={style.nowrap}>{row.type || '—'}</td>
                <td>{formatValue(row.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={style.pagination}>
        <button
          className={style.pageBtn}
          disabled={page <= 1}
          onClick={() => goPage(page - 1)}
        >
          ◀ Назад
        </button>
        <span>
          Стр. {page} / {totalPages}
          {total > 0 && ` (записей: ${total})`}
        </span>
        <button
          className={style.pageBtn}
          disabled={page >= totalPages}
          onClick={() => goPage(page + 1)}
        >
          Вперёд ▶
        </button>
      </div>
    </div>
  );
}

// Дата и время записи — в зоне PC
function formatDate(ts) {
  return ts ? pcDateTime(ts) : '—';
}

function formatValue(val) {
  if (val == null) return '—';
  if (typeof val === 'boolean') return val ? 'Вкл' : 'Выкл';
  return String(val);
}
