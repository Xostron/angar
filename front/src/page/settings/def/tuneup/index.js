// Формирование строк
export default function listVlv(
  idB,
  equipSect = [],
  retainTune,
  tune,
  setTune,
  typeStg,
) {
  const result = [];
  // Секции склада
  // console.log(11, equipSect)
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
        setValue: (val) => onSwitch(idB, vlv, val, setTune),
        // value: (+retainTune?.[vlv._id] / 1000).toFixed(3) + ' сек.',
        stage: tune?.[vlv._id]?._stage,
        factory: isNaN(retainTune?.[vlv._id])
          ? '--'
          : +(+retainTune?.[vlv._id] / 1000).toFixed(2),
        unit: 'с',
      };
      el.list.push(vl);
      // Статус калибровки
      r.group.push(el);
    });
    result.push(r);
  });

  return result;
}

// Вкл/выкл калибровку клапанов - Обработчик Switch
function onSwitch(idB, vlv, val, setTune) {
  if (!val) {
    setTune({ ...vlv, _stage: null });
    return;
  }
  setTune({ ...vlv, _stage: 'begin', _build: idB });
}
