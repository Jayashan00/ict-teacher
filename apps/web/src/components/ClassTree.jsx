import { Link } from 'react-router-dom';
import { useSite } from '../lib.jsx';

// The two branches from the site plan: Ordinary Level (Grades 6 to 11) and
// Advanced Level (2028, 2029 and the one-year fast track).
export default function ClassTree() {
  const { site, t, tr } = useSite();
  const branch = (group) => site.programs.filter((p) => p.group === group);
  return (
    <div className="tree">
      <div className="branch">
        <h3>{t('ol')}</h3>
        <p>{t('ol.note')}</p>
        <div className="grades">
          {branch('ol').map((p) => (
            <Link key={p.id} to={`/classes/${p.id}`} className="grade">
              <b>{p.grade}</b><span>{tr(p.title)}</span><small>{t('lessons.count', p.lessons.length)}</small>
            </Link>
          ))}
        </div>
      </div>
      <div className="branch branch-al">
        <h3>{t('al')}</h3>
        <p>{t('al.note')}</p>
        <div className="batches">
          {branch('al').map((p) => (
            <Link key={p.id} to={`/classes/${p.id}`} className="batch">
              <span>{tr(p.title)}</span><small>{t('lessons.count', p.lessons.length)}</small>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
