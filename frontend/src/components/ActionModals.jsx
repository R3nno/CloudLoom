import React from 'react';
import { Pipette, Trash2, X } from 'lucide-react';
import ColorPicker from './ColorPicker.jsx';

export default function ActionModals({
  showNewTagModal,
  setShowNewTagModal,
  handleCreateTag,
  newTagName,
  setNewTagName,
  newTagColor,
  setNewTagColor,
  renamingItem,
  setRenamingItem,
  handleRenameSubmit,
  renamingTag,
  setRenamingTag,
  renameTag,
  confirmDialog,
  setConfirmDialog,
  showNoteModal,
  setShowNoteModal,
  handleCreateNote,
  newNoteName,
  setNewNoteName,
  showLoomModal,
  setShowLoomModal,
  handleCreateLoom,
  newLoomName,
  setNewLoomName,
  newLoomDesc,
  setNewLoomDesc,
  newLoomColor,
  setNewLoomColor,
  editingLoom,
  setEditingLoom,
  handleUpdateLoom,
  showLoomColorPicker,
  setShowLoomColorPicker,
  handleDeleteLoom,
  showFolderModal,
  setShowFolderModal,
  handleCreateFolder,
  newFolderName,
  setNewFolderName,
}) {
  return (
    <>
      {/* Create Custom Tag Modal */}
      {showNewTagModal && (
        <div
          className="cl-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowNewTagModal(false);
          }}
        >
          <form className="cl-modal" style={{ maxWidth: 360 }} onSubmit={handleCreateTag}>
            <h3 style={{ margin: 0 }}>New Tag</h3>
            <input
              className="cl-input"
              autoFocus
              placeholder="e.g. Work, School, Clips"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              required
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--cl-text-muted)' }}>Color:</span>
              <label className="cl-color-picker-btn" style={{ background: newTagColor, borderColor: 'var(--cl-text)' }} title="Pick tag color">
                <Pipette size={13} color="#fff" />
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cl-btn" onClick={() => setShowNewTagModal(false)}>
                Cancel
              </button>
              <button type="submit" className="cl-btn cl-btn-primary">
                Create Tag
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename File / Folder Modal (Right-click -> Rename or F2) */}
      {renamingItem && (
        <div
          className="cl-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRenamingItem(null);
          }}
        >
          <form className="cl-modal" style={{ maxWidth: 380 }} onSubmit={handleRenameSubmit}>
            <h3 style={{ margin: 0 }}>Rename</h3>
            <input
              className="cl-input"
              autoFocus
              value={renamingItem.newName}
              onChange={(e) => setRenamingItem({ ...renamingItem, newName: e.target.value })}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cl-btn" onClick={() => setRenamingItem(null)}>
                Cancel
              </button>
              <button type="submit" className="cl-btn cl-btn-primary">
                Rename
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Tag Modal */}
      {renamingTag && (
        <div
          className="cl-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRenamingTag(null);
          }}
        >
          <form
            className="cl-modal"
            style={{ maxWidth: 360 }}
            onSubmit={(e) => {
              e.preventDefault();
              renameTag(renamingTag.id, renamingTag.label);
              setRenamingTag(null);
            }}
          >
            <h3 style={{ margin: 0 }}>Rename Tag</h3>
            <input
              className="cl-input"
              autoFocus
              value={renamingTag.label}
              onChange={(e) => setRenamingTag({ ...renamingTag, label: e.target.value })}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cl-btn" onClick={() => setRenamingTag(null)}>
                Cancel
              </button>
              <button type="submit" className="cl-btn cl-btn-primary">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Centered Confirm Dialog (always above Settings!) */}
      {confirmDialog && (
        <div className="cl-modal-backdrop" style={{ zIndex: 120 }} onClick={() => setConfirmDialog(null)}>
          <div className="cl-modal" style={{ maxWidth: 390 }} onClick={(e) => e.stopPropagation()}>
            <div className="cl-inspector-header">
              <h3 style={{ margin: 0 }}>{confirmDialog.title}</h3>
              <button className="cl-icon-btn" onClick={() => setConfirmDialog(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--cl-text-muted)', lineHeight: 1.55 }}>
              {confirmDialog.message}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button className="cl-btn" onClick={() => setConfirmDialog(null)}>
                Cancel
              </button>
              <button
                className="cl-btn"
                style={{ background: 'var(--cl-danger)', borderColor: 'var(--cl-danger)', color: '#fff' }}
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await fn();
                }}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Note Modal */}
      {showNoteModal && (
        <div className="cl-modal-backdrop" onClick={() => setShowNoteModal(false)}>
          <form
            className="cl-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateNote}
          >
            <h3>Create New Note</h3>
            <input
              className="cl-input"
              autoFocus
              placeholder="e.g. todo.md or meeting-notes"
              value={newNoteName}
              onChange={(e) => setNewNoteName(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cl-btn" onClick={() => setShowNoteModal(false)}>
                Cancel
              </button>
              <button type="submit" className="cl-btn cl-btn-primary">
                Create Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Loom Workspace Modal */}
      {showLoomModal && (
        <div className="cl-modal-backdrop" onClick={() => setShowLoomModal(false)}>
          <form
            className="cl-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateLoom}
          >
            <h3>Create a New Loom</h3>
            <input
              className="cl-input"
              autoFocus
              placeholder="Workspace name (e.g. Homelab, School)"
              value={newLoomName}
              onChange={(e) => setNewLoomName(e.target.value)}
              required
            />
            <input
              className="cl-input"
              placeholder="Short description (optional)"
              value={newLoomDesc}
              onChange={(e) => setNewLoomDesc(e.target.value)}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--cl-text-muted)' }}>Color:</span>
              <input
                type="color"
                value={newLoomColor}
                onChange={(e) => setNewLoomColor(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cl-btn" onClick={() => setShowLoomModal(false)}>
                Cancel
              </button>
              <button type="submit" className="cl-btn cl-btn-primary">
                Create Loom
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Loom Properties Modal */}
      {editingLoom && (
        <div className="cl-modal-backdrop" onClick={() => setEditingLoom(null)}>
          <form
            className="cl-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleUpdateLoom}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: editingLoom.color || 'var(--cl-accent)',
                  flexShrink: 0,
                }}
              />
              <h3 style={{ margin: 0 }}>Loom Properties</h3>
            </div>
            <label style={{ fontSize: '0.8rem', color: 'var(--cl-text-muted)' }}>
              Name
              <input
                className="cl-input"
                style={{ marginTop: 4 }}
                autoFocus
                value={editingLoom.name}
                onChange={(e) => setEditingLoom((l) => ({ ...l, name: e.target.value }))}
                required
              />
            </label>
            <label style={{ fontSize: '0.8rem', color: 'var(--cl-text-muted)' }}>
              Description
              <input
                className="cl-input"
                style={{ marginTop: 4 }}
                placeholder="Short description (optional)"
                value={editingLoom.description || ''}
                onChange={(e) => setEditingLoom((l) => ({ ...l, description: e.target.value }))}
              />
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>Color:</span>
              {['#3b82f6', '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#ef4444', '#a855f7'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setEditingLoom((l) => ({ ...l, color: c }))}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: c,
                    border: editingLoom.color === c ? '2px solid var(--cl-text)' : '2px solid transparent',
                    cursor: 'pointer',
                  }}
                />
              ))}
              <button
                type="button"
                title="Custom color"
                onClick={() => setShowLoomColorPicker((v) => !v)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'transparent',
                  border: '1.5px solid #ffffff',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <Pipette size={13} />
              </button>
            </div>
            {showLoomColorPicker && (
              <ColorPicker
                value={editingLoom.color || '#6366f1'}
                onChange={(hex) => setEditingLoom((l) => ({ ...l, color: hex }))}
              />
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <button
                type="button"
                className="cl-btn"
                style={{ color: 'var(--cl-danger)', borderColor: 'color-mix(in srgb, var(--cl-danger) 40%, transparent)' }}
                onClick={() => {
                  const target = editingLoom;
                  setEditingLoom(null);
                  handleDeleteLoom(target);
                }}
              >
                <Trash2 size={14} /> Delete Loom
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="cl-btn" onClick={() => setEditingLoom(null)}>
                  Cancel
                </button>
                <button type="submit" className="cl-btn cl-btn-primary">
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* New Folder Modal */}
      {showFolderModal && (
        <div className="cl-modal-backdrop" onClick={() => setShowFolderModal(false)}>
          <form
            className="cl-modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateFolder}
          >
            <h3>Create New Folder</h3>
            <input
              className="cl-input"
              autoFocus
              placeholder="e.g. Vacation Photos"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cl-btn" onClick={() => setShowFolderModal(false)}>
                Cancel
              </button>
              <button type="submit" className="cl-btn cl-btn-primary">
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
