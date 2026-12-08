import { FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Volume2, VolumeX } from 'lucide-react';

interface GreetingIntroProps {
  name: string;
  onNameChange: (value: string) => void;
  onSubmit: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export function GreetingIntro({
  name,
  onNameChange,
  onSubmit,
  isMuted,
  onToggleMute,
}: GreetingIntroProps) {
  const trimmed = name.trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    onSubmit();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, transition: { duration: 0.75, ease: 'easeInOut' } }}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      }}
    >
      {/* Top-right sound toggle */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? 'Unmute garden ambience' : 'Mute garden ambience'}
        className="hud-pill"
        style={{
          position: 'absolute',
          top: '1.25rem',
          right: '1.25rem',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.55rem 0.9rem',
          borderRadius: '9999px',
          cursor: 'pointer',
          fontSize: '0.82rem',
          fontWeight: 500,
          color: '#3f2e24',
        }}
      >
        {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        <span>{isMuted ? 'Sound Off' : 'Ambience'}</span>
      </button>

      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="greeting-glass"
        style={{
          width: '100%',
          maxWidth: '470px',
          borderRadius: '28px',
          padding: 'clamp(2rem, 5vw, 3rem) clamp(1.5rem, 5vw, 2.75rem)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            fontSize: '0.75rem',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: '#9a5833',
            marginBottom: '0.85rem',
            fontWeight: 600,
          }}
        >
          <Sparkles size={13} />
          <span>Autumn Postcard from Japan</span>
        </div>

        <h1
          className="font-display"
          style={{
            margin: 0,
            fontSize: 'clamp(2rem, 5vw, 2.75rem)',
            fontWeight: 600,
            lineHeight: 1.12,
            color: '#2d1e17',
          }}
        >
          A Little Moment of Peace
        </h1>

        <p
          style={{
            margin: '0.85rem 0 1.85rem',
            fontSize: '0.98rem',
            lineHeight: 1.6,
            color: '#5f493c',
          }}
        >
          Someone special deserves a beautiful moment.
        </p>

        <div style={{ position: 'relative' }}>
          <input
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Enter someone's name..."
            maxLength={40}
            autoFocus
            aria-label="Recipient name"
            style={{
              width: '100%',
              padding: '0.95rem 1.2rem',
              borderRadius: '16px',
              border: '1px solid rgba(154, 102, 68, 0.28)',
              background: 'rgba(255, 255, 255, 0.78)',
              fontSize: '1rem',
              color: '#2d1e17',
              outline: 'none',
              textAlign: 'center',
              fontFamily: 'inherit',
              boxShadow: 'inset 0 2px 6px rgba(80, 48, 24, 0.05)',
              transition: 'border-color 0.25s ease, box-shadow 0.25s ease',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = '#c97a40';
              e.currentTarget.style.boxShadow = '0 0 0 4px rgba(217, 119, 36, 0.14)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'rgba(154, 102, 68, 0.28)';
              e.currentTarget.style.boxShadow = 'inset 0 2px 6px rgba(80, 48, 24, 0.05)';
            }}
          />
        </div>

        <AnimatePresence>
          {trimmed.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: 8, height: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              style={{ overflow: 'hidden' }}
            >
              <button
                type="submit"
                style={{
                  marginTop: '1.15rem',
                  width: '100%',
                  padding: '0.95rem 1.5rem',
                  borderRadius: '16px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #c85a32 0%, #df8335 100%)',
                  color: '#fffaf3',
                  fontSize: '0.98rem',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                  cursor: 'pointer',
                  boxShadow: '0 12px 26px rgba(186, 81, 36, 0.28)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 15px 30px rgba(186, 81, 36, 0.34)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 12px 26px rgba(186, 81, 36, 0.28)';
                }}
              >
                Create Your Greeting
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.form>
    </motion.div>
  );
}
