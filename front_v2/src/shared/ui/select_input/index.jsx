import style from './style.module.css';
import { useEffect, useState, useRef } from 'react';
import Modal from './modal';
import Keyboard from '../keyboard';

//Поле ввода
export default function InputSelect({
  value,
  setValue,
  stl,
  placeholder,
  icon,
  sti,
  cls,
  title,
  onFocus,
  onClick,
  // { code: 'ключ', name: 'отображаемое имя' },
  list = [
    { code: 'emp', name: 'Сотрудник' },
    { code: 'admin', name: 'Админ' },
    // { code: 'root', name: 'Сервис' },
  ],
  type = 'text',
  keyboard = 'default',
  disabled = false,
  keyboardContainer,
  showInput = true,
}) {
  const [val, setVal] = useState(value);
  const [show, setShow] = useState(false);

  const [showKeyboard, setShowKeyboard] = useState(false);
  const inputRef = useRef(null);
  const keyboardInstanceRef = useRef(null); // Ref для экземпляра клавиатуры

  useEffect(() => {
    if (!showKeyboard) return;

    const handleClickOutside = (event) => {
      // Проверяем, что клик был не по input
      if (inputRef.current && inputRef.current.contains(event.target)) return;

      // Проверяем, что клик был не по клавиатуре (в т.ч. через портал)
      const clickedKeyboard = event.target.closest('.keyboard-wrapper');
      if (clickedKeyboard) return;
      // Закрываем клавиатуру
      setShowKeyboard(false);
    };

    // Небольшая задержка, чтобы не закрыть клавиатуру сразу после открытия
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 100);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showKeyboard]);

  //   Нужна ли клавиатура
  const needsKeyboard = keyboard !== undefined && keyboard !== false;

  // Обработчик клика по полю
  const handleInputClick = (e) => {
    if (needsKeyboard && !disabled) setShowKeyboard(true);
    if (onClick) onClick();
  };

  console.log(11, needsKeyboard, showKeyboard);
  // Защита от сброса курсора в конец текста
  useEffect(() => {
    if (val !== value) {
      setVal(value);
    }
  }, [value, val]);

  let cl = [style.inputContainer, cls];
  cl = cl.join(' ');

  return (
    <>
      <div style={{ ...stl }} className={cl}>
        {icon && <img src={icon} />}
        <input
          className={style.input}
          type="text"
          style={sti}
          placeholder={placeholder}
          value={val}
          onChange={onChange}
          onFocus={onFocus}
          onClick={handleInputClick}
          title={title}
        />
        <img
          onClick={toggleModal}
          className={style.arrow}
          src="/icon/indicator/chevronDown.svg"
          alt=""
        />
        <Modal
          value={value}
          setValue={setValue}
          list={list}
          show={show}
          setShow={setShow}
        />
      </div>
      {/* Клавиатура */}
      {needsKeyboard && showKeyboard && (
        <Keyboard
          type={keyboard}
          value={value}
          onChange={(v) => {
            onChange({ target: { value: v } });
          }}
          onClose={() => setShowKeyboard(false)}
          container={keyboardContainer}
          showInput={showInput}
          placeholder={placeholder}
          keyboardInstanceRef={keyboardInstanceRef}
        />
      )}
    </>
  );

  function onChange(e) {
    let v = e.target.value;
    setVal(v);
    setValue({ login: v, name: v });
  }
  function toggleModal(e) {
    setShow(!show);
  }
  // Фокус ввода
  function onFocused(e) {
    inputRef.current.focus();
    handleInputClick(e);
  }
}
