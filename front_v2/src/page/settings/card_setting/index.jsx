import Group from './def/group';
import Usual from './def/usual';
import Hide from './def/hide';
import More from './def/more';

const defCard = {
  usual: Usual,
  group: Group,
  hide: Hide,
  more: More,
};

/**
 * Карточка настройки
 * @param {object} props
 * @param {object} props.el - карточка настройки (все что нужно для отображения и контроля)
 * @param {object} props.el.list У карточки есть поля значения от 1 до N
 * @param {object} props.el.typecard Тип карточки:
 * @param {string} props.typeStg код настройки: сушка, лечение и т.д.
 * @param {boolean} props.isAuth Пользователь авторизован
 */
export default function CardSetting({ el, typeStg, isAuth }) {
  const Card = defCard?.[el.typecard];

  if (!Card) return <></>;

  return <Card el={el} typeStg={typeStg} isAuth={isAuth} />;
}
