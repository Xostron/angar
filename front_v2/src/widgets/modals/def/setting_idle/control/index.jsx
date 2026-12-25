import Button from '@src/shared/ui/button/btn';
import style from '../style.module.css';
import useAuthStore from '@src/entities/store/auth';

//Кнопки ОК и отмена
export default function Control({ cancel, ok }) {
  const isAuth = useAuthStore((s) => s.isAuth);
  return (
    <div className={style.control}>
      <Button
        active={false}
        label={'Отмена'}
        onClick={cancel}
        // disabled={!isAuth}
      />
      <Button
        label={'Записать'}
        onClick={(_) => {
          ok();
          cancel(null);
        }}
        disabled={!isAuth}
      />
    </div>
  );
}
