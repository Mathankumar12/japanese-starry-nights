import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Garden3DScene } from './components/Garden3DScene';
import { GreetingIntro } from './components/GreetingIntro';
import { GreetingOverlay } from './components/GreetingOverlay';
import { gardenAudio } from './audio/gardenAudio';
import { HoverInfo } from './scene/types';

export default function App() {
  const [nameInput, setNameInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('name') || params.get('to') || '').slice(0, 40);
  });
  const [activeName, setActiveName] = useState('');
  const [started, setStarted] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  useEffect(() => {
    return () => {
      gardenAudio.dispose();
    };
  }, []);

  const syncShareUrl = (name: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('name', name);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore if restricted
    }
  };

  const handleStartGreeting = () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setActiveName(trimmed);
    setStarted(true);
    setReplayKey((k) => k + 1);
    syncShareUrl(trimmed);

    // Start ambient soundscape strictly after user gesture
    gardenAudio.start();
    gardenAudio.setMuted(isMuted);
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      gardenAudio.start();
    }
    gardenAudio.setMuted(nextMuted);
  };

  const handleReplay = () => {
    setReplayKey((k) => k + 1);
  };

  const handleChangeName = (newName: string) => {
    setNameInput(newName);
    setActiveName(newName);
    setReplayKey((k) => k + 1);
    syncShareUrl(newName);
  };

  return (
    <main style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <Garden3DScene
        started={started}
        replayKey={replayKey}
        onHoverChange={setHoverInfo}
      />

      <AnimatePresence mode="wait">
        {!started ? (
          <GreetingIntro
            key="intro"
            name={nameInput}
            onNameChange={setNameInput}
            onSubmit={handleStartGreeting}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
          />
        ) : (
          <GreetingOverlay
            key="overlay"
            name={activeName}
            replayKey={replayKey}
            isMuted={isMuted}
            hoverInfo={hoverInfo}
            onToggleMute={handleToggleMute}
            onReplay={handleReplay}
            onChangeName={handleChangeName}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
