import style from './style.module.css';

const Sidebar = ({ children, type = 'left' }) => {
  let cls = style.sidebar;
  if (type == 'right') cls = `${cls} ${style.right}`;
  return <aside className={cls}>{children}</aside>;
};

export default Sidebar;
