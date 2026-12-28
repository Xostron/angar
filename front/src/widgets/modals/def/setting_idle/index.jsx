import style from './style.module.css';
import Field from './field';
import Control from './control';

export default function SettingIdleModal(props) {
  const { data, closeModal, refDialog } = props;
//   console.log(111, props.data);
  // Фон модалки
  //   if (refDialog?.current)
  // refDialog.current.style.backgroundColor = 'var(--c-grey-lighter)';

  return (
    <div className={style.entry}>
      <span className={style.title}>{data.title} </span>
      <Field data={data} />
      <Control cancel={closeModal} ok={data.sendSettingAu} />
    </div>
  );
}
