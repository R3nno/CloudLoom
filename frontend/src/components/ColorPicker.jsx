import React, { useState } from 'react';
import { Pipette } from 'lucide-react';

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

export default function ColorPicker({ value, onChange }) {
  const [hue, setHue] = useState(217);
  const [sat, setSat] = useState(91);
  const [light, setLight] = useState(60);

  function updateColor(newH, newS, newL) {
    setHue(newH);
    setSat(newS);
    setLight(newL);
    onChange(hslToHex(newH, newS, newL));
  }

  async function pickFromScreen() {
    if (!window.EyeDropper) return;
    try {
      const result = await new window.EyeDropper().open();
      if (result?.sRGBHex) onChange(result.sRGBHex);
    } catch {
      // User cancelled eyedropper
    }
  }

  return (
    <div className="cl-color-popover" onClick={(e) => e.stopPropagation()}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: value || '#3b82f6',
            flexShrink: 0,
            border: '1.5px solid var(--cl-border)',
          }}
        />
        <input
          className="cl-input"
          style={{ padding: '6px 10px', fontSize: '0.84rem', fontFamily: 'monospace' }}
          value={value || '#3b82f6'}
          onChange={(e) => onChange(e.target.value)}
        />
        {typeof window !== 'undefined' && 'EyeDropper' in window && (
          <button
            type="button"
            className="cl-icon-btn"
            style={{ border: '1px solid var(--cl-border)', flexShrink: 0 }}
            title="Pick color from anywhere on screen"
            onClick={pickFromScreen}
          >
            <Pipette size={15} />
          </button>
        )}
      </div>

      <div className="cl-slider-group">
        <span>Hue</span>
        <input
          type="range"
          min="0"
          max="360"
          value={hue}
          className="cl-hue-slider"
          onChange={(e) => updateColor(Number(e.target.value), sat, light)}
        />
      </div>

      <div className="cl-slider-group">
        <span>Saturation</span>
        <input
          type="range"
          min="0"
          max="100"
          value={sat}
          className="cl-range-slider"
          style={{
            background: `linear-gradient(to right, hsl(${hue}, 0%, ${light}%), hsl(${hue}, 100%, ${light}%))`,
          }}
          onChange={(e) => updateColor(hue, Number(e.target.value), light)}
        />
      </div>

      <div className="cl-slider-group">
        <span>Lightness</span>
        <input
          type="range"
          min="15"
          max="85"
          value={light}
          className="cl-range-slider"
          style={{
            background: `linear-gradient(to right, hsl(${hue}, ${sat}%, 15%), hsl(${hue}, ${sat}%, 50%), hsl(${hue}, ${sat}%, 85%))`,
          }}
          onChange={(e) => updateColor(hue, sat, Number(e.target.value))}
        />
      </div>
    </div>
  );
}
