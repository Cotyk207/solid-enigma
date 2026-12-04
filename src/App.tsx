import { useCallback, useEffect, useMemo, useState } from 'react';
import SkyBackground from './components/SkyBackground';
import Snowfall from './components/Snowfall';
import Fireworks from './components/Fireworks';
import MusicPlayer from './components/MusicPlayer';
import Toaster from './components/Toaster';
import MainPage from './pages/MainPage';
import CardPage from './pages/CardPage';
import { decodeCard } from './lib/cardCodec';

function BrokenLink({ onHome }: { onHome: () => void }) {
  return (
    <div className="mx-auto flex min-h-[100svh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="text-7xl">⛄</div>
      <h1 className="mt-4 font-display text-4xl">
        <span className="text-gold">Ой, открытка растаяла!</span>
      </h1>
      <p className="mt-3 text-sky-100/75">
        Похоже, ссылка скопировалась не полностью. Попросите отправителя прислать её ещё раз — или создайте своё
        поздравление.
      </p>
      <button onClick={onHome} className="btn-gold mt-6 rounded-full px-7 py-3.5 font-black">
        ✨ Создать поздравление
      </button>
    </div>
  );
}

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const isCard = hash.startsWith('#c=');
  const card = useMemo(() => (isCard ? decodeCard(hash.slice(3)) : null), [hash, isCard]);

  const goHome = useCallback(() => {
    window.history.pushState(null, '', window.location.pathname + window.location.search);
    setHash('');
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <>
      <SkyBackground />
      <Snowfall />
      <div className="relative z-10">
        {isCard ? card ? <CardPage data={card} onCreateOwn={goHome} /> : <BrokenLink onHome={goHome} /> : <MainPage />}
      </div>
      <Fireworks />
      <MusicPlayer showHint={!isCard} />
      <Toaster />
    </>
  );
}
