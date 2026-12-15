import fnValueOfCard from './value_of_card';

/**
 * Формирование списка карточек настроек
 * @param {string} idB ИД склада
 * @param {string} typeStg Код настройки
 * @param {string} prd Код продукта
 * @param {object[]} fctList Заводлские настройки
 * @param {function} getValueSetting
 * @param {function} delRowSettingAu
 * @param {function} setSettingAu
 * @param {function} sendSettingAu
 * @param {function} showHid
 * @returns
 */
export default function setting(
  idB,
  typeStg,
  prd,
  fctList,
  getHideValueSetting,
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
          getHideValueSetting,
          getValueSetting,
        ),
      );
}

// Карточка настройки
// typecard = usual, group, hide, more
function fnCard(
  mark,
  idB,
  typeStg,
  prd,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
  showHid,
  getHideValueSetting,
  getValueSetting,
) {
  const r = {};
  r.icon = mark._icon ? `/icon/setting/${typeStg}/${mark._icon}.svg` : '';
  r.name = mark._name;
  r.order = mark._order;

  //   Обычная карточка настройки с одним значением
  r.typecard = 'usual';

  // Настройки зависимости: состоит из 2 и более настроек,
  // активной является только одна зависимость
  if (mark._code.includes('collapse')) {
    r.typecard = 'hide';
    r.hideValue = getHideValueSetting(
      idB,
      typeStg,
      mark._code.split('_').at(-1),
    );
  }

  // Настройки массив значений: таймеры запретов
  if (isMore(mark)) {
    r.typecard = 'more';
  }
  // Группы
  if (mark._code.includes('group')) {
    r.typecard = 'group';
    r.groupId = r.order;
  }

  // console.log(44, mark);
  //   Список значений данной настройки:
  // usual - обычные: одно значение,
  // hide - зависимости: в строке имеют 2 и более зависымых значений
  // образуют группу из n зависмости, где активной является одна из них
  // more - массив значений, которые отображаются в модальном окне
  r.list = fnValueOfCard(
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

// Определение типа карточки: массив значений: таймеры запретов
function isMore(mark) {
  const r = mark.list.find((el) => el.type == 'more');
  return !!r;
}
