
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './Commponent/Header';
import Footer from './Commponent/Footer';
import Home from './Pages/GroupHome';
import Contact from './Commponent/Contact';
import OurStoryPage from './Pages/OurStoryPage';
import { businessPages } from './Pages/BusinessPage';
import ConstructionPage from './Pages/ConstructionPage';
import SportsPage from './Pages/SportsPage';
import PhotographyPage from './Pages/PhotographyPage';
import Seo from './Commponent/Seo';

const pageThemes = {
  '/construction': 'construction-app',
  '/sports-club-cycling': 'sports-app',
  '/photography': 'photo-app',
};

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const theme = pageThemes[pathname];

  return (
    <div className={`App${theme ? ` ${theme}` : ''}`}>
      <Seo pathname={pathname} />
      <Header />
      <ScrollToTop />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="/construction" element={<ConstructionPage business={businessPages.construction} />} />
          <Route path="/sports-club-cycling" element={<SportsPage business={businessPages.sports} />} />
          <Route path="/photography" element={<PhotographyPage business={businessPages.photography} />} />
          <Route path="/about" element={<OurStoryPage />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
