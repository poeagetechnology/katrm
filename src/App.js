
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './Commponent/Header';
import Footer from './Commponent/Footer';
import Home from './Pages/GroupHome';
import Contact from './Commponent/Contact';
import About from './Pages/About';
import BusinessPage, { businessPages } from './Pages/BusinessPage';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <div className="App">
      <Header />
      <ScrollToTop />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="/construction" element={<BusinessPage business={businessPages.construction} />} />
          <Route path="/sports-club-cycling" element={<BusinessPage business={businessPages.sports} />} />
          <Route path="/photography" element={<BusinessPage business={businessPages.photography} />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
