import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  Code2,
  Copy,
  Download,
  FileText,
  Film,
  Folder,
  FolderPlus,
  HardDrive,
  Home,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Link2,
  List,
  Lock,
  LogOut,
  Music,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  createFolder,
  createLoom,
  createShareLink,
  createUser,
  deleteFromTrash,
  deleteItem,
  deleteUser,
  downloadSharedFile,
  fetchAuthStatus,
  fetchCurrentUser,
  fetchFileContent,
  fetchLoomFiles,
  fetchLooms,
  fetchShareInfo,
  fetchShares,
  fetchStorage,
  fetchStorageStats,
  fetchThemeSettings,
  fetchTrash,
  fetchUsers,
  formatBytes,
  getDownloadUrl,
  getFullShareUrl,
  isAudioFile,
  isImageFile,
  isPdfFile,
  isTextFile,
  isVideoFile,
  loginUser,
  logoutUser,
  restoreFromTrash,
  revokeShareLink,
  saveThemeSettings,
  setupAdmin,
  uploadFile,
  uploadLoomFile,
} from './api';

export default function App() {
  // Public Share Download Page mode (?share=<token>)
  const shareToken = new URLSearchParams(window.location.search).get('share');
  const [publicShare, setPublicShare] = useState(null);
  const [publicShareError, setPublicShareError] = useState('');
  const [publicSharePass, setPublicSharePass] = useState('');
  const [publicDownloading, setPublicDownloading] = useState(false);

  // Auth state
  const [authReady, setAuthReady] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState(null);
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [themeSavedMsg, setThemeSavedMsg] = useState('');

  const [currentFolder, setCurrentFolder] = useState('');
  const [activeLoom, setActiveLoom] = useState(null);
  const [looms, setLooms] = useState([]);
  const [showLoomModal, setShowLoomModal] = useState(false);
  const [newLoomName, setNewLoomName] = useState('');
  const [newLoomDesc, setNewLoomDesc] = useState('');
  const [newLoomColor, setNewLoomColor] = useState('#6366f1');
  const [category, setCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [items, setItems] = useState([]);
  const [diskStats, setDiskStats] = useState(null);
  const [trashItems, setTrashItems] = useState([]);
  const [shareLinks, setShareLinks] = useState([]);
  const [rootFolders, setRootFolders] = useState([]);
  const [treeExpanded, setTreeExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewText, setPreviewText] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [showInspector, setShowInspector] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Menus & Modals
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('appearance');

  // Admin Users state
  const [usersList, setUsersList] = useState([]);
  const [usersError, setUsersError] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserAdmin, setNewUserAdmin] = useState(false);

  // Share Modal state
  const [shareTarget, setShareTarget] = useState(null);
  const [sharePassword, setSharePassword] = useState('');
  const [shareMaxDownloads, setShareMaxDownloads] = useState('');
  const [shareExpiresHours, setShareExpiresHours] = useState('');
  const [createdShare, setCreatedShare] = useState(null);
  const [copiedToken, setCopiedToken] = useState('');

  // Theme & Custom CSS (lives inside Settings -> Appearance)
  const [theme, setTheme] = useState(() => localStorage.getItem('cl-theme') || 'light');
  const [accent, setAccent] = useState(() => localStorage.getItem('cl-accent') || '');
  const [customCss, setCustomCss] = useState(() => localStorage.getItem('cl-custom-css') || '');

  const fileInputRef = useRef(null);
  const searchInputRef = useRef(null);

  async function loadFiles(folder = currentFolder) {
    setLoading(true);
    setError('');
    try {
      const data = await fetchStorage(folder);
      const list = data.files || [];
      setItems(list);
      if (folder === '') {
        setRootFolders(list.filter((i) => i.is_folder));
      }
      fetchStorageStats().then((stats) => stats && setDiskStats(stats)).catch(() => {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadTrash() {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTrash();
      setTrashItems(data.files || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadShares() {
    setLoading(true);
    setError('');
    try {
      const data = await fetchShares();
      setShareLinks(data.shares || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load public share info if ?share=<token> is in the URL
  useEffect(() => {
    if (!shareToken) return;
    fetchShareInfo(shareToken)
      .then((info) => setPublicShare(info))
      .catch((err) => setPublicShareError(err.message));
  }, [shareToken]);

  async function handlePublicDownload(e) {
    e.preventDefault();
    if (!publicShare) return;
    setPublicShareError('');
    setPublicDownloading(true);
    try {
      const blob = await downloadSharedFile(shareToken, publicSharePass);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = publicShare.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      // Refresh remaining download count
      const updated = await fetchShareInfo(shareToken);
      setPublicShare(updated);
    } catch (err) {
      setPublicShareError(err.message);
    } finally {
      setPublicDownloading(false);
    }
  }

  // Check auth status + load DB-saved theme on startup
  useEffect(() => {
    async function bootstrap() {
      try {
        const [status, me, savedTheme] = await Promise.all([
          fetchAuthStatus(),
          fetchCurrentUser(),
          fetchThemeSettings(),
        ]);
        setNeedsSetup(status.needs_setup);
        setUser(me);
        if (savedTheme) {
          setTheme(savedTheme.theme || 'light');
          setAccent(savedTheme.accent || '');
          setCustomCss(savedTheme.custom_css || '');
        }
      } catch {
        // Backend offline; keep defaults
      } finally {
        setAuthReady(true);
      }
    }
    bootstrap();
  }, []);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = needsSetup
        ? await setupAdmin(authUsername, authPassword)
        : await loginUser(authUsername, authPassword);
      localStorage.setItem('cl-token', res.token);
      setUser(res.user);
      setNeedsSetup(false);
      setAuthUsername('');
      setAuthPassword('');
    } catch (err) {
      setAuthError(err.message);
    }
  }

  async function loadUsers() {
    setUsersError('');
    try {
      const data = await fetchUsers();
      setUsersList(data.users || []);
    } catch (err) {
      setUsersError(err.message);
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    if (!newUserName.trim() || !newUserPass) return;
    setUsersError('');
    try {
      await createUser(newUserName.trim(), newUserPass, newUserAdmin);
      setNewUserName('');
      setNewUserPass('');
      setNewUserAdmin(false);
      await loadUsers();
    } catch (err) {
      setUsersError(err.message);
    }
  }

  async function handleDeleteUser(id) {
    if (!window.confirm('Delete this user account?')) return;
    setUsersError('');
    try {
      await deleteUser(id);
      await loadUsers();
    } catch (err) {
      setUsersError(err.message);
    }
  }

  useEffect(() => {
    if (showSettings && settingsTab === 'users' && user?.is_admin) {
      loadUsers();
    }
  }, [showSettings, settingsTab, user]);

  async function handleLogout() {
    await logoutUser();
    setUser(null);
    setShowProfileMenu(false);
    setShowSettings(false);
  }

  async function handleSaveThemeToServer() {
    setThemeSavedMsg('');
    try {
      await saveThemeSettings({ theme, accent, custom_css: customCss });
      setThemeSavedMsg('Saved to server!');
      setTimeout(() => setThemeSavedMsg(''), 2000);
    } catch (err) {
      setThemeSavedMsg(err.message);
    }
  }

  async function loadLoomsList() {
    try {
      const data = await fetchLooms();
      setLooms(data.looms || []);
    } catch {
      // Looms endpoint not added yet
    }
  }

  async function loadLoomWorkspace(loom) {
    setLoading(true);
    setError('');
    try {
      const data = await fetchLoomFiles(loom.name);
      setItems(data.files || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateLoom(e) {
    e.preventDefault();
    if (!newLoomName.trim()) return;
    setError('');
    try {
      const created = await createLoom(newLoomName.trim(), newLoomDesc.trim(), newLoomColor);
      setNewLoomName('');
      setNewLoomDesc('');
      setShowLoomModal(false);
      await loadLoomsList();
      setActiveLoom(created);
      setCategory('all');
      setCurrentFolder('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (!user) return;
    loadLoomsList();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (activeLoom) {
      loadLoomWorkspace(activeLoom);
    } else if (category === 'trash') {
      loadTrash();
    } else if (category === 'shared') {
      loadShares();
    } else {
      loadFiles(currentFolder);
    }
  }, [currentFolder, category, user, activeLoom]);

  // Press "/" to focus search
  useEffect(() => {
    function onKeyDown(e) {
      if (
        e.key === '/' &&
        document.activeElement.tagName !== 'INPUT' &&
        document.activeElement.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cl-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (accent) {
      document.documentElement.style.setProperty('--cl-accent', accent);
      // Auto-contrast button text (dark text on bright accents like white/yellow)
      const hex = accent.replace('#', '');
      if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        document.documentElement.style.setProperty(
          '--cl-accent-text',
          luminance > 0.62 ? '#0f172a' : '#ffffff',
        );
      }
      localStorage.setItem('cl-accent', accent);
    } else {
      document.documentElement.style.removeProperty('--cl-accent');
      document.documentElement.style.removeProperty('--cl-accent-text');
      localStorage.removeItem('cl-accent');
    }
  }, [accent]);

  useEffect(() => {
    let styleEl = document.getElementById('cloudloom-custom-css');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'cloudloom-custom-css';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = customCss;
    localStorage.setItem('cl-custom-css', customCss);
  }, [customCss]);

  async function handleCreateFolder(e) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      await createFolder(newFolderName.trim(), currentFolder);
      setNewFolderName('');
      setShowFolderModal(false);
      await loadFiles(currentFolder);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUploadFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    setError('');
    try {
      for (const file of fileList) {
        if (activeLoom) {
          await uploadLoomFile(activeLoom.name, file);
        } else {
          await uploadFile(file, currentFolder);
        }
      }
      if (activeLoom) {
        await loadLoomWorkspace(activeLoom);
      } else {
        await loadFiles(currentFolder);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(item) {
    if (category === 'trash') {
      if (!window.confirm(`Permanently delete "${item.name}"? This cannot be undone.`)) return;
      try {
        await deleteFromTrash(item.name);
        if (selected?.name === item.name) setSelected(null);
        await loadTrash();
      } catch (err) {
        setError(err.message);
      }
      return;
    }
    if (!window.confirm(`Move "${item.name}" to Trash?`)) return;
    try {
      await deleteItem(item.name, currentFolder);
      if (selected?.name === item.name) setSelected(null);
      await loadFiles(currentFolder);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRestore(item) {
    try {
      await restoreFromTrash(item.name);
      if (selected?.name === item.name) setSelected(null);
      await loadTrash();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateShare(e) {
    e.preventDefault();
    if (!shareTarget) return;
    setError('');
    try {
      const res = await createShareLink({
        filename: shareTarget.name,
        folder: currentFolder,
        password: sharePassword,
        maxDownloads: shareMaxDownloads || null,
        expiresHours: shareExpiresHours || null,
      });
      setCreatedShare(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRevokeShare(token) {
    try {
      await revokeShareLink(token);
      await loadShares();
    } catch (err) {
      setError(err.message);
    }
  }

  function copyText(text, id = 'modal') {
    navigator.clipboard?.writeText(text);
    setCopiedToken(id);
    setTimeout(() => setCopiedToken(''), 1800);
  }

  const effectiveFolder = activeLoom ? `.looms/${activeLoom.name}` : currentFolder;

  async function openPreview(file) {
    if (file.is_folder || category === 'trash') return;
    setPreviewFile(file);
    setPreviewText('');
    setPreviewError('');
    if (isTextFile(file.name)) {
      try {
        const res = await fetchFileContent(file.name, effectiveFolder);
        setPreviewText(res.content || '');
      } catch (err) {
        setPreviewError(err.message);
      }
    }
  }

  function matchesCategory(item) {
    if (category === 'all' || category === 'trash') return true;
    if (category === 'shared') return false;
    if (item.is_folder) return false;
    if (category === 'photos') return isImageFile(item.name);
    if (category === 'videos') return /\.(mp4|mkv|webm|mov|avi)$/i.test(item.name);
    if (category === 'music') return /\.(mp3|wav|flac|ogg|m4a)$/i.test(item.name);
    if (category === 'docs') return /\.(txt|md|pdf|docx?|xlsx?|pptx?|csv)$/i.test(item.name);
    return true;
  }

  const activeList = category === 'trash' ? trashItems : items;
  const filtered = activeList.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) && matchesCategory(item),
  );
  const folders = filtered.filter((i) => i.is_folder);
  const files = filtered.filter((i) => !i.is_folder);
  const totalBytes = items.reduce((sum, i) => sum + (i.size_bytes || 0), 0);

  // Public Share Download Page (no login required!)
  if (shareToken) {
    return (
      <div className="cl-modal-backdrop" style={{ background: 'var(--cl-bg)' }}>
        <div className="cl-modal" style={{ maxWidth: 420 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="cl-brand-icon">
              <Cloud size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>CloudLoom</h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--cl-text-muted)' }}>
                Shared File Download
              </div>
            </div>
          </div>

          {publicShareError && (
            <div className="cl-banner" style={{ marginBottom: 0 }}>{publicShareError}</div>
          )}

          {!publicShare ? (
            !publicShareError && <div className="cl-empty" style={{ padding: 24 }}>Loading share link...</div>
          ) : publicShare.expired || publicShare.limit_reached ? (
            <div className="cl-settings-card" style={{ textAlign: 'center', padding: 20 }}>
              <strong>{publicShare.expired ? 'Link Expired' : 'Download Limit Reached'}</strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--cl-text-muted)' }}>
                This share link for "{publicShare.filename}" is no longer available.
              </span>
            </div>
          ) : (
            <form onSubmit={handlePublicDownload} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cl-settings-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <FileText size={22} color="var(--cl-accent)" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {publicShare.filename}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)' }}>
                      {formatBytes(publicShare.size_bytes)}
                      {publicShare.downloads_left !== null
                        ? ` • ${publicShare.downloads_left} download${publicShare.downloads_left === 1 ? '' : 's'} left`
                        : ''}
                    </div>
                  </div>
                </div>
              </div>

              {publicShare.has_password && (
                <input
                  className="cl-input"
                  type="password"
                  autoFocus
                  placeholder="Enter password to download"
                  value={publicSharePass}
                  onChange={(e) => setPublicSharePass(e.target.value)}
                  required
                />
              )}

              <button type="submit" className="cl-btn cl-btn-primary" disabled={publicDownloading}>
                <Download size={16} /> {publicDownloading ? 'Downloading...' : 'Download File'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!authReady) {
    return <div className="cl-empty" style={{ paddingTop: 120 }}>Loading CloudLoom...</div>;
  }

  if (!user) {
    return (
      <div className="cl-modal-backdrop" style={{ background: 'var(--cl-bg)' }}>
        <form className="cl-modal" style={{ maxWidth: 380 }} onSubmit={handleAuthSubmit}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="cl-brand-icon">
              <Cloud size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>CloudLoom</h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>
                {needsSetup ? 'Create your Admin account' : 'Sign in to your cloud'}
              </div>
            </div>
          </div>

          {authError && <div className="cl-banner" style={{ marginBottom: 0 }}>{authError}</div>}

          <input
            className="cl-input"
            autoFocus
            placeholder="Username"
            value={authUsername}
            onChange={(e) => setAuthUsername(e.target.value)}
            required
          />
          <input
            className="cl-input"
            type="password"
            placeholder="Password"
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            required
          />

          <button type="submit" className="cl-btn cl-btn-primary">
            {needsSetup ? 'Create Admin Account' : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      className="cl-app"
      onClick={() => {
        if (showNewMenu) setShowNewMenu(false);
        if (showProfileMenu) setShowProfileMenu(false);
      }}
    >
      {/* Global Topbar */}
      <header className="cl-topbar">
        <div className="cl-brand">
          <div className="cl-brand-icon">
            <Cloud size={18} />
          </div>
          <span>CloudLoom</span>
        </div>

        <div className="cl-dropdown" onClick={(e) => e.stopPropagation()}>
          <button
            className="cl-new-btn"
            onClick={() => setShowNewMenu((v) => !v)}
          >
            <Plus size={16} /> New
          </button>
          {showNewMenu && (
            <div className="cl-menu">
              <button
                className="cl-nav-item"
                onClick={() => {
                  setShowNewMenu(false);
                  fileInputRef.current?.click();
                }}
              >
                <Upload size={16} /> Upload Files
              </button>
              <button
                className="cl-nav-item"
                onClick={() => {
                  setShowNewMenu(false);
                  setShowFolderModal(true);
                }}
              >
                <FolderPlus size={16} /> New Folder
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={(e) => handleUploadFiles(e.target.files)}
          />
        </div>

        <div className="cl-search">
          <Search size={15} color="var(--cl-text-muted)" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Type / to search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="cl-kbd">/</span>
        </div>

        {/* Upper right: ONLY Settings + Profile Picture (Google Drive-style popover) */}
        <div className="cl-topbar-right">
          <button
            className="cl-icon-btn"
            title="Settings"
            onClick={() => {
              setShowProfileMenu(false);
              setShowSettings(true);
            }}
          >
            <Settings size={19} />
          </button>

          <div className="cl-profile-wrap" onClick={(e) => e.stopPropagation()}>
            <button
              className="cl-avatar-btn"
              title={`${user.username}${user.is_admin ? ' (Admin)' : ''}`}
              onClick={() => setShowProfileMenu((v) => !v)}
            >
              {user.username.charAt(0).toUpperCase()}
            </button>

            {showProfileMenu && (
              <div className="cl-profile-popover">
                <div className="cl-profile-card">
                  <div className="cl-profile-avatar-lg">
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>{user.username}</span>
                      {user.is_admin && <span className="cl-badge">Admin</span>}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)' }}>
                      CloudLoom Local Account
                    </div>
                  </div>
                </div>

                <button
                  className="cl-profile-pill"
                  onClick={() => {
                    setShowProfileMenu(false);
                    setSettingsTab('appearance');
                    setShowSettings(true);
                  }}
                >
                  <Settings size={16} /> Settings
                </button>

                <div className="cl-profile-pill" style={{ cursor: 'default' }}>
                  <HardDrive size={16} />{' '}
                  {diskStats
                    ? `${diskStats.percent_used}% full • ${formatBytes(diskStats.free_bytes)} free`
                    : `${formatBytes(totalBytes)} in folder`}
                </div>

                <button
                  className="cl-profile-pill"
                  style={{ color: 'var(--cl-danger)' }}
                  onClick={handleLogout}
                >
                  <LogOut size={16} /> Sign out
                </button>

                <div className="cl-profile-footer">
                  CloudLoom v0.2.0
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="cl-body">
        {/* Sidebar with expandable My Files folder tree */}
        <aside className="cl-sidebar">
          <nav className="cl-nav">
            <div
              className={`cl-tree-root ${category === 'all' && currentFolder === '' ? 'active' : ''}`}
            >
              <button
                className="cl-tree-caret"
                title={treeExpanded ? 'Collapse folders' : 'Expand folders'}
                onClick={(e) => {
                  e.stopPropagation();
                  setTreeExpanded((v) => !v);
                }}
              >
                {treeExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              <button
                className="cl-tree-label"
                onClick={() => {
                  setActiveLoom(null);
                  setCategory('all');
                  setCurrentFolder('');
                  setSelected(null);
                }}
              >
                <Home size={16} /> My Files
              </button>
            </div>

            {treeExpanded && rootFolders.length > 0 && (
              <div className="cl-tree-children">
                {rootFolders.map((folder) => (
                  <button
                    key={folder.name}
                    className={`cl-nav-item cl-tree-child ${
                      category === 'all' && currentFolder === folder.name ? 'active' : ''
                    }`}
                    onClick={() => {
                      setCategory('all');
                      setCurrentFolder(folder.name);
                      setSelected(null);
                    }}
                  >
                    <ChevronRight size={13} style={{ opacity: 0.55 }} />
                    <Folder size={16} fill="currentColor" style={{ opacity: 0.75 }} />
                    <span className="cl-folder-name">{folder.name}</span>
                  </button>
                ))}
              </div>
            )}

            <button
              className={`cl-nav-item ${category === 'photos' ? 'active' : ''}`}
              onClick={() => {
                setCategory('photos');
                setCurrentFolder('');
              }}
            >
              <ImageIcon size={17} /> Photos
            </button>
            <button
              className={`cl-nav-item ${category === 'videos' ? 'active' : ''}`}
              onClick={() => {
                setCategory('videos');
                setCurrentFolder('');
              }}
            >
              <Film size={17} /> Videos
            </button>
            <button
              className={`cl-nav-item ${category === 'music' ? 'active' : ''}`}
              onClick={() => {
                setCategory('music');
                setCurrentFolder('');
              }}
            >
              <Music size={17} /> Music
            </button>
            <button
              className={`cl-nav-item ${category === 'docs' ? 'active' : ''}`}
              onClick={() => {
                setCategory('docs');
                setCurrentFolder('');
              }}
            >
              <FileText size={17} /> Documents
            </button>
            <button
              className={`cl-nav-item ${category === 'shared' ? 'active' : ''}`}
              onClick={() => {
                setCategory('shared');
                setCurrentFolder('');
              }}
            >
              <Users size={17} /> Shared with me
            </button>
            <button
              className={`cl-nav-item ${!activeLoom && category === 'trash' ? 'active' : ''}`}
              onClick={() => {
                setActiveLoom(null);
                setCategory('trash');
                setCurrentFolder('');
              }}
            >
              <Trash2 size={17} /> Trash
            </button>

            <div className="cl-nav-divider" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 10px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--cl-text-muted)' }}>
                Looms
              </span>
              <button
                className="cl-icon-btn"
                style={{ width: 24, height: 24 }}
                title="Create new Loom workspace"
                onClick={() => setShowLoomModal(true)}
              >
                <Plus size={14} />
              </button>
            </div>

            {looms.map((loom) => (
              <button
                key={loom.id}
                className={`cl-nav-item ${activeLoom?.id === loom.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveLoom(loom);
                  setCategory('all');
                  setCurrentFolder('');
                  setSelected(null);
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: loom.color || 'var(--cl-accent)',
                    flexShrink: 0,
                  }}
                />
                <span className="cl-folder-name">{loom.name}</span>
              </button>
            ))}
          </nav>

          <div className="cl-storage-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Storage</span>
              <span style={{ color: 'var(--cl-accent)' }}>
                {diskStats ? `${diskStats.percent_used}% full` : 'Local'}
              </span>
            </div>
            <div className="cl-storage-bar">
              <div
                className="cl-storage-fill"
                style={{ width: `${diskStats ? Math.min(100, diskStats.percent_used) : 0}%` }}
              />
            </div>
            <div style={{ color: 'var(--cl-text-muted)' }}>
              {diskStats
                ? `${formatBytes(diskStats.used_bytes)} / ${formatBytes(diskStats.total_bytes)} (${formatBytes(diskStats.free_bytes)} free)`
                : `${formatBytes(totalBytes)} used`}
            </div>
          </div>
        </aside>

        {/* Rounded Main File Canvas */}
        <main
          className={`cl-canvas ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleUploadFiles(e.dataTransfer.files);
          }}
        >
          <div className="cl-toolbar">
            <div className="cl-breadcrumb-bar">
              {activeLoom ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: activeLoom.color }} />
                  {activeLoom.name}
                  {activeLoom.description && (
                    <span style={{ fontWeight: 400, color: 'var(--cl-text-muted)', fontSize: '0.82rem' }}>
                      — {activeLoom.description}
                    </span>
                  )}
                </span>
              ) : (
                <>
                  <button
                    className="cl-crumb-btn"
                    onClick={() => {
                      setActiveLoom(null);
                      setCurrentFolder('');
                      setCategory('all');
                      setSelected(null);
                    }}
                  >
                    <Home size={15} /> My Files
                  </button>
                  {currentFolder && (
                    <>
                      <span style={{ color: 'var(--cl-text-muted)' }}>/</span>
                      <span style={{ fontWeight: 600 }}>{currentFolder}</span>
                    </>
                  )}
                  {category !== 'all' && (
                    <>
                      <span style={{ color: 'var(--cl-text-muted)' }}>/</span>
                      <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                        {category}
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            {selected && (
              <>
                {category === 'trash' ? (
                  <button
                    className="cl-tool-btn"
                    title="Restore to My Files"
                    onClick={() => handleRestore(selected)}
                  >
                    <RotateCcw size={15} /> Restore
                  </button>
                ) : (
                  !selected.is_folder && (
                    <>
                      <button
                        className="cl-tool-btn"
                        title="Create Public Share Link"
                        onClick={() => {
                          setShareTarget(selected);
                          setSharePassword('');
                          setShareMaxDownloads('');
                          setShareExpiresHours('');
                          setCreatedShare(null);
                        }}
                      >
                        <Share2 size={15} /> Share
                      </button>
                      <a
                        className="cl-tool-btn"
                        style={{ textDecoration: 'none' }}
                        href={getDownloadUrl(selected.name, effectiveFolder)}
                        download={selected.name}
                        title="Download"
                      >
                        <Download size={15} /> Download
                      </a>
                    </>
                  )
                )}
                <button
                  className="cl-tool-btn"
                  style={{ color: 'var(--cl-danger)' }}
                  title={category === 'trash' ? 'Delete Forever' : 'Move to Trash'}
                  onClick={() => handleDelete(selected)}
                >
                  <Trash2 size={15} />
                </button>
              </>
            )}

            <button
              className="cl-tool-btn"
              title="Details / Properties"
              style={showInspector ? { background: 'var(--cl-accent-soft)', color: 'var(--cl-accent)', borderColor: 'var(--cl-accent)' } : undefined}
              onClick={() => setShowInspector((v) => !v)}
            >
              <Info size={15} />
            </button>
            <button
              className="cl-tool-btn"
              title="Refresh"
              onClick={() => loadFiles(currentFolder)}
            >
              <RefreshCw size={15} />
            </button>
            <button
              className="cl-tool-btn"
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            >
              {viewMode === 'grid' ? <List size={15} /> : <LayoutGrid size={15} />}
              {viewMode === 'grid' ? 'List' : 'Grid'}
            </button>
          </div>

          <div className="cl-content">
            {error && <div className="cl-banner">{error}</div>}

            {loading ? (
              <div className="cl-empty">Loading your cloud...</div>
            ) : category === 'shared' ? (
              shareLinks.length === 0 ? (
                <div className="cl-empty">
                  No active share links yet. Select any file and click <strong>Share</strong>!
                </div>
              ) : (
                <div className="cl-list">
                  {shareLinks.map((s) => {
                    const url = getFullShareUrl(s.token);
                    // Public Share Download Page (no login required!)
  if (shareToken) {
    return (
      <div className="cl-modal-backdrop" style={{ background: 'var(--cl-bg)' }}>
        <div className="cl-modal" style={{ maxWidth: 420 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="cl-brand-icon">
              <Cloud size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>CloudLoom</h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--cl-text-muted)' }}>
                Shared File Download
              </div>
            </div>
          </div>

          {publicShareError && (
            <div className="cl-banner" style={{ marginBottom: 0 }}>{publicShareError}</div>
          )}

          {!publicShare ? (
            !publicShareError && <div className="cl-empty" style={{ padding: 24 }}>Loading share link...</div>
          ) : publicShare.expired || publicShare.limit_reached ? (
            <div className="cl-settings-card" style={{ textAlign: 'center', padding: 20 }}>
              <strong>{publicShare.expired ? 'Link Expired' : 'Download Limit Reached'}</strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--cl-text-muted)' }}>
                This share link for "{publicShare.filename}" is no longer available.
              </span>
            </div>
          ) : (
            <form onSubmit={handlePublicDownload} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cl-settings-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <FileText size={22} color="var(--cl-accent)" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {publicShare.filename}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)' }}>
                      {formatBytes(publicShare.size_bytes)}
                      {publicShare.downloads_left !== null
                        ? ` • ${publicShare.downloads_left} download${publicShare.downloads_left === 1 ? '' : 's'} left`
                        : ''}
                    </div>
                  </div>
                </div>
              </div>

              {publicShare.has_password && (
                <input
                  className="cl-input"
                  type="password"
                  autoFocus
                  placeholder="Enter password to download"
                  value={publicSharePass}
                  onChange={(e) => setPublicSharePass(e.target.value)}
                  required
                />
              )}

              <button type="submit" className="cl-btn cl-btn-primary" disabled={publicDownloading}>
                <Download size={16} /> {publicDownloading ? 'Downloading...' : 'Download File'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!authReady) {
    return <div className="cl-empty" style={{ paddingTop: 120 }}>Loading CloudLoom...</div>;
  }

  if (!user) {
    return (
      <div className="cl-modal-backdrop" style={{ background: 'var(--cl-bg)' }}>
        <form className="cl-modal" style={{ maxWidth: 380 }} onSubmit={handleAuthSubmit}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="cl-brand-icon">
              <Cloud size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>CloudLoom</h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>
                {needsSetup ? 'Create your Admin account' : 'Sign in to your cloud'}
              </div>
            </div>
          </div>

          {authError && <div className="cl-banner" style={{ marginBottom: 0 }}>{authError}</div>}

          <input
            className="cl-input"
            autoFocus
            placeholder="Username"
            value={authUsername}
            onChange={(e) => setAuthUsername(e.target.value)}
            required
          />
          <input
            className="cl-input"
            type="password"
            placeholder="Password"
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            required
          />

          <button type="submit" className="cl-btn cl-btn-primary">
            {needsSetup ? 'Create Admin Account' : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  return (
                      <div key={s.token} className="cl-list-row" style={{ gridTemplateColumns: '1fr 140px 150px', cursor: 'default' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <Link2 size={17} color="var(--cl-accent)" />
                          <span className="cl-folder-name">{s.file_path}</span>
                          {s.has_password && <Lock size={14} color="var(--cl-text-muted)" title="Password protected" />}
                        </div>
                        <span style={{ color: 'var(--cl-text-muted)', fontSize: '0.82rem' }}>
                          {s.download_count}{s.max_downloads ? ` / ${s.max_downloads}` : ''} downloads
                        </span>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button className="cl-tool-btn" onClick={() => copyText(url, s.token)}>
                            <Copy size={14} /> {copiedToken === s.token ? 'Copied!' : 'Copy'}
                          </button>
                          <button
                            className="cl-tool-btn"
                            style={{ color: 'var(--cl-danger)' }}
                            title="Revoke link"
                            onClick={() => handleRevokeShare(s.token)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : filtered.length === 0 ? (
              <div className="cl-empty">
                {category === 'trash'
                  ? 'Trash is empty.'
                  : <>Nothing here yet. Drag & drop files or click <strong>+ New</strong>!</>}
              </div>
            ) : viewMode === 'list' ? (
              <div className="cl-list">
                {filtered.map((item) => (
                  <div
                    key={item.name}
                    className={`cl-list-row ${selected?.name === item.name ? 'selected' : ''}`}
                    onClick={() => setSelected(item)}
                    onDoubleClick={() => {
                      if (item.is_folder) {
                        setCurrentFolder(currentFolder ? `${currentFolder}/${item.name}` : item.name);
                        setSelected(null);
                      } else {
                        openPreview(item);
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {item.is_folder ? (
                        <Folder size={18} color="var(--cl-accent)" />
                      ) : isImageFile(item.name) ? (
                        <ImageIcon size={18} color="#ea4335" />
                      ) : (
                        <FileText size={18} color="var(--cl-text-muted)" />
                      )}
                      <span>{item.name}</span>
                    </div>
                    <span style={{ color: 'var(--cl-text-muted)' }}>
                      {item.is_folder ? 'Folder' : formatBytes(item.size_bytes)}
                    </span>
                    <span style={{ color: 'var(--cl-text-muted)' }}>
                      {item.is_folder ? '—' : item.name.split('.').pop()?.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {folders.length > 0 && (
                  <>
                    <div className="cl-section-title">Folders</div>
                    <div className="cl-folder-grid">
                      {folders.map((folder) => (
                        <div
                          key={folder.name}
                          className={`cl-folder-card ${selected?.name === folder.name ? 'selected' : ''}`}
                          onClick={() => setSelected(folder)}
                          onDoubleClick={() => {
                            setCurrentFolder(
                              currentFolder ? `${currentFolder}/${folder.name}` : folder.name,
                            );
                            setSelected(null);
                          }}
                        >
                          <Folder size={19} color="var(--cl-text-muted)" fill="var(--cl-text-muted)" />
                          <span className="cl-folder-name">{folder.name}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {files.length > 0 && (
                  <>
                    <div className="cl-section-title">Files</div>
                    <div className="cl-file-grid">
                      {files.map((file) => (
                        <div
                          key={file.name}
                          className={`cl-file-card ${selected?.name === file.name ? 'selected' : ''}`}
                          onClick={() => setSelected(file)}
                          onDoubleClick={() => openPreview(file)}
                        >
                          <div className="cl-file-header">
                            {isImageFile(file.name) ? (
                              <ImageIcon size={16} color="#ea4335" style={{ flexShrink: 0 }} />
                            ) : isVideoFile(file.name) ? (
                              <Film size={16} color="#a855f7" style={{ flexShrink: 0 }} />
                            ) : isAudioFile(file.name) ? (
                              <Music size={16} color="#10b981" style={{ flexShrink: 0 }} />
                            ) : (
                              <FileText size={16} color="var(--cl-accent)" style={{ flexShrink: 0 }} />
                            )}
                            <span className="cl-file-name" title={file.name}>
                              {file.name}
                            </span>
                          </div>
                          <div className="cl-file-preview">
                            {isImageFile(file.name) && category !== 'trash' ? (
                              <img src={getDownloadUrl(file.name, effectiveFolder)} alt={file.name} loading="lazy" />
                            ) : isVideoFile(file.name) && category !== 'trash' ? (
                              <video
                                src={getDownloadUrl(file.name, effectiveFolder)}
                                muted
                                preload="metadata"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : isAudioFile(file.name) ? (
                              <Music size={38} color="#10b981" />
                            ) : (
                              <FileText size={38} />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </main>

        {/* Floating Right Inspector Panel (only opens when Info button is toggled) */}
        {showInspector && selected && (
          <aside className="cl-inspector">
            <div className="cl-inspector-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                {selected.is_folder ? (
                  <Folder size={17} color="var(--cl-accent)" />
                ) : isImageFile(selected.name) ? (
                  <ImageIcon size={17} color="#ea4335" />
                ) : (
                  <FileText size={17} color="var(--cl-accent)" />
                )}
                <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.92rem' }}>
                  {selected.name}
                </strong>
              </div>
              <button className="cl-icon-btn" onClick={() => setShowInspector(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="cl-inspector-preview">
              {selected.is_folder ? (
                <Folder size={52} color="var(--cl-accent)" />
              ) : isImageFile(selected.name) && category !== 'trash' ? (
                <img src={getDownloadUrl(selected.name, effectiveFolder)} alt={selected.name} />
              ) : (
                <FileText size={52} color="var(--cl-text-muted)" />
              )}
            </div>

            <div className="cl-stat-grid">
              <div className="cl-stat-tile">
                <div className="cl-stat-label">Type</div>
                <div className="cl-stat-value">{selected.is_folder ? 'Folder' : 'File'}</div>
              </div>
              <div className="cl-stat-tile">
                <div className="cl-stat-label">Size</div>
                <div className="cl-stat-value">
                  {selected.is_folder ? '—' : formatBytes(selected.size_bytes)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto' }}>
              {selected.is_folder ? (
                <button
                  className="cl-btn cl-btn-primary"
                  onClick={() => {
                    setCurrentFolder(
                      currentFolder ? `${currentFolder}/${selected.name}` : selected.name,
                    );
                    setSelected(null);
                  }}
                >
                  Open Folder
                </button>
              ) : (
                <a
                  className="cl-btn cl-btn-primary"
                  style={{ textDecoration: 'none' }}
                  href={getDownloadUrl(selected.name, effectiveFolder)}
                  download={selected.name}
                >
                  <Download size={16} /> Download
                </a>
              )}
              <button
                className="cl-btn cl-btn-danger"
                onClick={() => handleDelete(selected)}
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Rich Preview Lightbox Modal (Double-click any file!) */}
      {previewFile && (
        <div className="cl-modal-backdrop" onClick={() => setPreviewFile(null)}>
          <div className="cl-preview-modal" onClick={(e) => e.stopPropagation()}>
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
                <a
                  className="cl-btn cl-btn-primary"
                  style={{ textDecoration: 'none', padding: '7px 12px' }}
                  href={getDownloadUrl(previewFile.name, effectiveFolder)}
                  download={previewFile.name}
                >
                  <Download size={15} /> Download
                </a>
                <button className="cl-icon-btn" onClick={() => setPreviewFile(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="cl-preview-stage">
              {isImageFile(previewFile.name) ? (
                <img src={getDownloadUrl(previewFile.name, effectiveFolder)} alt={previewFile.name} />
              ) : isVideoFile(previewFile.name) ? (
                <video src={getDownloadUrl(previewFile.name, effectiveFolder)} controls autoPlay />
              ) : isAudioFile(previewFile.name) ? (
                <audio src={getDownloadUrl(previewFile.name, effectiveFolder)} controls autoPlay style={{ width: '100%', maxWidth: 460 }} />
              ) : isPdfFile(previewFile.name) ? (
                <iframe src={getDownloadUrl(previewFile.name, effectiveFolder)} title={previewFile.name} />
              ) : isTextFile(previewFile.name) ? (
                previewError ? (
                  <div className="cl-banner">{previewError}</div>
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

      {/* Public Share Link Modal */}
      {shareTarget && (
        <div className="cl-modal-backdrop" onClick={() => setShareTarget(null)}>
          <div className="cl-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cl-inspector-header">
              <h3>Share "{shareTarget.name}"</h3>
              <button className="cl-icon-btn" onClick={() => setShareTarget(null)}>
                <X size={16} />
              </button>
            </div>

            {createdShare ? (
              <>
                <div style={{ fontSize: '0.88rem', color: 'var(--cl-text-muted)' }}>
                  Your public download link is ready!
                  {createdShare.has_password && ' (Append ?password=... or share the password separately.)'}
                </div>
                <input
                  className="cl-input"
                  readOnly
                  value={getFullShareUrl(createdShare.token)}
                  onFocus={(e) => e.target.select()}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    className="cl-btn cl-btn-primary"
                    onClick={() => copyText(getFullShareUrl(createdShare.token), 'modal')}
                  >
                    <Copy size={15} /> {copiedToken === 'modal' ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleCreateShare} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div className="cl-section-title" style={{ marginTop: 0 }}>
                    Password (Optional — leave blank for direct download)
                  </div>
                  <input
                    className="cl-input"
                    type="password"
                    placeholder="No password"
                    value={sharePassword}
                    onChange={(e) => setSharePassword(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div className="cl-section-title" style={{ marginTop: 0 }}>Max Downloads</div>
                    <select
                      className="cl-input"
                      value={shareMaxDownloads}
                      onChange={(e) => setShareMaxDownloads(e.target.value)}
                    >
                      <option value="">Unlimited</option>
                      <option value="1">1x (Burn after download)</option>
                      <option value="5">5 downloads</option>
                      <option value="10">10 downloads</option>
                    </select>
                  </div>
                  <div>
                    <div className="cl-section-title" style={{ marginTop: 0 }}>Expires In</div>
                    <select
                      className="cl-input"
                      value={shareExpiresHours}
                      onChange={(e) => setShareExpiresHours(e.target.value)}
                    >
                      <option value="">Never</option>
                      <option value="1">1 hour</option>
                      <option value="24">24 hours</option>
                      <option value="168">7 days</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                  <button type="button" className="cl-btn" onClick={() => setShareTarget(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="cl-btn cl-btn-primary">
                    <Link2 size={15} /> Create Link
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Polished 2-Column Settings Modal */}
      {showSettings && (
        <div className="cl-modal-backdrop" onClick={() => setShowSettings(false)}>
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
                      {['light', 'dark', 'agartha'].map((preset) => (
                        <button
                          key={preset}
                          className={`cl-btn ${theme === preset ? 'cl-btn-primary' : ''}`}
                          onClick={() => {
                            setTheme(preset);
                            setAccent('');
                          }}
                        >
                          {preset.charAt(0).toUpperCase() + preset.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="cl-settings-card">
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Accent Color</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="color"
                        value={accent || '#1a73e8'}
                        onChange={(e) => setAccent(e.target.value)}
                      />
                      <span style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>
                        {accent || 'Using theme default'}
                      </span>
                      {accent && (
                        <button className="cl-btn" onClick={() => setAccent('')}>
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {user.is_admin && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                      <span style={{ fontSize: '0.82rem', color: 'var(--cl-text-muted)' }}>
                        {themeSavedMsg || 'Applies across all devices'}
                      </span>
                      <button className="cl-btn cl-btn-primary" onClick={handleSaveThemeToServer}>
                        Save to Server
                      </button>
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
                        Save to Server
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
                        </div>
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
                    ))}
                  </div>
                </>
              )}

              {settingsTab === 'about' && (
                <div className="cl-settings-card">
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>CloudLoom v0.2.0</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--cl-text-muted)', lineHeight: 1.6 }}>
                    Signed in as <strong style={{ color: 'var(--cl-text)' }}>{user.username}</strong>
                    {user.is_admin ? ' (Admin)' : ''}.<br />
                    Open-source self-hosted cloud storage — zero paywalls, zero bloat.
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
