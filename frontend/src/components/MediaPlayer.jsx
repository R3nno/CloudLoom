import React, { useEffect, useRef, useState } from 'react';
import { Maximize, Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function MediaPlayer({
  src,
  type = 'audio',
  title = '',
  startTime = 0,
  compact = false,
  mediaRef: externalRef,
}) {
  const internalRef = useRef(null);
  const containerRef = useRef(null);
  const elRef = externalRef || internalRef;

  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted;
  }, [volume, muted, elRef]);

  function togglePlay() {
    const el = elRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }

  function handleSeek(e) {
    const next = Number(e.target.value);
    if (elRef.current) elRef.current.currentTime = next;
    setCurrentTime(next);
  }

  function handleFullscreen() {
    const target = containerRef.current || elRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    }
  }

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const sliderBg = `linear-gradient(to right, var(--cl-accent) ${pct}%, rgba(255,255,255,0.18) ${pct}%)`;

  const commonMediaProps = {
    ref: elRef,
    src,
    autoPlay: true,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onTimeUpdate: (e) => setCurrentTime(e.currentTarget.currentTime),
    onLoadedMetadata: (e) => {
      setDuration(e.currentTarget.duration || 0);
      if (startTime > 0) {
        e.currentTarget.currentTime = startTime;
        setCurrentTime(startTime);
      }
    },
  };

  if (type === 'audio') {
    return (
      <div
        className="cl-media-audio"
        style={{
          width: '100%',
          maxWidth: compact ? '100%' : 480,
          padding: compact ? '2px 0' : '24px 24px 20px',
          borderRadius: compact ? 0 : 18,
          background: compact ? 'transparent' : 'var(--cl-surface-2, rgba(255,255,255,0.04))',
          border: compact ? 'none' : '1px solid var(--cl-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: compact ? 8 : 16,
        }}
      >
        <audio {...commonMediaProps} />
        {!compact && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 84,
                height: 84,
                borderRadius: 20,
                background: 'color-mix(in srgb, var(--cl-accent) 16%, transparent)',
                border: '1px solid color-mix(in srgb, var(--cl-accent) 35%, transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--cl-accent)',
                boxShadow: '0 10px 28px color-mix(in srgb, var(--cl-accent) 20%, transparent)',
              }}
            >
              <Music size={36} />
            </div>
            {title && (
              <div
                style={{
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  textAlign: 'center',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={title}
              >
                {title}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={togglePlay}
            style={{
              width: compact ? 30 : 38,
              height: compact ? 30 : 38,
              borderRadius: '50%',
              border: 'none',
              background: 'var(--cl-accent)',
              color: 'var(--cl-accent-text, #fff)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
            title={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause size={compact ? 14 : 17} fill="currentColor" /> : <Play size={compact ? 14 : 17} fill="currentColor" style={{ marginLeft: 2 }} />}
          </button>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="cl-media-range"
              style={{ width: '100%', background: sliderBg }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--cl-text-muted)' }}>
              <span>{fmtTime(currentTime)}</span>
              <span>{fmtTime(duration)}</span>
            </div>
          </div>

          <button
            type="button"
            className="cl-icon-btn"
            style={{ width: 28, height: 28, flexShrink: 0 }}
            onClick={() => setMuted((m) => !m)}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          {!compact && (
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (v > 0 && muted) setMuted(false);
              }}
              className="cl-media-range"
              style={{
                width: 68,
                background: `linear-gradient(to right, var(--cl-accent) ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.18) ${(muted ? 0 : volume) * 100}%)`,
              }}
            />
          )}
        </div>
      </div>
    );
  }

  // Video player
  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: compact ? 'auto' : '100%',
        maxHeight: compact ? 220 : '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#000',
        borderRadius: compact ? 0 : 12,
        overflow: 'hidden',
      }}
    >
      <video
        {...commonMediaProps}
        onClick={togglePlay}
        style={{
          width: '100%',
          height: compact ? 'auto' : '100%',
          maxHeight: compact ? 220 : '75vh',
          objectFit: 'contain',
          display: 'block',
          cursor: 'pointer',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: compact ? '16px 8px 6px' : '24px 14px 10px',
          background: 'linear-gradient(to top, rgba(0,0,0,0.82), transparent)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={currentTime}
          onChange={handleSeek}
          className="cl-media-range"
          style={{ width: '100%', background: sliderBg }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, color: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={togglePlay}
              style={{
                background: 'none',
                border: 'none',
                color: '#fff',
                cursor: 'pointer',
                display: 'inline-flex',
                padding: 2,
              }}
              title={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
            </button>
            <span style={{ fontSize: '0.74rem', opacity: 0.9 }}>
              {fmtTime(currentTime)} / {fmtTime(duration)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'inline-flex', padding: 2 }}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            {!compact && (
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && muted) setMuted(false);
                }}
                className="cl-media-range"
                style={{
                  width: 64,
                  background: `linear-gradient(to right, var(--cl-accent) ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.25) ${(muted ? 0 : volume) * 100}%)`,
                }}
              />
            )}
            <button
              type="button"
              onClick={handleFullscreen}
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'inline-flex', padding: 2 }}
              title="Fullscreen"
            >
              <Maximize size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
