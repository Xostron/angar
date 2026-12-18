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
    r.group ??= [];
    // клапаны секции
    s.valve.forEach((vlv) => {
      // Поля строки
      const valve = {};
      valve.icon = `/icon/setting/${typeStg}/valve.svg`;
      // Имя клапана
      valve.name = vlv.type === 'in' ? 'Приточный клапан' : 'Выпускной клапан';
      // Калибровка: Switch - обработчик
      valve.setValue = (val) => onSwitch(vlv, val);
    //   valve.value = tune?.[vlv._id]?._stage == null ? false : true;
      // Статус калибровки
      valve.value = (+retainTune?.[vlv._id] / 1000).toFixed(3) + ' сек.';
      r.group.push(valve);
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
