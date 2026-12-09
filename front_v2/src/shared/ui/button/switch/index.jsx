import style from './style.module.css';

//Компонент свитч для переключения ВКЛ/Выкл
function Switch({ value, setValue, disabled = false }) {
  return (
    <label className={`${style.switch} ${disabled ? style.disabled : ''}`}>
      <input
        className={style.input}
        type="checkbox"
        checked={!!value}
        onChange={setValue}
        disabled={disabled}
      />
      <span className={style.slider} />
    </label>
  );
}

export default Switch;
