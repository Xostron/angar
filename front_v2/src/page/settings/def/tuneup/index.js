// Формирование строк
export default function listVlv(
  equipSect = [],
  retainTune,
  tune,
  onSwitch,
  typeStg,
) {
  const result = [];
  // Секции склада
  //   console.log(11, equipSect)
  equipSect.forEach((s, i) => {
    if (!s.valve) return;
    // Группа секции
    const r = {};
    r.name = s.name ?? '';
    r.order = i;
    r.typecard = 'group';
    r.groupId = i;
    r.group = [];
    // клапаны секции
    s.valve.forEach((vlv) => {
      // Поля строки
      const el = { list: [] };
      el.icon = `/icon/setting/${typeStg}/valve.svg`;
      el.name = vlv.type === 'in' ? 'Приточный клапан' : 'Выпускной клапан';
      const vl = {
      // Калибровка: Switch - обработчик
        field: 'valve',
        setValue: (val) => onSwitch(vlv, val),
        // value: (+retainTune?.[vlv._id] / 1000).toFixed(3) + ' сек.',
        stage: tune?.[vlv._id]?._stage,
        factory: (+retainTune?.[vlv._id] / 1000).toFixed(3) + ' сек.',
      };
      el.list.push(vl);
      // Статус калибровки
      r.group.push(el);
    });
    result.push(r);
  });

  return result;
}

// Клонирование массива
function clone(arr) {
  const r = [];
  for (const i of arr) {
    const t = {};
    Object.assign(t, i);
    r.push(t);
  }
  return r;
}
