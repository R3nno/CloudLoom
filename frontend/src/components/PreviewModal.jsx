import React, { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Film,
  Maximize2,
  Music,
  PictureInPicture2,
  X,
} from 'lucide-react';
import MediaPlayer from './MediaPlayer.jsx';

export default function PreviewModal({
  previewFile,
  setPreviewFile,
  previewText,
  setPreviewText,
  previewEditing,
  setPreviewEditing,
  previewSaving,
  previewError,
  handleSaveNote,
  activeMedia,
  setActiveMedia,
  effectiveFolder,
  getDownloadUrl,
  formatBytes,
  isImageFile,
  isPdfFile,
  isTextFile,
}) {
  const [closingPreview, setClosingPreview] = useState(false);
  const [closingMedia, setClosingMedia] = useState(false);

  function closePreviewSmooth() {
    if (closingPreview) return;
    setClosingPreview(true);
    setTimeout(() => {
      setPreviewFile(null);
      setClosingPreview(false);
    }, 175);
  }

  function closeMediaSmooth() {
    if (closingMedia) return;
    setClosingMedia(true);
    setTimeout(() => {
      setActiveMedia(null);
      setClosingMedia(false);
    }, 210);
  }

  useEffect(() => {
    function onCloseEvent() {
      if (previewFile) closePreviewSmooth();
      if (activeMedia?.mode === 'preview') closeMediaSmooth();
    }
    window.addEventListener('cl-close-preview', onCloseEvent);
    return () => window.removeEventListener('cl-close-preview', onCloseEvent);
  }, [previewFile, activeMedia, closingPreview, closingMedia]);

  return (
    <>
      {/* Rich Preview Lightbox Modal (Images, PDFs, Notes/Text) */}
      {previewFile && (
        <div
          className={`cl-modal-backdrop ${closingPreview ? 'closing' : ''}`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closePreviewSmooth();
          }}
        >
          <div
            className={`cl-preview-modal ${closingPreview ? 'closing' : ''}`}
            style={{
              '--ql-x': `${previewFile._origin?.x ?? 0}px`,
              '--ql-y': `${previewFile._origin?.y ?? 24}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cl-preview-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {previewFile.name}
                </strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--cl-text-muted)' }}>
                  {formatBytes(previewFile.size_bytes)}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {isTextFile(previewFile.name) && (
                  previewEditing ? (
                    <button
                      className="cl-btn cl-btn-primary"
                      style={{ padding: '7px 12px' }}
                      disabled={previewSaving}
                      onClick={handleSaveNote}
                    >
                      {previewSaving ? 'Saving...' : 'Save'}
                    </button>
                  ) : (
                    <button
                      className="cl-btn"
                      style={{ padding: '7px 12px' }}
                      onClick={() => setPreviewEditing(true)}
                    >
                      Edit
                    </button>
                  )
                )}
                <a
                  className="cl-btn cl-btn-primary"
                  style={{ textDecoration: 'none', padding: '7px 12px' }}
                  href={getDownloadUrl(previewFile.name, previewFile.folder ?? effectiveFolder)}
                  download={previewFile.name}
                >
                  <Download size={15} /> Download
                </a>
                <button className="cl-icon-btn" onClick={closePreviewSmooth}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="cl-preview-stage">
              {isImageFile(previewFile.name) ? (
                <img src={getDownloadUrl(previewFile.name, previewFile.folder ?? effectiveFolder, true)} alt={previewFile.name} />
              ) : isPdfFile(previewFile.name) ? (
                <iframe src={getDownloadUrl(previewFile.name, previewFile.folder ?? effectiveFolder)} title={previewFile.name} />
              ) : isTextFile(previewFile.name) ? (
                previewError ? (
                  <div className="cl-banner">{previewError}</div>
                ) : previewEditing ? (
                  <div className="cl-editor-wrap">
                    <div className="cl-editor-toolbar">
                      <button type="button" className="cl-editor-btn" onClick={() => setPreviewText((t) => `${t}# `)}>H1</button>
                      <button type="button" className="cl-editor-btn" onClick={() => setPreviewText((t) => `${t}## `)}>H2</button>
                      <button type="button" className="cl-editor-btn" onClick={() => setPreviewText((t) => `${t}**bold**`)}>B</button>
                      <button type="button" className="cl-editor-btn" style={{ fontStyle: 'italic' }} onClick={() => setPreviewText((t) => `${t}*italic*`)}>I</button>
                      <button type="button" className="cl-editor-btn" onClick={() => setPreviewText((t) => `${t}\n- `)}>• List</button>
                      <button type="button" className="cl-editor-btn" onClick={() => setPreviewText((t) => `${t}\`code\``)}>{'</>'}</button>
                    </div>
                    <textarea
                      className="cl-editor-area"
                      autoFocus
                      placeholder="Start writing..."
                      value={previewText}
                      onChange={(e) => setPreviewText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                          e.preventDefault();
                          handleSaveNote();
                        }
                      }}
                    />
                    <div className="cl-editor-footer">
                      <span>
                        {previewText.trim() ? previewText.trim().split(/\s+/).length : 0} words • {previewText.length} chars
                      </span>
                      <span>Ctrl+S to save</span>
                    </div>
                  </div>
                ) : (
                  <pre className="cl-preview-text">{previewText || '(Empty file)'}</pre>
                )
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--cl-text-muted)' }}>
                  <FileText size={48} style={{ marginBottom: 10 }} />
                  <div>No preview available for this file type.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Single Persistent Media Player (Preview <-> PiP with zero audio interruption!) */}
      {activeMedia && (
        <>
          {activeMedia.mode === 'preview' && (
            <div
              className={`cl-media-backdrop ${closingMedia ? 'closing' : ''}`}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeMediaSmooth();
              }}
            />
          )}
          <div
            className={`cl-media-shell ${activeMedia.mode} ${closingMedia ? 'closing' : ''}`}
            style={{
              '--ql-x': `${activeMedia.origin?.x ?? 0}px`,
              '--ql-y': `${activeMedia.origin?.y ?? 24}px`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: activeMedia.mode === 'pip' ? '8px 10px 8px 12px' : '12px 16px',
                borderBottom: '1px solid var(--cl-border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                {activeMedia.type === 'video' ? (
                  <Film size={15} style={{ flexShrink: 0, color: 'var(--cl-accent)' }} />
                ) : (
                  <Music size={15} style={{ flexShrink: 0, color: 'var(--cl-accent)' }} />
                )}
                <strong
                  style={{
                    fontSize: activeMedia.mode === 'pip' ? '0.8rem' : '0.92rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={activeMedia.file.name}
                >
                  {activeMedia.file.name}
                </strong>
                {activeMedia.mode === 'preview' && (
                  <span style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)', flexShrink: 0 }}>
                    {formatBytes(activeMedia.file.size_bytes)}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {activeMedia.mode === 'preview' ? (
                  <>
                    <button
                      className="cl-btn"
                      style={{ padding: '6px 11px' }}
                      title="Pop out to floating Mini Player"
                      onClick={() => setActiveMedia((m) => ({ ...m, mode: 'pip' }))}
                    >
                      <PictureInPicture2 size={14} /> Mini Player
                    </button>
                    <a
                      className="cl-btn cl-btn-primary"
                      style={{ textDecoration: 'none', padding: '6px 11px' }}
                      href={getDownloadUrl(activeMedia.file.name, activeMedia.folder)}
                      download={activeMedia.file.name}
                    >
                      <Download size={14} /> Download
                    </a>
                  </>
                ) : (
                  <button
                    className="cl-icon-btn"
                    style={{ width: 26, height: 26 }}
                    title="Expand to full preview"
                    onClick={() => setActiveMedia((m) => ({ ...m, mode: 'preview' }))}
                  >
                    <Maximize2 size={13} />
                  </button>
                )}
                <button
                  className="cl-icon-btn"
                  style={{ width: activeMedia.mode === 'pip' ? 26 : 32, height: activeMedia.mode === 'pip' ? 26 : 32 }}
                  title="Close player"
                  onClick={closeMediaSmooth}
                >
                  <X size={activeMedia.mode === 'pip' ? 14 : 17} />
                </button>
              </div>
            </div>
            <div
              style={{
                padding:
                  activeMedia.mode === 'pip'
                    ? activeMedia.type === 'video'
                      ? 0
                      : '10px 12px'
                    : activeMedia.type === 'video'
                      ? 12
                      : '36px 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 1,
                minHeight: activeMedia.mode === 'preview' && activeMedia.type === 'audio' ? 320 : undefined,
              }}
            >
              <MediaPlayer
                key={`${activeMedia.folder}/${activeMedia.file.name}`}
                type={activeMedia.type}
                title={activeMedia.file.name}
                src={getDownloadUrl(activeMedia.file.name, activeMedia.folder)}
                compact={activeMedia.mode === 'pip'}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
}
