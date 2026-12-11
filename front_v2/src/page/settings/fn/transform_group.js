// Список настроек преобразуем к списку настроек с группами group | hide
export default function fnTransformGroup(cards) {
  return cards.reduce((acc, el, i) => {
    const prev = acc.at(-1);
    // Если текущий элемент является родителем группы, то добавляем в список
    if (['group', 'hide'].includes(el.typecard)) {
      acc.push(el);
      return acc;
    }
    // Если текщий элемент обычный, а предыдущий элемент
    // не является групповым, то добавляем в список как обычный
    if (
      el.typecard == 'usual' &&
      prev?.typecard != 'group' &&
      prev?.typecard != 'hide'
    ) {
      acc.push(el);
      return acc;
    }

    // Иначе добавляем к группе (предыдущий элемент)
    prev.group ??= [];
    prev.group.push(el);
    return acc;
  }, []);
}
