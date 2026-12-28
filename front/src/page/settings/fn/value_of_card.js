import defValue from './def_value';

// Собираем данные для отображения и управления настройкой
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
  const moreValue = { begin: [], end: [] };
  const r = mark.list
    .filter((ml) => ml._code != 'undefined')
    .map((ml) =>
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
        moreValue,
      ),
    );

  // console.log(55, r);
  return r;
}
