import { Suspense } from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import Layout from './components/Layout';
import Lobby from './pages/Lobby';
import Certificate from './pages/Certificate';
import HallOfFame from './pages/HallOfFame';
import NotFound from './pages/NotFound';
import { EXHIBITS } from './data/exhibits';
import { EXHIBIT_COMPONENTS } from './exhibits';

function ExhibitRoute() {
  const { slug } = useParams();
  const exhibit = EXHIBITS.find((e) => e.slug === slug);
  if (!exhibit) return <NotFound />;
  const Component = EXHIBIT_COMPONENTS[exhibit.id];
  return (
    <Suspense fallback={<div className="container loading">Unlocking the gallery&hellip;</div>}>
      <Component exhibit={exhibit} key={exhibit.id} />
    </Suspense>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Lobby />} />
        <Route path="exhibit/:slug" element={<ExhibitRoute />} />
        <Route path="certificate" element={<Certificate />} />
        <Route path="hall-of-fame" element={<HallOfFame />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
