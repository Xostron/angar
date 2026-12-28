import style from './style.module.css';

/**
 * Кнопка с текстом
 * @param {*} param0
 * @returns
 */
function Button({
  label,
  onClick,
  disabled = false,
  active = true,
  variant = 'usual',
  loading,
  icon,
  iconSize = 32,
  styl = {},
  cls = '',
}) {
  const stl = {
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? '0.5' : '1',
    ...(dict?.[variant] ?? {}),
  };
  let cl = `${style.btn} ${dictActive?.[variant]?.[active] ?? ''} ${cls ?? ''}`;
  if (loading) cl += ' ' + style.loading;
  return (
    <button
      className={cl}
      onClick={onClick}
      disabled={disabled}
      style={{ ...stl, ...styl }}
    >
      {label}
      {icon && <img width={`${iconSize}`} src={icon} />}
    </button>
  );
}

export default Button;

// Тип кнопки
const dict = {
  grow: {
    flexGrow: 1,
    padding: '24px 40px',
    width: '187px',
    height: '76px',
    fontWeight: 600,
  },
  // Обычная кнопка
  usual: {
    padding: '24px 40px',
    width: '187px',
    height: '76px',
    fontWeight: 600,
  },
  //   Кнопка авторежимы
  automode: {
    padding: '22px 88px',
    width: '256px',
    height: '75px',
    fontSize: '22px',
  },
  //   Кнопка секции
  sect: {
    padding: '14px 16px',
    width: '139.62px',
    height: '56px',
  },
  //   2х позиционный перключатель
  toggle2: {
    padding: '13.5px 0px',
    width: '50%',
    height: '47px',
    lineHeight: '20px',
    fontSize: '16px',
  },
  //   3х позиционный перключатель
  toggle3: {
    padding: '14px 0px',
    width: '191.5px',
    height: '47px',
    lineHeight: '20px',
    fontSize: '16px',
    flexGrow: '0',
    // backgroundColor: 'var(--c-white)',
  },
  sensor: {
    padding: '14px 16px',
    width: '100%',
    height: '56px',
  },
  sensor_more: {
    padding: '14px 16px',
    width: '100%',
    height: '56px',
  },
  trash: {
    padding: '16px',
    width: '56px',
    height: '56px',
  },
  idle_more: {
    // padding: '16px',
    width: '80px',
    height: '56px',
  },
};

const dictActive = {
  grow: { true: style.active, false: style.not_active },
  usual: { true: style.active, false: style.not_active },
  automode: { true: style.automode_active, false: style.automode_not_active },
  sect: { true: style.sect_active, false: style.sect_not_active },
  toggle2: { true: style.toggle2_active, false: style.toggle2_not_active },
  toggle3: { true: style.toggle2_active, false: style.toggle3_not_active },
  sensor: { true: style.sect_active, false: style.sect_not_active },
  sensor_more: {
    true: style.sensor_more_active,
    false: style.sensor_more_active,
  },
};
