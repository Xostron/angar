import defValue from './def_value';

// Поля пользовательского ввода в карточке
// Зависит от типа карточки:
export default function fnValueOfCard(
  idB,
  typeStg,
  prd,
  mark,
  typecard,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
  getValueSetting,
) {
  if (!defValue?.[typecard]) return [];
  const r = mark.list.map((ml) =>
    defValue[typecard](
      ml,
      idB,
      typeStg,
      prd,
      mark,
      delRowSettingAu,
      setSettingAu,
      sendSettingAu,
      getValueSetting,
    ),
  );

  //   console.log(55, r);
  return r;
}
