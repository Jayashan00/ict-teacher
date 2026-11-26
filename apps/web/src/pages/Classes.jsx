import ClassTree from '../components/ClassTree.jsx';
import { useSite } from '../lib.jsx';

export default function Classes() {
  const { t } = useSite();
  return (
    <section className="band">
      <div className="wrap">
        <div className="section-head"><div><h1>{t('classes.title')}</h1><p className="lede">{t('classes.lede')}</p></div></div>
        <ClassTree />
      </div>
    </section>
  );
}
