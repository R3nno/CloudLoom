import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  Copy,
  Download,
  FileText,
  Film,
  Folder,
  FolderPlus,
  Home,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Link2,
  List,
  Lock,
  Music,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  createFolder,
  createShareLink,
  deleteFromTrash,
  deleteItem,
  fetchShares,
  fetchStorage,
  fetchTrash,
  formatBytes,
  getDownloadUrl,
  getFullShareUrl,
  isImageFile,
  restoreFromTrash,
  revokeShareLink,
  uploadFile,
} from './api';

export default function App() {
  const [currentFolder, setCurrentFolder] = useState('');
  const [category, setCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [items, setItems] = useState([]);
  const [trashItems, setTrashItems] = useState([]);
  const [shareLinks, setShareLinks] = useState([]);
  const [rootFolders, setRootFolders] = useState([]);
  const [treeExpanded, setTreeExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showInspector, setShowInspector] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Menus & Modals
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('appearance');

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

  useEffect(() => {
    if (category === 'trash') {
      loadTrash();
    } else if (category === 'shared') {
      loadShares();
    } else {
      loadFiles(currentFolder);
    }
  }, [currentFolder, category]);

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
      localStorage.setItem('cl-accent', accent);
    } else {
      document.documentElement.style.removeProperty('--cl-accent');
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
        await uploadFile(file, currentFolder);
      }
      await loadFiles(currentFolder);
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

  return (
    <div className="cl-app" onClick={() => showNewMenu && setShowNewMenu(false)}>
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

        {/* Upper right: ONLY Settings + Profile Picture */}
        <div className="cl-topbar-right">
          <button
            className="cl-icon-btn"
            title="Settings"
            onClick={() => setShowSettings(true)}
          >
            <Settings size={19} />
          </button>
          <button
            className="cl-avatar-btn"
            title="Reno (Admin)"
            onClick={() => {
              setSettingsTab('general');
              setShowSettings(true);
            }}
          >
            R
          </button>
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
              className={`cl-nav-item ${category === 'trash' ? 'active' : ''}`}
              onClick={() => {
                setCategory('trash');
                setCurrentFolder('');
              }}
            >
              <Trash2 size={17} /> Trash
            </button>
          </nav>

          <div className="cl-storage-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Storage</span>
              <span style={{ color: 'var(--cl-accent)' }}>Local</span>
            </div>
            <div className="cl-storage-bar">
              <div className="cl-storage-fill" style={{ width: '12%' }} />
            </div>
            <div style={{ color: 'var(--cl-text-muted)' }}>
              {formatBytes(totalBytes)} used • 100% Free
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
              <button
                className="cl-crumb-btn"
                onClick={() => {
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
                        href={getDownloadUrl(selected.name, currentFolder)}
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
                    const url = getFullShareUrl(s.download_url);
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
                        >
                          <div className="cl-file-header">
                            {isImageFile(file.name) ? (
                              <ImageIcon size={16} color="#ea4335" style={{ flexShrink: 0 }} />
                            ) : (
                              <FileText size={16} color="var(--cl-accent)" style={{ flexShrink: 0 }} />
                            )}
                            <span className="cl-file-name" title={file.name}>
                              {file.name}
                            </span>
                          </div>
                          <div className="cl-file-preview">
                            {isImageFile(file.name) && category !== 'trash' ? (
                              <img src={getDownloadUrl(file.name, currentFolder)} alt={file.name} loading="lazy" />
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
                <img src={getDownloadUrl(selected.name, currentFolder)} alt={selected.name} />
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
                  href={getDownloadUrl(selected.name, currentFolder)}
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
                  value={getFullShareUrl(createdShare.download_url)}
                  onFocus={(e) => e.target.select()}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    className="cl-btn cl-btn-primary"
                    onClick={() => copyText(getFullShareUrl(createdShare.download_url), 'modal')}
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

      {/* Settings Modal (Theme Studio + Custom CSS now live here!) */}
      {showSettings && (
        <div className="cl-modal-backdrop" onClick={() => setShowSettings(false)}>
          <div className="cl-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cl-inspector-header">
              <h3>Settings</h3>
              <button className="cl-icon-btn" onClick={() => setShowSettings(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="cl-preset-row">
              <button
                className={`cl-btn ${settingsTab === 'appearance' ? 'cl-btn-primary' : ''}`}
                onClick={() => setSettingsTab('appearance')}
              >
                Appearance & Custom CSS
              </button>
              <button
                className={`cl-btn ${settingsTab === 'general' ? 'cl-btn-primary' : ''}`}
                onClick={() => setSettingsTab('general')}
              >
                General
              </button>
            </div>

            {settingsTab === 'appearance' ? (
              <>
                <div>
                  <div className="cl-section-title" style={{ marginTop: 0 }}>Theme</div>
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

                <div>
                  <div className="cl-section-title">Accent Color</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="color"
                      value={accent || '#1a73e8'}
                      onChange={(e) => setAccent(e.target.value)}
                    />
                    {accent && (
                      <button className="cl-btn" onClick={() => setAccent('')}>
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div className="cl-section-title">Custom CSS (Live Preview)</div>
                  <textarea
                    className="cl-textarea"
                    placeholder={`.cl-canvas {\n  border-radius: 24px;\n}`}
                    value={customCss}
                    onChange={(e) => setCustomCss(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <div style={{ fontSize: '0.9rem', color: 'var(--cl-text-muted)', lineHeight: 1.6 }}>
                <p><strong style={{ color: 'var(--cl-text)' }}>CloudLoom v0.1.0</strong></p>
                <p>Account management, Admin panel, and Plugin Store settings will live here.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
