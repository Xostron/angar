import Button from '@src/shared/ui/button/btn';
import style from './style.module.css';
import { useParams } from 'react-router-dom';
import { sReset } from '@src/shared/api/socket/emit';

const DescContainer = ({ children, stl }) => {
  const { buildingId } = useParams();
  return (
    <section className={style.container} style={stl}>
      <div className={style.content}>{children}</div>

      <div className={style.buttons}>
        <Button
          label="Сбросить"
          variant="usual"
          active={true}
          disabled={false}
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
