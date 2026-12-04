import style from './style.module.css';

export default function ItemSetting({ el }) {
//   console.log(22, el);
  return (
    <div className={style.item}>
      <img src={`/icon/setting/spv.svg`} alt="icon" />
      <span></span>
      <div>
        <span></span>
        <Field />
      </div>
    </div>
  );
}

function Field({ data }) {
  switch (data) {
    case 'input':
      return <></>;

    default:
      return <></>;
  }
}
