import React, { useState } from 'react';
import { Copy, Download, ExternalLink, HardDrive, X } from 'lucide-react';
import { API_BASE } from '../api';

function detectOS() {
  const ua = (navigator.userAgent || '').toLowerCase();
  if (ua.includes('mac')) return 'macos';
  if (ua.includes('linux')) return 'linux';
  return 'windows';
}

export default function SyncModal({ syncLoom, onClose, onCopy }) {
  const [osTab, setOsTab] = useState(detectOS);
  if (!syncLoom) return null;

  const origin = API_BASE || window.location.origin;
  const parsed = new URL(origin);
  const encodedPath = `.looms/${encodeURIComponent(syncLoom.name)}`;
  const webdavUrl = `${origin}/webdav/${encodedPath}`;
  const davsUrl = webdavUrl.replace(/^https?:\/\//, parsed.protocol === 'https:' ? 'davs://' : 'dav://');
  const winUnc = `\\\\${parsed.hostname}${parsed.protocol === 'https:' ? '@SSL' : `@${parsed.port || 80}`}\\DavWWWRoot\\webdav\\.looms\\${syncLoom.name}`;

  function downloadScript(filename, content) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadWindowsBat() {
    const bat = [
      '@echo off',
      `echo Mounting CloudLoom workspace "${syncLoom.name}"...`,
      `net use * "${webdavUrl}" /persistent:yes`,
      'pause',
    ].join('\r\n');
    downloadScript(`Mount-${syncLoom.name}.bat`, bat);
  }

  function handleDownloadMacCommand() {
    const cmd = [
      '#!/bin/bash',
      `osascript -e 'mount volume "${webdavUrl}"'`,
    ].join('\n');
    downloadScript(`Mount-${syncLoom.name}.command`, cmd);
  }

  return (
    <div className="cl-modal-backdrop" onClick={onClose}>
      <div className="cl-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="cl-inspector-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <HardDrive size={17} style={{ color: syncLoom.color || 'var(--cl-accent)' }} />
            <h3 style={{ margin: 0 }}>Sync "{syncLoom.name}" (WebDAV)</h3>
          </div>
          <button className="cl-icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ fontSize: '0.84rem', color: 'var(--cl-text-muted)', lineHeight: 1.5 }}>
          Mount this Loom directly in your file manager and sign in with your CloudLoom username &amp; password.
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <input
            className="cl-input"
            readOnly
            value={webdavUrl}
            onFocus={(e) => e.target.select()}
          />
          <button
            type="button"
            className="cl-btn cl-btn-primary"
            style={{ flexShrink: 0 }}
            onClick={() => onCopy(webdavUrl)}
          >
            <Copy size={14} /> Copy
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { id: 'macos', label: 'macOS' },
            { id: 'windows', label: 'Windows' },
            { id: 'linux', label: 'Linux' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`cl-btn ${osTab === t.id ? 'cl-btn-primary' : ''}`}
              style={{ flex: 1, justifyContent: 'center', padding: '6px 10px', fontSize: '0.82rem' }}
              onClick={() => setOsTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {osTab === 'macos' && (
          <div className="cl-settings-card" style={{ gap: 10 }}>
            <div style={{ fontSize: '0.83rem', lineHeight: 1.55, color: 'var(--cl-text-muted)' }}>
              <strong style={{ color: 'var(--cl-text)' }}>In Finder:</strong> Press <code>Cmd + K</code>, paste the WebDAV URL above, click <strong>Connect</strong>, and sign in with your CloudLoom account.
            </div>
            <button type="button" className="cl-btn" onClick={handleDownloadMacCommand}>
              <Download size={14} /> Download 1-Click macOS Mount (.command)
            </button>
          </div>
        )}

        {osTab === 'windows' && (
          <div className="cl-settings-card" style={{ gap: 10 }}>
            <div style={{ fontSize: '0.83rem', lineHeight: 1.55, color: 'var(--cl-text-muted)' }}>
              <strong style={{ color: 'var(--cl-text)' }}>In File Explorer:</strong> Paste this UNC path into the address bar (or use <strong>Map Network Drive</strong> with HTTPS):
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input className="cl-input" readOnly value={winUnc} onFocus={(e) => e.target.select()} style={{ fontSize: '0.78rem' }} />
              <button type="button" className="cl-btn" onClick={() => onCopy(winUnc)}>
                <Copy size={14} />
              </button>
            </div>
            <button type="button" className="cl-btn" onClick={handleDownloadWindowsBat}>
              <Download size={14} /> Download 1-Click Windows Mount (.bat)
            </button>
          </div>
        )}

        {osTab === 'linux' && (
          <div className="cl-settings-card" style={{ gap: 10 }}>
            <div style={{ fontSize: '0.83rem', lineHeight: 1.55, color: 'var(--cl-text-muted)' }}>
              Open directly in GNOME Files, KDE Dolphin, or any WebDAV-capable file manager:
            </div>
            <a className="cl-btn cl-btn-primary" href={davsUrl} style={{ textDecoration: 'none', justifyContent: 'center' }}>
              <ExternalLink size={14} /> Open in File Manager ({parsed.protocol === 'https:' ? 'davs://' : 'dav://'})
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
