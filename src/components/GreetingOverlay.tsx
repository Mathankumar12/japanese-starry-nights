import { FormEvent, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Pencil, Volume2, VolumeX, Eye, EyeOff, Check, Share2 } from 'lucide-react';
import { HoverInfo } from '../scene/types';

interface GreetingOverlayProps {
  name: string;
  replayKey: number;
  isMuted: boolean;
  hoverInfo: HoverInfo | null;
  onToggleMute: () => void;
  onReplay: () => void;
  onChangeName: (newName: string) => void;
}

export function GreetingOverlay({
  name,
  replayKey,
  isMuted,
  hoverInfo,
  onToggleMute,
  onReplay,
  onChangeName,
}: GreetingOverlayProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [hideGreeting, setHideGreeting] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyShareLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('name', name);
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard blocked
    }
  };

  const headline = `Hello, ${name}!`;
  const letters = Array.from(headline);

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (!cleaned) return;
    onChangeName(cleaned);
    setIsEditingName(false);
  };

  // Clamp floating hover tooltip within viewport edges
  const tooltipX = hoverInfo
    ? Math.min(Math.max(hoverInfo.x + 18, 16), window.innerWidth - 290)
    : 0;
  const tooltipY = hoverInfo
    ? Math.min(Math.max(hoverInfo.y - 20, 16), window.innerHeight - 140)
    : 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 'clamp(0.85rem, 2.5vw, 1.5rem)',
      }}
    >
      {/* Top Row: Compact Greeting in Top-Left Corner + Controls in Top-Right */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        {/* Top-Left Compact Personalized Greeting */}
        <AnimatePresence mode="wait">
          {!hideGreeting && (
            <motion.div
              key={`${replayKey}-${name}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="greeting-glass float-gentle"
              style={{
                pointerEvents: 'auto',
                maxWidth: '340px',
                padding: '0.85rem 1.15rem',
                borderRadius: '18px',
                textAlign: 'left',
              }}
            >
              <h1
                className="font-display"
                aria-label={headline}
                style={{
                  margin: 0,
                  fontSize: 'clamp(1.35rem, 2.4vw, 1.8rem)',
                  fontWeight: 600,
                  lineHeight: 1.15,
                  color: '#2c1c14',
                }}
              >
                {letters.map((char, idx) => (
                  <motion.span
                    key={`${idx}-${char}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.2 + idx * 0.04,
                      duration: 0.4,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ display: 'inline-block', whiteSpace: 'pre' }}
                  >
                    {char}
                  </motion.span>
                ))}
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + letters.length * 0.025, duration: 0.6 }}
                className="font-display"
                style={{
                  margin: '0.25rem 0 0.15rem',
                  fontSize: '1.02rem',
                  fontStyle: 'italic',
                  fontWeight: 500,
                  color: '#5f3e2c',
                }}
              >
                How are you doing today?
              </motion.p>

              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.05 + letters.length * 0.025, duration: 0.7 }}
                style={{
                  margin: 0,
                  fontSize: '0.78rem',
                  lineHeight: 1.45,
                  color: '#5c473a',
                }}
              >
                Hope your day is as beautiful as this little garden.
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top-Right Compact Action Controls */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.55 }}
          style={{
            pointerEvents: 'auto',
            marginLeft: 'auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="hud-pill"
              style={pillButtonStyle}
              title="Copy personalized share link for this name"
            >
              <Share2 size={13} />
              <span>{copied ? 'Link Copied!' : 'Share Link'}</span>
            </button>

            <button
              type="button"
              onClick={onReplay}
              className="hud-pill"
              style={pillButtonStyle}
              title="Replay greeting and rose bloom"
            >
              <RotateCcw size={13} />
              <span>Replay Greeting</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDraftName(name);
                setIsEditingName((prev) => !prev);
              }}
              className="hud-pill"
              style={pillButtonStyle}
              title="Change recipient name"
            >
              <Pencil size={13} />
              <span>Change Name</span>
            </button>

            <button
              type="button"
              onClick={() => setHideGreeting((prev) => !prev)}
              className="hud-pill"
              style={pillButtonStyle}
              title={hideGreeting ? 'Show greeting' : 'Hide greeting'}
            >
              {hideGreeting ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="hud-pill"
              style={pillButtonStyle}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              <span>{isMuted ? 'Muted' : 'Sound'}</span>
            </button>
          </div>

          <AnimatePresence>
            {isEditingName && (
              <motion.form
                onSubmit={handleSaveName}
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.22 }}
                className="greeting-glass"
                style={{
                  padding: '0.6rem',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  width: '285px',
                }}
              >
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Enter someone's name..."
                  maxLength={40}
                  autoFocus
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '0.45rem 0.7rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(154, 102, 68, 0.3)',
                    background: 'rgba(255, 255, 255, 0.88)',
                    fontSize: '0.85rem',
                    color: '#2d1e17',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    padding: '0.45rem 0.75rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#c85a32',
                    color: '#fffaf3',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Check size={13} />
                  <span>Update</span>
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Interactive Cursor Hover Card ("How they're doing & current condition") */}
      <AnimatePresence>
        {hoverInfo && (
          <motion.div
            key={hoverInfo.meta.id}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.16 }}
            className="greeting-glass"
            style={{
              position: 'fixed',
              left: tooltipX,
              top: tooltipY,
              width: '270px',
              padding: '0.75rem 0.9rem',
              borderRadius: '14px',
              pointerEvents: 'none',
              zIndex: 60,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                marginBottom: '0.25rem',
              }}
            >
              <span
                style={{
                  fontSize: '0.66rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontWeight: 700,
                  color: '#a3552d',
                }}
              >
                {hoverInfo.meta.tag}
              </span>
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '9999px',
                  background: '#4d9b58',
                  boxShadow: '0 0 8px rgba(77, 155, 88, 0.7)',
                }}
              />
            </div>

            <div
              className="font-display"
              style={{
                fontSize: '1.08rem',
                fontWeight: 600,
                color: '#2c1c14',
                lineHeight: 1.2,
              }}
            >
              {hoverInfo.meta.title}
            </div>

            <p
              style={{
                margin: '0.25rem 0 0.45rem',
                fontSize: '0.76rem',
                lineHeight: 1.4,
                color: '#4f3b2f',
              }}
            >
              {hoverInfo.meta.activity}
            </p>

            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                color: '#7c4c2f',
                paddingTop: '0.35rem',
                borderTop: '1px solid rgba(148, 102, 70, 0.18)',
              }}
            >
              {hoverInfo.meta.condition}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Atmospheric Condition Bar */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4, duration: 0.8 }}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div
          className="hud-pill"
          style={{
            padding: '0.4rem 0.85rem',
            borderRadius: '9999px',
            fontSize: '0.74rem',
            color: '#463226',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '9999px',
              background: '#e59238',
            }}
          />
          <span>Golden Autumn Afternoon • Gentle 6 km/h Breeze • Water Calm</span>
        </div>

        <div
          style={{
            fontSize: '0.74rem',
            color: '#fff9ef',
            textShadow: '0 1px 6px rgba(32, 18, 10, 0.65)',
            letterSpacing: '0.02em',
          }}
        >
          Hover objects to see how they’re doing • Drag to look • Click trees or pond
        </div>
      </motion.div>
    </div>
  );
}

const pillButtonStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.35rem',
  padding: '0.45rem 0.78rem',
  borderRadius: '9999px',
  cursor: 'pointer',
  fontSize: '0.76rem',
  fontWeight: 500,
  color: '#3a2920',
  fontFamily: 'inherit',
  transition: 'transform 0.2s ease, background 0.2s ease',
};
