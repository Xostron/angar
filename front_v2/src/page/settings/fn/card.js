import fnList from './list_value_card';

/**
 * Формирование списка текущего типа настройки
 * @param {object[]} list 
 * @param {string} code Код настройки 
 * @param {string} idB ИД склада
 * @param {object} stgV = {
      getValueSetting,
      build: idB,
      type,
      prd,
    },
 * @param {*} delRowSettingAu 
 * @param {*} setSettingAu 
 * @param {*} sendSettingAu 
 * @param {*} showHid 
 * @returns 
 */
export default function setting(
  idB,
  typeStg,
  prd,
  fctList,
  getValueSetting,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
  showHid,
) {
  return !fctList?.length
    ? []
    : fctList.map((mark) =>
        fnCard(
          mark,
          idB,
          typeStg,
          prd,
          delRowSettingAu,
          setSettingAu,
          sendSettingAu,
          showHid,
          getValueSetting,
        ),
      );
}

// Карточка еденицы настройки
function fnCard(
  mark,
  idB,
  typeStg,
  prd,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
  showHid,
  getValueSetting,
) {
  const r = {};
  r.icon = mark._icon ? `/icon/setting/${mark._icon}.svg` : '';
  r.name = mark._name;
  r.order = mark._order;

  //   Обычная карточка настройки с одним значением
  r.typecard = 'usual';

  // Настройки зависимости: состоит из 2 и более настроек,
  // активной является только одна зависимость
  if (mark._code.includes('text-collapse')) {
    r.typecard = 'hide';
  }

  // Настройки массив значений: таймеры запретов
  if (isMore(mark)) {
    r.typecard = 'more';
  }
  // Группы
  if (mark._code.includes('group')) {
    r.typecard = 'hide';
  }

  //   console.log(44, r);
  //   Список значений данной настройки:
  // usual - обычные: одно значение,
  // hide - зависимости: в строке имеют 2 и более зависымых значений
  // образуют группу из n зависмости, где активной является одна из них
  // more - массив значений, которые отображаются в модальном окне
  r.list = fnList(
    idB,
    typeStg,
    prd,
    mark,
    r.typecard,
    delRowSettingAu,
    setSettingAu,
    sendSettingAu,
    getValueSetting,
  );
  //   console.log(44, r);
  return r;
}

// Код ячейки, в зависимости от данного кода ячейке
// присваивается разный компонент
const dictCode = {
  1: 'info',
  2: 'text-collapse',
  3: 'more',
};

// Определение типа карточки: массив значений: таймеры запретов
function isMore(mark) {
  const r = mark.list.find((el) => el.type == 'more');
  return !!r;
}
