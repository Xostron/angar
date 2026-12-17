export default function more(
  ml,
  idB,
  typeStg,
  prd,
  mark,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
  getValueSetting,
  moreValue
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
  //
//   const moreValue = { begin: [], end: [] };
  pickMore(typeStg, ml, moreValue, value);

  
  const r = {
	  _code,
	  value: value instanceof Array ? value[0] : value,
	  setValue,
	  factory,
	  ...valMore(typeStg, value),
	};
	// if (_code=='cooling.end' ) console.log(11, r);
	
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
    // Кнопка
    case 'more':
      const o = fnMore(
        mark,
        ml,
        { build: idB, type: typeStg, _code },
        moreValue,
        delRowSettingAu,
        setSettingAu,
        sendSettingAu,
      );
      o.field = 'more';
      return o;
    default:
      r.field = 'text';
      break;
  }
  return r;
}

// Только для "Таймер запрет", данные необходимые для сохранения на первой странице
function valMore(code, value) {
  if (code != 'idle' && code != 'idleCold') return {};
  return { idx: 0, arrV: value };
}

// Только для "Таймер запрет", данные необходимые для сохранения на модалке
function fnMore(
  mark,
  ml,
  obj,
  moreValue,
  delRowSettingAu,
  setSettingAu,
  sendSettingAu,
) {
  const len = moreValue?.begin?.length ?? '';
  const r = {
    // Значение кнопки (имя)
    name: `${ml._name}`,
    value: len,
    // Имя шапки
    title: mark._name,
    // Столбцы
    column: ['Начало', 'Окончание', ''],
    // Значения полей - массив
    moreValue,
    // Удалить строку
    delRowSettingAu,
    // Изменить значения настройки
    setSettingAu,
    // Записать изменения на сервере
    sendSettingAu,
    // Стандартный объект для изменения настройки
    obj,
    // Код строки настройки
    markCode: mark._code,
  };
  //   console.log(22, r)
  return r;
}

// Только для "Таймер запрет", собираем значения поля begin, end
function pickMore(code, ml, moreValue, value) {
  if (!['idle', 'idleCold'].includes(code)) return;
  moreValue[ml._code] = value;
}
