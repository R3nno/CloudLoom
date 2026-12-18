import React, { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';

export default function ToastItem({ toast, onDismiss }) {
  const [leaving, setLeaving] = useState(false);
  const [hovered, setHovered] = useState(false);
  const timerRef = useRef(null);

  function triggerClose() {
    if (leaving) return;
    clearTimeout(timerRef.current);
    setLeaving(true);
    setTimeout(() => onDismiss(toast.id), 200);
  }

  useEffect(() => {
    if (hovered || leaving) {
      clearTimeout(timerRef.current);
      return;
    }
    timerRef.current = setTimeout(triggerClose, 3000);
    return () => clearTimeout(timerRef.current);
  }, [hovered, leaving]);

  return (
    <div
      className={`cl-toast ${leaving ? 'leaving' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={triggerClose}
      title="Click to dismiss"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
        <Check size={15} style={{ color: 'var(--cl-accent)', flexShrink: 0 }} />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {toast.message}
        </span>
      </div>
      <button
        type="button"
        className="cl-icon-btn"
        style={{ width: 22, height: 22, flexShrink: 0, opacity: 0.7 }}
        onClick={(e) => {
          e.stopPropagation();
          triggerClose();
        }}
        aria-label="Dismiss notification"
      >
        <X size={13} />
      </button>
      <div className="cl-toast-bar" />
    </div>
  );
}
