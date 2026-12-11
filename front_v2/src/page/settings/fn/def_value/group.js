export default function group(
  ml,
  idB,
  typeStg,
  prd,
  mark,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
  getValueSetting,
) {
  // Код значения настройки
  const _code = mark._code + '.' + ml._code;
  //   Заводское значение
  const factory =
    typeStg == 'idle' || typeStg == 'idleCold'
      ? [ml?.value ?? '']
      : (ml?.value ?? '');
  //   Пользовательское значение
  const value = getValueSetting(_code.split('.'), idB, typeStg, prd, factory);
  //  Функция для изменения пользовательского значения
  const setValue = (value, idx, arrV) =>
    setSettingAu({
      build: idB,
      type: typeStg,
      prdCode: prd,
      _code,
      value,
      idx,
      arrV,
    });

  // Данные карточки
  const r = {
    _code,
    value,
    setValue,
    factory,
  };

  //   Выбор поля: ввод числа, время, логическое, выбор из списка, вывод текста
  switch (ml.type) {
    // Ввод числа
    case 'number':
      r.field = 'input';
      r.type = 'number';
      r.step = 0.1;
      r.min = ml.min;
      r.max = ml.max;
      //   r._acv = ml._acv ?? false;
      r.unit = ml.unit;
      break;
    //   Переключатель
    case 'boolean':
      r.field = 'switch';
      break;
    //   Ввод времени
    case 'time':
      r.field = 'input';
      r.type = 'time';
      r.value = value;
      break;
    //   Выбор из списка
    case 'choice':
      r.field = 'choice';
      r.list = ml?.list?.map((el) => ({ title: el.name, code: el.value }));
      r.default = 'Выкл';
      break;
    // По-умолчанию текст
    default:
      r.field = 'text';
      r.name = ml.name;
      break;
  }
  return r;
}
