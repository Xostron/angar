import Button from '@src/shared/ui/button/btn';
import style from './style.module.css';
import { useParams } from 'react-router-dom';
import { sReset } from '@src/shared/api/socket/emit';
import useAuthStore from '@src/entities/store/auth';

const DescContainer = ({ children, stl }) => {
  const { buildingId } = useParams();
  const isAuth = useAuthStore((s) => s.isAuth);
  return (
    <section className={style.container} style={stl}>
      <div className={style.content}>{children}</div>

      <div className={style.buttons}>
        <Button
          label="Сбросить"
          variant="usual"
          active={true}
          disabled={!isAuth}
          onClick={onClick}
        />
      </div>
    </section>
  );
  function onClick() {
    sReset({ buildingId });
  }
};

export default DescContainer;
