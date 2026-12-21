// import def from '../def/index';
import listVlv from '../def/tuneup';
import setting from './card';
import fnTransformGroup from './transform_group';

/**
 * Формирование таблицы
 * Структура:
 * head - Шапка таблицы: Наименование столбцов
 * title -Шапка таблицы: Оглавление таблицы и кнопка сохранить
 * warn - Шапка таблицы: диалоговое окно для кнопки Сохранить
 * list - Список строк и ячеек, например настройки сушки
 * @param {*} fct рама настроек
 * @param {*} code код настройки
 * @param {*} buildingId
 * @param {*} values
 * @param {*} setSettingAu
 * @param {*} sendSettingAu
 * @param {*} equipSect
 * @param {*} retainTune
 * @param {*} tune
 * @param {*} sendTune
 * @param {*} onSwitch
 * @param {*} prd
 * @returns
 */
function rack(
  obj,
  getHideValueSetting,
  getValueSetting,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
  setTune,
) {
  const { idB, typeStg, bldType, prd, fct, retainTune, tune, equipSect } = obj;

  const data = { list: [] };
  // Настройка: Калибровка клапанов
  if (typeStg === 'tuneup' && bldType !== 'cold') {
    const d = {};
    d.list = listVlv(idB, equipSect, retainTune, tune, setTune, typeStg);
    return d;
  }

  // Для настройки typeStg собираем поля и значения
  data.list = setting(
    idB,
    typeStg,
    prd,
    fct?.list,
    getHideValueSetting,
    getValueSetting,
    delRowSettingAu,
    setSettingAu,
    sendSettingAu,
  );

  // Конечная группировка настроек typeStg
  // Формирование group, hide
  data.list = fnTransformGroup(data.list);

  return data;
}

export { rack };
