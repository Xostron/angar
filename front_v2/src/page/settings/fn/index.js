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
  sendTune,
  onSwitch,
) {
  const { idB, typeStg, bldType, prd, fct, retainTune, tune, equipSect } = obj;

  const data = { list: [] };
  // Настройка: Калибровка клапанов
  if (typeStg === 'tuneup' && bldType !== 'cold') {
    const d = {};
    d.list = listVlv(equipSect, retainTune, tune, onSwitch, typeStg);
    // d.warn = { ...d.warn, fnYes: sendTune };
    // console.log(22, d);
    return d;
  }
  // Строки с настройками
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

  // Обработка карточек настроек group, hide
  data.list = fnTransformGroup(data.list);
    // console.log(33, data.list);
  //   // Окно подтверждения warn
  //   data.warn = {
  //     type: 'warn',
  //     title: `${fct?.name}`,
  //     text: `Сохранить настройки?`,
  //     fnYes: sendSettingAu,
  //     code: typeStg,
  //   };
  return data;
}

export { rack };

// /**
//  * Конфиг grid сетки для таблиц настроек
//  * @param {*} data
//  * @param {*} sum Количество настроек
//  * @returns
//  */
// function sty(data, sum) {
//   const col = data.head.length;
//   const ll = data.list.length;

//   // Страница
//   const st = {
//     gridTemplateColumns: `var(--fsz180) repeat(${col + 1}, 1fr)  var(--fsz300)`,
//     gridTemplateRows: `auto repeat(2, auto) auto`,
//   };

//   // Таблица
//   // const firstCell = `calc(100% - ${col} * var(--fsz180) - ${col} * var(--fsz10))`
//   const stl = {
//     gridArea: `2/2/2/${col + 3}`,
//     gridTemplateColumns: `auto repeat(${col}, var(--fsz180))`,
//     // gridTemplateRows: `repeat(${ll},var(--fsz65))`,
//     gridTemplateRows: `repeat(${ll}, minmax(var(--fsz65), max-content))`,
//   };

//   // Заголовок
//   const sth = {
//     gridArea: `1/2/2/${col + 3}`,
//     gridTemplateColumns: `auto repeat(${col}, var(--fsz180))`,
//   };

//   // Боковая панель навигации
//   const stn = {
//     gridArea: `2/${col + 3}/3/${col + 4}`,
//     gridTemplateColumns: 'repeat(2, 1fr)',
//     gridTemplateRows: `repeat(${~~(sum / 2 + 1)}, var(--fsz65))`,
//   };
//   return { st, stl, sth, stn };
// }
