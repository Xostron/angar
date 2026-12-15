import { ms } from '@src/shared/tool/time';

/**
 * Общий список настроек преобразуем в список настроек,
 * содержащие простые группы (group) и
 * группы зависимостей (hide)
 * @param {object[]} cards Общий список настроек
 * @returns {object[]} Массив настроек с группами (для конечного отображжения)
 * @alias prev Родитель группы (отправная точка для объединения) или обычный элемент (игнорируется группой)
 * @alias el Текущий параметр (добавится к родителю в группу или добавится к новому списку как обычный элемент)
 * @alias typecard Тип настройки: usual, more - одиночные параметры. group, hide - группа параметров
 */
export default function fnTransformGroup(cards) {
  return cards.reduce((acc, el, i) => {
    const prev = acc.at(-1);
    // Найден родитель группы - добавляем в список
    if (['group', 'hide'].includes(el.typecard)) {
      acc.push(el);
      return acc;
    }
    // Найден обычный элемент, не имеет родителя
    if (
      (el.typecard == 'usual' || el.typecard == 'more') &&
      prev?.typecard != 'group' &&
      prev?.typecard != 'hide'
    ) {
      acc.push(el);
      return acc;
    }
    // Найден элемент group
    if (prev.typecard == 'group' && el.order - prev.order < 1) {
      prev.group ??= [];
      prev.group.push(el);
      return acc;
    }
    // Найден элемент hide
    if (prev.typecard == 'hide' && el.order - prev.order < 1) {
      prev.group ??= [];
      prev.group.push(transformHideEl(el));
      return acc;
    }
    // По-умолчанию, если не сработали вышестоящие условия, добавляем как обычный элемент
    acc.push(el);
    return acc;
  }, []);
}

// Перобразование элемента hide
function transformHideEl(el) {
  el.hideValue = el.list.reduce((acc, ee, i) => {
    let v = ee?.value ?? ee.factory;
    if (ee.type == 'time') v = ms(v);
    acc[ee._code.split('.').at(-1)] = v;
    return acc;
  }, {});
//   console.log(11, el);
  return el;
}
