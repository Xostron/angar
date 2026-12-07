import InputNum from '@src/shared/ui/input';
import style from './style.module.css';

export default function ItemSetting({ el, isAuth }) {
  // console.log(33, el);
  const { icon, name, list } = el;
  return (
    <div className={style.container}>
      <div className={style.name}>
        {icon && <img width="32" height="32" src={icon} alt="icon" />}
        <span>{name}</span>
      </div>
      <div className={style.list}>
        {!!el.list?.length &&
          el.list.map((elVal) => <Field isAuth={isAuth} el={elVal} />)}
      </div>
    </div>
  );
}

function Field({ el, isAuth, length = '1' }) {
  switch (el.field) {
    case 'input':
      return (
        <div className={style.field}>
          <span className={style.factory}>
            {el.value} {el?.unit ?? ''}
          </span>
          <InputNum
            data_size={length}
            size="notused"
            cls={style.inputStg}
            type={el.type}
            min={el.min}
            max={el.max}
            step={el.step}
            // value={10}
            // setValue={}
            placeholder={0}
            unit={el.unit}
            disabled={!isAuth}
          />
        </div>
      );
    case 'switch':
      return <></>;
    case 'choice':
      return <></>;
    default:
      return <></>;
  }
}
