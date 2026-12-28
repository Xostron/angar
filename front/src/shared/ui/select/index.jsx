import { useEffect, useState } from 'react';
import Modal from './modal';
import style from './style.module.css';

//Поле ввода
export default function Select({
  value,
  setValue,
  stl,
  icon,
  cls,
  list = [],
  disabled,
}) {
  const [val, setVal] = useState(value);

  useEffect(() => {
    setVal(value);
	setShow(false)
  }, [value]);

  const [show, setShow] = useState(false);

  let cl = [style.container, cls, disabled ? style.disabled : ''];
  cl = cl.join(' ');
  const img = icon && (
    <img width="36" src={`/icon/product/${val?.code ?? ''}.svg`} />
  );
  return (
    <div style={{ ...stl }} className={cl}>
      {img}
      <span className={style.text}>{val?.name ?? val?.title ?? ''}</span>
      <img
        onClick={toggleModal}
        className={style.arrow}
        src="/icon/indicator/chevronDown.svg"
        alt=""
      />
      <Modal
        value={value}
        setValue={(p) => {
          setVal(p);
          setValue(p);
        }}
        list={list}
        show={show}
        setShow={setShow}
      />
    </div>
  );

  function toggleModal(e) {
    setShow(!show);
  }
}
