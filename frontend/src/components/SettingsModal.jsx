import React, { useState } from 'react';
import {
  Code2,
  Info,
  Lock,
  Palette,
  PanelLeft,
  Pin,
  Pipette,
  Settings,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import ColorPicker from './ColorPicker.jsx';
import { changePassword, updateUser } from '../api';

export default function SettingsModal({
  showSettings,
  setShowSettings,
  settingsTab,
  setSettingsTab,
  user,
  theme,
  setTheme,
  accent,
  setAccent,
  showColorPicker,
  setShowColorPicker,
  blurEnabled,
  setBlurEnabled,
  animationsEnabled,
  setAnimationsEnabled,
  toastPosition,
  setToastPosition,
  onTestToast,
  themeSavedMsg,
  handleRevertTheme,
  handleSaveThemeToServer,
  sidebarConfig,
  updateSidebarConfig,
  handlePinFolder,
  pinFolder,
  setPinFolder,
  pinLabel,
  setPinLabel,
  handleUnpinFolder,
  looms,
  handleDeleteLoom,
  customCss,
  setCustomCss,
  usersError,
  handleCreateUser,
  newUserName,
  setNewUserName,
  newUserPass,
  setNewUserPass,
  newUserAdmin,
  setNewUserAdmin,
  usersList,
  handleDeleteUser,
}) {
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');
  const [editingUser, setEditingUser] = useState(null); // { id, username, is_admin, quota_gb, new_password }
  const [userSaveErr, setUserSaveErr] = useState('');

  async function handleSaveUserProps(e) {
    e.preventDefault();
    if (!editingUser) return;
    setUserSaveErr('');
    try {
      await updateUser(editingUser.id, {
        quota_gb: Number(editingUser.quota_gb) || 0,
        is_admin: !!editingUser.is_admin,
        new_password: editingUser.new_password || '',
      });
      if (onTestToast) onTestToast(`Updated ${editingUser.username}!`);
      setEditingUser(null);
      window.dispatchEvent(new Event('cl-refresh-users'));
    } catch (err) {
      setUserSaveErr(err.message);
    }
  }

  async function handlePassSubmit(e) {
    e.preventDefault();
    setPassErr('');
    setPassMsg('');
    try {
      await changePassword(curPass, newPass);
      setCurPass('');
      setNewPass('');
      setPassMsg('Password updated!');
      if (onTestToast) onTestToast('Password updated!');
    } catch (err) {
      setPassErr(err.message);
    }
  }

  if (!showSettings) return null;

  return (
    <div
      className="cl-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setShowSettings(false);
      }}
    >
      <div className="cl-settings-modal" onClick={(e) => e.stopPropagation()}>
        <aside className="cl-settings-nav">
          <div style={{ fontWeight: 700, fontSize: '1rem', padding: '4px 10px 12px' }}>
            Settings
          </div>
          <button
            className={`cl-nav-item ${settingsTab === 'appearance' ? 'active' : ''}`}
            onClick={() => setSettingsTab('appearance')}
          >
            <Palette size={16} /> Appearance
          </button>
          <button
            className={`cl-nav-item ${settingsTab === 'sidebar' ? 'active' : ''}`}
            onClick={() => setSettingsTab('sidebar')}
          >
            <PanelLeft size={16} /> Sidebar
          </button>
          <button
            className={`cl-nav-item ${settingsTab === 'css' ? 'active' : ''}`}
            onClick={() => setSettingsTab('css')}
          >
            <Code2 size={16} /> Custom CSS
          </button>
          {user.is_admin && (
            <button
              className={`cl-nav-item ${settingsTab === 'users' ? 'active' : ''}`}
              onClick={() => setSettingsTab('users')}
            >
              <Users size={16} /> Users
            </button>
          )}
          <button
            className={`cl-nav-item ${settingsTab === 'about' ? 'active' : ''}`}
            onClick={() => setSettingsTab('about')}
          >
            <Info size={16} /> About
          </button>
        </aside>

        <section className="cl-settings-body">
          <div className="cl-inspector-header">
            <h3 style={{ margin: 0, textTransform: 'capitalize' }}>
              {settingsTab === 'css' ? 'Custom CSS' : settingsTab}
            </h3>
            <button className="cl-icon-btn" onClick={() => setShowSettings(false)}>
              <X size={16} />
            </button>
          </div>

          {settingsTab === 'appearance' && (
            <>
              <div className="cl-settings-card">
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Theme Preset</div>
                <div className="cl-preset-row">
                  {[
                    { id: 'light', label: 'Daylight' },
                    { id: 'cloud-pink', label: 'Rose Cloud' },
                    { id: 'dark', label: 'Midnight' },
                    { id: 'storm-grey', label: 'Overcast' },
                    { id: 'oled-dark', label: 'Eclipse' },
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      className={`cl-btn ${theme === preset.id ? 'cl-btn-primary' : ''}`}
                      onClick={() => {
                        setTheme(preset.id);
                        setAccent('');
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cl-settings-card">
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Accent Color</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {['#3b82f6', '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#ef4444', '#a855f7'].map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      title={swatch}
                      onClick={() => setAccent(swatch)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        border: accent === swatch ? '2.5px solid var(--cl-text)' : '2px solid transparent',
                        background: swatch,
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                  <button
                    type="button"
                    className="cl-color-picker-btn"
                    title="Custom color picker"
                    onClick={() => setShowColorPicker((v) => !v)}
                  >
                    <Pipette size={14} />
                  </button>
                  {accent && (
                    <button className="cl-btn" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => setAccent('')}>
                      Reset
                    </button>
                  )}
                </div>
                {showColorPicker && (
                  <ColorPicker value={accent || '#3b82f6'} onChange={(hex) => setAccent(hex)} />
                )}
              </div>

              <div className="cl-settings-card" style={{ gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Backdrop Blur</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)' }}>
                      Frosted glass effect on menus & modals
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`cl-switch ${blurEnabled ? 'on' : ''}`}
                    onClick={() => setBlurEnabled((v) => !v)}
                    aria-label="Toggle Backdrop Blur"
                  >
                    <span>I</span>
                    <span>O</span>
                    <span className="cl-switch-thumb" />
                  </button>
                </div>

                <div style={{ height: 1, background: 'var(--cl-border)' }} />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Animations</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)' }}>
                      Smooth transitions, popovers & roll effects
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`cl-switch ${animationsEnabled ? 'on' : ''}`}
                    onClick={() => setAnimationsEnabled((v) => !v)}
                    aria-label="Toggle Animations"
                  >
                    <span>I</span>
                    <span>O</span>
                    <span className="cl-switch-thumb" />
                  </button>
                </div>

                <div style={{ height: 1, background: 'var(--cl-border)' }} />

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Notification Position</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)' }}>
                      Click any spot on the screen (automatically avoids PiP)
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <div
                      style={{
                        width: 156,
                        height: 92,
                        borderRadius: 10,
                        border: '2px solid var(--cl-border)',
                        background: 'var(--cl-bg)',
                        padding: 6,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gridTemplateRows: 'repeat(2, 1fr)',
                        gap: 5,
                        boxShadow: 'inset 0 0 12px rgba(0,0,0,0.35)',
                      }}
                    >
                      {[
                        { id: 'top-left', label: 'Top Left' },
                        { id: 'top-center', label: 'Top Center' },
                        { id: 'top-right', label: 'Top Right' },
                        { id: 'bottom-left', label: 'Bottom Left' },
                        { id: 'bottom-center', label: 'Bottom Center' },
                        { id: 'bottom-right', label: 'Bottom Right' },
                      ].map((pos) => {
                        const active = toastPosition === pos.id;
                        return (
                          <button
                            key={pos.id}
                            type="button"
                            title={pos.label}
                            onClick={() => {
                              setToastPosition(pos.id);
                              if (onTestToast) onTestToast(`Notifications: ${pos.label}`);
                            }}
                            style={{
                              borderRadius: 6,
                              border: active ? '1.5px solid var(--cl-accent)' : '1px dashed var(--cl-border)',
                              background: active ? 'color-mix(in srgb, var(--cl-accent) 28%, transparent)' : 'transparent',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: pos.id.startsWith('top') ? 'flex-start' : 'flex-end',
                              justifyContent: pos.id.endsWith('left') ? 'flex-start' : pos.id.endsWith('right') ? 'flex-end' : 'center',
                              padding: 4,
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <span
                              style={{
                                width: active ? 22 : 12,
                                height: 5,
                                borderRadius: 3,
                                background: active ? 'var(--cl-accent)' : 'var(--cl-border)',
                                transition: 'all 0.15s ease',
                              }}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ width: 34, height: 4, borderRadius: 2, background: 'var(--cl-border)' }} />
                  </div>
                </div>
              </div>

              {user.is_admin && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>
                    {themeSavedMsg || 'Applies across all devices'}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="cl-btn" onClick={handleRevertTheme}>
                      Revert
                    </button>
                    <button className="cl-btn cl-btn-primary" onClick={handleSaveThemeToServer}>
                      Save
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {settingsTab === 'sidebar' && (
            <>
              <div className="cl-settings-card" style={{ gap: 10 }}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Visible Sections</div>
                {[
                  { key: 'photos', label: 'Photos' },
                  { key: 'videos', label: 'Videos' },
                  { key: 'music', label: 'Music' },
                  { key: 'docs', label: 'Documents' },
                  { key: 'shared', label: 'Shared with me' },
                  { key: 'looms', label: 'Looms (Workspaces)' },
                ].map((row) => (
                  <div key={row.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.86rem' }}>{row.label}</span>
                    <button
                      type="button"
                      className={`cl-switch ${sidebarConfig[row.key] ? 'on' : ''}`}
                      onClick={() => updateSidebarConfig({ [row.key]: !sidebarConfig[row.key] })}
                    >
                      <span>I</span>
                      <span>O</span>
                      <span className="cl-switch-thumb" />
                    </button>
                  </div>
                ))}
              </div>

              <form className="cl-settings-card" onSubmit={handlePinFolder}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Pin size={15} /> Pin / Mount Folder to Sidebar
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    className="cl-input"
                    placeholder="Folder path (e.g. ISOs)"
                    value={pinFolder}
                    onChange={(e) => setPinFolder(e.target.value)}
                    required
                  />
                  <input
                    className="cl-input"
                    placeholder="Label (optional)"
                    value={pinLabel}
                    onChange={(e) => setPinLabel(e.target.value)}
                  />
                </div>
                <button type="submit" className="cl-btn cl-btn-primary" style={{ alignSelf: 'flex-end' }}>
                  Pin Folder
                </button>
                {sidebarConfig.pinned.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                    {sidebarConfig.pinned.map((p) => (
                      <div key={p.folder} className="cl-user-row">
                        <span>
                          <strong>{p.label}</strong>{' '}
                          <span style={{ color: 'var(--cl-text-muted)', fontSize: '0.78rem' }}>/{p.folder}</span>
                        </span>
                        <button
                          type="button"
                          className="cl-btn cl-btn-danger"
                          style={{ padding: '4px 8px' }}
                          onClick={() => handleUnpinFolder(p.folder)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              {looms.length > 0 && (
                <div className="cl-settings-card">
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Manage Looms</div>
                  {looms.map((l) => (
                    <div key={l.id} className="cl-user-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: l.color }} />
                        <strong>{l.name}</strong>
                      </div>
                      <button
                        type="button"
                        className="cl-btn cl-btn-danger"
                        style={{ padding: '4px 8px' }}
                        onClick={() => handleDeleteLoom(l)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {settingsTab === 'css' && (
            <>
              <div className="cl-settings-card" style={{ flex: 1 }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>
                  Override any <code>--cl-*</code> token or <code>.cl-*</code> class live.
                </div>
                <textarea
                  className="cl-textarea"
                  style={{ flex: 1, minHeight: 200 }}
                  placeholder={`.cl-canvas {\n  border-radius: 24px;\n}`}
                  value={customCss}
                  onChange={(e) => setCustomCss(e.target.value)}
                />
              </div>

              {user.is_admin && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>
                    {themeSavedMsg || 'Saved to database for everyone'}
                  </span>
                  <button className="cl-btn cl-btn-primary" onClick={handleSaveThemeToServer}>
                    Save
                  </button>
                </div>
              )}
            </>
          )}

          {settingsTab === 'users' && user.is_admin && (
            <>
              {usersError && <div className="cl-banner" style={{ marginBottom: 0 }}>{usersError}</div>}

              <form className="cl-settings-card" onSubmit={handleCreateUser}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <UserPlus size={15} /> Add User
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    className="cl-input"
                    placeholder="Username"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    required
                  />
                  <input
                    className="cl-input"
                    type="password"
                    placeholder="Password"
                    value={newUserPass}
                    onChange={(e) => setNewUserPass(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newUserAdmin}
                      onChange={(e) => setNewUserAdmin(e.target.checked)}
                    />
                    Admin privileges
                  </label>
                  <button type="submit" className="cl-btn cl-btn-primary">
                    Create User
                  </button>
                </div>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {usersList.map((u) => (
                  <div key={u.id} className="cl-user-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>{u.username}</strong>
                      {u.is_admin && <span className="cl-badge">Admin</span>}
                      <span style={{ fontSize: '0.76rem', color: 'var(--cl-text-muted)' }}>
                        {u.quota_gb ? `${u.quota_gb} GB` : 'Unlimited'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="cl-btn"
                        style={{ padding: '5px 8px', fontSize: '0.78rem' }}
                        title="User properties & quota"
                        onClick={() => {
                          setUserSaveErr('');
                          setEditingUser({
                            id: u.id,
                            username: u.username,
                            is_admin: !!u.is_admin,
                            quota_gb: u.quota_gb || 0,
                            new_password: '',
                          });
                        }}
                      >
                        <Settings size={14} /> Properties
                      </button>
                      {u.id !== user.id && (
                        <button
                          className="cl-btn cl-btn-danger"
                          style={{ padding: '5px 8px' }}
                          onClick={() => handleDeleteUser(u.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {editingUser && (
                <form className="cl-settings-card" onSubmit={handleSaveUserProps} style={{ gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.9rem' }}>Properties — {editingUser.username}</strong>
                    <button type="button" className="cl-icon-btn" onClick={() => setEditingUser(null)}>
                      <X size={14} />
                    </button>
                  </div>
                  {userSaveErr && <div className="cl-banner" style={{ marginBottom: 0 }}>{userSaveErr}</div>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--cl-text-muted)' }}>
                      Storage Quota (GB — 0 = Unlimited)
                    </span>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[0, 50, 100, 300, 500].map((gb) => (
                        <button
                          key={gb}
                          type="button"
                          className={`cl-btn ${Number(editingUser.quota_gb) === gb ? 'cl-btn-primary' : ''}`}
                          style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                          onClick={() => setEditingUser((u) => ({ ...u, quota_gb: gb }))}
                        >
                          {gb === 0 ? 'Unlimited' : `${gb} GB`}
                        </button>
                      ))}
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <input
                          className="cl-input"
                          type="number"
                          min={0}
                          placeholder="Custom"
                          style={{ width: 68, padding: '4px 8px', fontSize: '0.78rem', textAlign: 'center', fontFamily: 'inherit' }}
                          value={editingUser.quota_gb}
                          onChange={(e) => setEditingUser((u) => ({ ...u, quota_gb: e.target.value }))}
                        />
                        <span style={{ fontSize: '0.76rem', color: 'var(--cl-text-muted)' }}>GB</span>
                      </div>
                    </div>
                  </div>
                  <input
                    className="cl-input"
                    type="password"
                    placeholder="Reset password (leave blank to keep current)"
                    value={editingUser.new_password}
                    onChange={(e) => setEditingUser((u) => ({ ...u, new_password: e.target.value }))}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    {editingUser.id !== user.id ? (
                      <label style={{ fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={editingUser.is_admin}
                          onChange={(e) => setEditingUser((u) => ({ ...u, is_admin: e.target.checked }))}
                        />
                        Admin privileges
                      </label>
                    ) : <span />}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="cl-btn" onClick={() => setEditingUser(null)}>Cancel</button>
                      <button type="submit" className="cl-btn cl-btn-primary">Save</button>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}

          {settingsTab === 'about' && (
            <>
              <div className="cl-settings-card">
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>CloudLoom v0.6.0</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--cl-text-muted)', lineHeight: 1.6 }}>
                  Signed in as <strong style={{ color: 'var(--cl-text)' }}>{user.username}</strong>
                  {user.is_admin ? ' (Admin)' : ''}.<br />
                  Open-source self-hosted cloud storage — zero paywalls, zero bloat.
                </div>
              </div>

              <form className="cl-settings-card" onSubmit={handlePassSubmit}>
                <div style={{ fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={15} /> Change Password
                </div>
                {passErr && <div className="cl-banner" style={{ marginBottom: 0 }}>{passErr}</div>}
                {passMsg && <div style={{ fontSize: '0.82rem', color: '#22c55e' }}>{passMsg}</div>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    className="cl-input"
                    type="password"
                    placeholder="Current password"
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    required
                  />
                  <input
                    className="cl-input"
                    type="password"
                    placeholder="New password (6+ chars)"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="cl-btn cl-btn-primary" style={{ alignSelf: 'flex-end' }}>
                  Update Password
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
