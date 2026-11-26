import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Classes from './pages/Classes.jsx';
import Program from './pages/Program.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import Admin from './pages/Admin.jsx';
import { auth, useSite } from './lib.jsx';

const Guard = ({ children }) => (auth.token ? children : <Navigate to="/admin/login" replace />);

function NotFound() {
  const { t } = useSite();
  return <section className="band"><div className="wrap"><h1>{t('notfound')}</h1></div></section>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="classes" element={<Classes />} />
        <Route path="classes/:id" element={<Program />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="admin/login" element={<AdminLogin />} />
        <Route path="admin" element={<Guard><Admin /></Guard>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
