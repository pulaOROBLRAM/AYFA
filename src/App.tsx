import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Capture } from './screens/Capture';
import { Clinic } from './screens/Clinic';
import { Privacy } from './screens/Privacy';
import { Report } from './screens/Report';
import { Routine } from './screens/Routine';
import { Welcome } from './screens/Welcome';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Block body on purpose: an effect must not return anything but a cleanup function.
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/scan" element={<Capture />} />
        <Route path="/report" element={<Report />} />
        <Route path="/routine" element={<Routine />} />
        <Route path="/clinic" element={<Clinic />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
