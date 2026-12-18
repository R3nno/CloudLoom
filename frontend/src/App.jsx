import React, { useEffect, useRef, useState } from 'react';
import ColorPicker from './components/ColorPicker.jsx';
import MediaPlayer from './components/MediaPlayer.jsx';
import PreviewModal from './components/PreviewModal.jsx';
import ShareModal from './components/ShareModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import ActionModals from './components/ActionModals.jsx';
import ToastItem from './components/ToastItem.jsx';
import SyncModal from './components/SyncModal.jsx';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Code2,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Film,
  Folder,
  FolderPlus,
  FolderUp,
  HardDrive,
  Home,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Link2,
  List,
  Lock,
  LogOut,
  Maximize2,
  Menu,
  Music,
  Palette,
  PanelLeft,
  Pencil,
  PictureInPicture2,
  Pin,
  Pipette,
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
  updateLoom,
  createShareLink,
  createUser,
  deleteFromTrash,
  deleteItem,
  deleteLoom,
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
  moveItem,
  copyItem,
  renameItem,
  restoreFromTrash,
  revokeShareLink,
  saveFileContent,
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
  const [editingLoom, setEditingLoom] = useState(null); // { id, name, description, color }
  const [syncLoom, setSyncLoom] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showLoomColorPicker, setShowLoomColorPicker] = useState(false);
  const [activeMedia, setActiveMedia] = useState(null); // { file, folder, type: 'video'|'audio', mode: 'preview'|'pip' }
  const [toasts, setToasts] = useState([]);
  const [toastPosition, setToastPosition] = useState(() => localStorage.getItem('cl-toast-pos') || 'bottom-right');
  const [uploadProgress, setUploadProgress] = useState(null); // { name, percent, index, total }
  const [transferModal, setTransferModal] = useState(null); // { mode: 'copy'|'move', items: [] }

  function addToast(message) {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message }]);
  }

  function dismissToast(id) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  useEffect(() => {
    localStorage.setItem('cl-toast-pos', toastPosition);
  }, [toastPosition]);
  const [newLoomName, setNewLoomName] = useState('');
  const [newLoomDesc, setNewLoomDesc] = useState('');
  const [newLoomColor, setNewLoomColor] = useState('#6366f1');
  const [category, setCategory] = useState('all');
  const [viewPrefs, setViewPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cl-view-prefs') || '{}');
    } catch {
      return {};
    }
  });
  const viewKey = activeLoom ? `loom:${activeLoom.name}` : `cat:${category}`;
  const viewMode = viewPrefs[viewKey] || (category === 'trash' ? 'list' : 'grid');

  function toggleViewMode() {
    const next = viewMode === 'grid' ? 'list' : 'grid';
    const updated = { ...viewPrefs, [viewKey]: next };
    setViewPrefs(updated);
    localStorage.setItem('cl-view-prefs', JSON.stringify(updated));
  }
  const [items, setItems] = useState([]);
  const [diskStats, setDiskStats] = useState(null);
  const [trashItems, setTrashItems] = useState([]);
  const [shareLinks, setShareLinks] = useState([]);
  const [rootFolders, setRootFolders] = useState([]);
  const [treeExpanded, setTreeExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [selected, setSelected] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [sortBy, setSortBy] = useState('name'); // 'name' | 'size' | 'type'
  const [sortDir, setSortDir] = useState('asc'); // 'asc' | 'desc'
  const [marquee, setMarquee] = useState(null); // { startX, startY, x, y, w, h }
  const contentRef = useRef(null);
  const justMarqueedRef = useRef(false);
  const [inspectorTab, setInspectorTab] = useState('details');
  const [previewFile, setPreviewFile] = useState(null);
  const [previewText, setPreviewText] = useState('');
  const [previewEditing, setPreviewEditing] = useState(false);
  const [previewSaving, setPreviewSaving] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [newNoteName, setNewNoteName] = useState('');
  const [showInspector, setShowInspector] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [draggedItem, setDraggedItem] = useState(null);
  const [dropTargetFolder, setDropTargetFolder] = useState('');

  // Menus & Modals
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [contextMenu, setContextMenu] = useState(null); // { x, y, item }
  const [sidebarMenu, setSidebarMenu] = useState(null); // { x, y, pin?, loom? }
  const [canvasMenu, setCanvasMenu] = useState(null); // { x, y }
  function openSidebarMenu(payload) {
    setContextMenu(null);
    setCanvasMenu(null);
    setSidebarMenu(payload);
  }
  const [confirmDialog, setConfirmDialog] = useState(null); // { title, message, confirmLabel, onConfirm }
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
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
  const [blurEnabled, setBlurEnabled] = useState(() => localStorage.getItem('cl-blur') !== 'off');
  const [animationsEnabled, setAnimationsEnabled] = useState(() => localStorage.getItem('cl-animations') !== 'off');

  // Customizable Sidebar config + inline iOS Files Edit Mode + Color Tags
  const [editingSidebar, setEditingSidebar] = useState(false);
  const [activeTag, setActiveTag] = useState('');
  const [itemTags, setItemTags] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cl-item-tags') || '{}');
    } catch {
      return {};
    }
  });
  const [tagLabels, setTagLabels] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cl-tag-labels') || '{}');
    } catch {
      return {};
    }
  });
  const [hiddenTags, setHiddenTags] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cl-hidden-tags') || '[]');
    } catch {
      return [];
    }
  });
  const [customTags, setCustomTags] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cl-custom-tags') || '[]');
    } catch {
      return [];
    }
  });
  const [showNewTagModal, setShowNewTagModal] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#38bdf8');
  const [renamingTag, setRenamingTag] = useState(null); // { id, label }
  const [renamingItem, setRenamingItem] = useState(null); // { oldName, newName }
  const TAG_PRESETS = [
    { id: 'red', label: tagLabels.red || 'Red', color: '#ef4444' },
    { id: 'orange', label: tagLabels.orange || 'Orange', color: '#f97316' },
    { id: 'yellow', label: tagLabels.yellow || 'Yellow', color: '#eab308' },
    { id: 'green', label: tagLabels.green || 'Green', color: '#22c55e' },
    { id: 'blue', label: tagLabels.blue || 'Blue', color: '#3b82f6' },
    { id: 'purple', label: tagLabels.purple || 'Purple', color: '#a855f7' },
    ...customTags.map((t) => ({ ...t, label: tagLabels[t.id] || t.label })),
  ].filter((t) => !hiddenTags.includes(t.id));

  function handleCreateTag(e) {
    e.preventDefault();
    const label = newTagName.trim();
    if (!label) return;
    const id = `custom-${Date.now()}`;
    const updated = [...customTags, { id, label, color: newTagColor }];
    setCustomTags(updated);
    localStorage.setItem('cl-custom-tags', JSON.stringify(updated));
    setNewTagName('');
    setShowNewTagModal(false);
  }

  function renameTag(tagId, newLabel) {
    const clean = newLabel.trim();
    if (!clean) return;
    setTagLabels((prev) => {
      const updated = { ...prev, [tagId]: clean };
      localStorage.setItem('cl-tag-labels', JSON.stringify(updated));
      return updated;
    });
  }

  function restoreAllTags() {
    setHiddenTags([]);
    localStorage.setItem('cl-hidden-tags', '[]');
  }

  function removeTag(tagId) {
    setHiddenTags((prev) => {
      const updated = [...new Set([...prev, tagId])];
      localStorage.setItem('cl-hidden-tags', JSON.stringify(updated));
      return updated;
    });
    if (activeTag === tagId) setActiveTag('');
  }

  function toggleItemTag(itemName, tagId) {
    setItemTags((prev) => {
      const current = prev[itemName] || [];
      const next = current.includes(tagId)
        ? current.filter((t) => t !== tagId)
        : [...current, tagId];
      const updated = { ...prev, [itemName]: next };
      localStorage.setItem('cl-item-tags', JSON.stringify(updated));
      return updated;
    });
  }

  const defaultSidebar = {
    photos: true,
    videos: true,
    music: true,
    docs: true,
    shared: true,
    looms: true,
    tags: true,
    pinned: [], // [{ label, folder }]
  };
  const [sidebarConfig, setSidebarConfig] = useState(() => {
    try {
      return { ...defaultSidebar, ...JSON.parse(localStorage.getItem('cl-sidebar-cfg') || '{}') };
    } catch {
      return defaultSidebar;
    }
  });
  const [pinLabel, setPinLabel] = useState('');
  const [pinFolder, setPinFolder] = useState('');

  function updateSidebarConfig(patch) {
    setSidebarConfig((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem('cl-sidebar-cfg', JSON.stringify(next));
      return next;
    });
  }

  function handlePinFolder(e) {
    e.preventDefault();
    const folder = pinFolder.trim().replace(/^\/+|\/+$/g, '');
    const label = pinLabel.trim() || folder.split('/').pop();
    if (!folder) return;
    if (sidebarConfig.pinned.some((p) => p.folder === folder)) return;
    updateSidebarConfig({ pinned: [...sidebarConfig.pinned, { label, folder }] });
    setPinLabel('');
    setPinFolder('');
  }

  function handleUnpinFolder(folder) {
    updateSidebarConfig({
      pinned: sidebarConfig.pinned.filter((p) => p.folder !== folder),
    });
  }

  function handleDeleteLoom(loom) {
    setConfirmDialog({
      title: 'Delete Loom',
      message: `Delete Loom "${loom.name}" and its files? This cannot be undone.`,
      confirmLabel: 'Delete Loom',
      onConfirm: async () => {
        try {
          await deleteLoom(loom.id);
          if (activeLoom?.id === loom.id) setActiveLoom(null);
          await loadLoomsList();
        } catch (err) {
          setError(err.message);
        }
      },
    });
  }

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const searchInputRef = useRef(null);

  async function loadFiles(folder = currentFolder, recursive = false) {
    setLoading(true);
    setError('');
    try {
      const data = await fetchStorage(folder, recursive);
      const list = data.files || [];
      setItems(list);
      if (folder === '' && !recursive) {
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

  useEffect(() => {
    function onRefreshUsers() {
      if (user?.is_admin) loadUsers();
    }
    window.addEventListener('cl-refresh-users', onRefreshUsers);
    return () => window.removeEventListener('cl-refresh-users', onRefreshUsers);
  }, [user]);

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

  function handleDeleteUser(id) {
    setConfirmDialog({
      title: 'Delete User',
      message: 'Are you sure you want to delete this user account? This cannot be undone.',
      confirmLabel: 'Delete User',
      onConfirm: async () => {
        setUsersError('');
        try {
          await deleteUser(id);
          await loadUsers();
        } catch (err) {
          setUsersError(err.message);
        }
      },
    });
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

  useEffect(() => {
    document.documentElement.setAttribute('data-blur', blurEnabled ? 'on' : 'off');
    localStorage.setItem('cl-blur', blurEnabled ? 'on' : 'off');
  }, [blurEnabled]);

  useEffect(() => {
    document.documentElement.setAttribute('data-animations', animationsEnabled ? 'on' : 'off');
    localStorage.setItem('cl-animations', animationsEnabled ? 'on' : 'off');
  }, [animationsEnabled]);

  async function handleRevertTheme() {
    setThemeSavedMsg('');
    try {
      const saved = await fetchThemeSettings();
      if (saved) {
        setTheme(saved.theme || 'light');
        setAccent(saved.accent || '');
        setCustomCss(saved.custom_css || '');
        setThemeSavedMsg('Reverted!');
        setTimeout(() => setThemeSavedMsg(''), 1800);
      }
    } catch {
      setThemeSavedMsg('Could not revert');
    }
  }

  async function handleSaveThemeToServer() {
    setThemeSavedMsg('');
    try {
      await saveThemeSettings({ theme, accent, custom_css: customCss });
      setShowSettings(false);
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

  async function loadLoomWorkspace(loom, subfolder = currentFolder) {
    setLoading(true);
    setError('');
    try {
      if (subfolder) {
        const data = await fetchStorage(`.looms/${loom.name}/${subfolder}`);
        setItems(data.files || []);
      } else {
        const data = await fetchLoomFiles(loom.name);
        setItems(data.files || []);
      }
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

  async function handleUpdateLoom(e) {
    e.preventDefault();
    if (!editingLoom || !editingLoom.name.trim()) return;
    setError('');
    try {
      const updated = await updateLoom(
        editingLoom.id,
        editingLoom.name.trim(),
        editingLoom.description || '',
        editingLoom.color || '#6366f1',
      );
      setEditingLoom(null);
      await loadLoomsList();
      if (activeLoom?.id === updated.id) {
        setActiveLoom(updated);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    setSelected(null);
    setSelectedItems([]);
    setMobileSidebarOpen(false);
  }, [currentFolder, category, activeLoom]);

  // Global recursive search across all folders whenever user types in search bar
  useEffect(() => {
    const q = search.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    let cancelled = false;
    fetchStorage('', true)
      .then((data) => {
        if (!cancelled) setSearchResults(data.files || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [search]);

  useEffect(() => {
    if (!user) return;
    loadLoomsList();
  }, [user]);

  useEffect(() => {
    setSelected(null);
    setSelectedItems([]);
    setMobileSidebarOpen(false);
  }, [currentFolder, category, activeLoom]);

  // Global recursive search across all folders whenever user types in search bar
  useEffect(() => {
    const q = search.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    let cancelled = false;
    fetchStorage('', true)
      .then((data) => {
        if (!cancelled) setSearchResults(data.files || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [search]);

  useEffect(() => {
    if (!user) return;
    if (activeLoom) {
      loadLoomWorkspace(activeLoom, currentFolder);
    } else if (category === 'trash') {
      loadTrash();
    } else if (category === 'shared') {
      loadShares();
    } else {
      const isCatFilter = ['photos', 'videos', 'music', 'docs'].includes(category);
      loadFiles(currentFolder, isCatFilter);
    }
  }, [currentFolder, category, user, activeLoom]);

  // Keyboard shortcuts: "/" search, Ctrl+A select all, Ctrl+I toggle Get Info, Esc clear
  useEffect(() => {
    function onKeyDown(e) {
      const inInput =
        document.activeElement.tagName === 'INPUT' ||
        document.activeElement.tagName === 'TEXTAREA';
      if (inInput) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        const list = category === 'trash' ? trashItems : items;
        setSelectedItems(list);
        setSelected(list[0] || null);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setShowInspector((v) => !v);
      } else if (e.code === 'Space' && !showSettings && !shareTarget && !renamingItem && !showFolderModal && !showLoomModal && !editingLoom) {
        if (previewFile || activeMedia?.mode === 'preview') {
          e.preventDefault();
          window.dispatchEvent(new Event('cl-close-preview'));
        } else if (selected && !selected.is_folder && category !== 'trash') {
          e.preventDefault();
          openPreview(selected);
        }
      } else if (e.key === 'F2' && selected && category !== 'trash') {
        e.preventDefault();
        setRenamingItem({ oldName: selected.name, newName: selected.name });
      } else if (e.key === 'Escape') {
        setSelected(null);
        setSelectedItems([]);
        setContextMenu(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [category, trashItems, items, selected, previewFile, activeMedia, showSettings, shareTarget, renamingItem, showFolderModal, showLoomModal, editingLoom]);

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
      await createFolder(newFolderName.trim(), effectiveFolder);
      addToast(`Folder "${newFolderName.trim()}" created!`);
      setNewFolderName('');
      setShowFolderModal(false);
      if (activeLoom) await loadLoomWorkspace(activeLoom, currentFolder);
      else await loadFiles(currentFolder);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUploadFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setError('');
    try {
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        const onProgress = (percent) => {
          setUploadProgress({ name: file.name, percent, index: idx + 1, total: files.length });
        };
        onProgress(0);
        if (activeLoom) {
          await uploadLoomFile(activeLoom.name, file, onProgress);
        } else {
          // Preserve nested folder structure when using Folder Upload
          const relPath = file.webkitRelativePath || '';
          const relDir = relPath.includes('/') ? relPath.split('/').slice(0, -1).join('/') : '';
          const targetFolder = [currentFolder, relDir].filter(Boolean).join('/');
          await uploadFile(file, targetFolder, onProgress);
        }
      }
      setUploadProgress(null);
      addToast(
        files.length === 1
          ? `Uploaded "${files[0].name}"!`
          : `Uploaded ${files.length} files!`,
      );
      if (activeLoom) {
        await loadLoomWorkspace(activeLoom, currentFolder);
      } else {
        await loadFiles(currentFolder);
      }
    } catch (err) {
      setUploadProgress(null);
      setError(err.message);
    }
  }

  function handleDelete(item) {
    if (category === 'trash') {
      setConfirmDialog({
        title: 'Delete Forever',
        message: `Permanently delete "${item.name}"? This cannot be undone.`,
        confirmLabel: 'Delete Forever',
        onConfirm: async () => {
          try {
            await deleteFromTrash(item.name);
            if (selected?.name === item.name) setSelected(null);
            await loadTrash();
          } catch (err) {
            setError(err.message);
          }
        },
      });
      return;
    }
    setConfirmDialog({
      title: 'Move to Trash',
      message: `Move "${item.name}" to Trash? You can restore it anytime.`,
      confirmLabel: 'Move to Trash',
      onConfirm: async () => {
        try {
          if (activeMedia?.file?.name === item.name) {
            setActiveMedia(null);
            await new Promise((r) => setTimeout(r, 120));
          }
          await deleteItem(item.name, effectiveFolder);
          addToast(`Moved "${item.name}" to Trash!`);
          if (selected?.name === item.name) setSelected(null);
          if (activeLoom) await loadLoomWorkspace(activeLoom, currentFolder);
          else await loadFiles(currentFolder);
        } catch (err) {
          setError(err.message);
        }
      },
    });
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

  const effectiveFolder = activeLoom
    ? [`.looms/${activeLoom.name}`, currentFolder].filter(Boolean).join('/')
    : currentFolder;

  async function handleRenameSubmit(e) {
    e.preventDefault();
    if (!renamingItem) return;
    const next = renamingItem.newName.trim();
    if (!next || next === renamingItem.oldName) {
      setRenamingItem(null);
      return;
    }
    setError('');
    try {
      await renameItem(renamingItem.oldName, next, effectiveFolder);
      addToast(`Renamed to "${next}"`);
      setRenamingItem(null);
      setSelected(null);
      setSelectedItems([]);
      if (activeLoom) await loadLoomWorkspace(activeLoom);
      else await loadFiles(currentFolder);
    } catch (err) {
      setError(err.message);
    }
  }

  function getDragBatch() {
    if (!draggedItem) return [];
    if (selectedItems.length > 1 && isItemSelected(draggedItem)) {
      return selectedItems;
    }
    return [draggedItem];
  }

  async function handleDropToPath(destFolder, isCopy = false) {
    const batch = getDragBatch();
    if (batch.length === 0) return;
    const srcFolder = category === 'trash' ? '.trash' : effectiveFolder;
    if (destFolder === srcFolder && !isCopy) return;
    setError('');
    try {
      for (const item of batch) {
        if (isCopy) {
          await copyItem(item.name, item.folder ?? srcFolder, destFolder);
        } else {
          await moveItem(item.name, item.folder ?? srcFolder, destFolder);
        }
      }
      setDraggedItem(null);
      setDropTargetFolder('');
      setSelected(null);
      setSelectedItems([]);
      addToast(
        isCopy
          ? `Copied ${batch.length === 1 ? `"${batch[0].name}"` : `${batch.length} items`}!`
          : `Moved ${batch.length === 1 ? `"${batch[0].name}"` : `${batch.length} items`}!`,
      );
      if (category === 'trash') await loadTrash();
      else if (activeLoom) await loadLoomWorkspace(activeLoom);
      else await loadFiles(currentFolder);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDropIntoFolder(targetFolderName, isCopy = false) {
    const batch = getDragBatch().filter((i) => i.name !== targetFolderName);
    if (batch.length === 0) return;
    setError('');
    try {
      const destFolder = [effectiveFolder, targetFolderName].filter(Boolean).join('/');
      for (const item of batch) {
        if (isCopy) {
          await copyItem(item.name, item.folder ?? effectiveFolder, destFolder);
        } else {
          await moveItem(item.name, item.folder ?? effectiveFolder, destFolder);
        }
      }
      setDraggedItem(null);
      setDropTargetFolder('');
      setSelected(null);
      setSelectedItems([]);
      addToast(
        isCopy
          ? `Copied ${batch.length === 1 ? `"${batch[0].name}"` : `${batch.length} items`} to ${targetFolderName}!`
          : `Moved ${batch.length === 1 ? `"${batch[0].name}"` : `${batch.length} items`} to ${targetFolderName}!`,
      );
      if (activeLoom) await loadLoomWorkspace(activeLoom);
      else await loadFiles(currentFolder);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleTransferTo(destFolder) {
    if (!transferModal) return;
    const { mode, items: batch } = transferModal;
    setTransferModal(null);
    setError('');
    try {
      for (const item of batch) {
        const from = item.folder ?? effectiveFolder;
        if (mode === 'copy') await copyItem(item.name, from, destFolder);
        else await moveItem(item.name, from, destFolder);
      }
      addToast(
        mode === 'copy'
          ? `Copied ${batch.length === 1 ? `"${batch[0].name}"` : `${batch.length} items`}!`
          : `Moved ${batch.length === 1 ? `"${batch[0].name}"` : `${batch.length} items`}!`,
      );
      if (activeLoom) await loadLoomWorkspace(activeLoom);
      else await loadFiles(currentFolder);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleSelectItem(e, item) {
    e.stopPropagation();
    if (e.shiftKey && selected) {
      const startIdx = filtered.findIndex((i) => i.name === selected.name);
      const endIdx = filtered.findIndex((i) => i.name === item.name);
      if (startIdx !== -1 && endIdx !== -1) {
        const range = filtered.slice(Math.min(startIdx, endIdx), Math.max(startIdx, endIdx) + 1);
        setSelectedItems(range);
        return;
      }
    }
    if (e.ctrlKey || e.metaKey) {
      e.stopPropagation();
      setSelectedItems((prev) => {
        const exists = prev.some((i) => i.name === item.name);
        const next = exists ? prev.filter((i) => i.name !== item.name) : [...prev, item];
        setSelected(next[next.length - 1] || null);
        return next;
      });
    } else {
      setSelected(item);
      setSelectedItems([item]);
    }
  }

  function isItemSelected(item) {
    return selectedItems.some((i) => i.name === item.name);
  }

  function handleBulkDelete() {
    const targets = selectedItems.length > 0 ? selectedItems : selected ? [selected] : [];
    if (targets.length === 0) return;
    if (targets.length === 1) {
      handleDelete(targets[0]);
      return;
    }
    const isTrash = category === 'trash';
    setConfirmDialog({
      title: isTrash ? `Delete ${targets.length} Items Forever` : `Move ${targets.length} Items to Trash`,
      message: isTrash
        ? `Permanently delete ${targets.length} selected items? This cannot be undone.`
        : `Move ${targets.length} selected items to Trash?`,
      confirmLabel: isTrash ? 'Delete Forever' : 'Move to Trash',
      onConfirm: async () => {
        try {
          for (const item of targets) {
            if (isTrash) {
              await deleteFromTrash(item.name);
            } else {
              await deleteItem(item.name, effectiveFolder);
            }
          }
          setSelected(null);
          setSelectedItems([]);
          if (isTrash) await loadTrash();
          else if (activeLoom) await loadLoomWorkspace(activeLoom);
          else await loadFiles(currentFolder);
        } catch (err) {
          setError(err.message);
        }
      },
    });
  }

  function handleRestoreAllTrash() {
    if (trashItems.length === 0) return;
    setConfirmDialog({
      title: 'Restore All Items',
      message: `Restore all ${trashItems.length} item${trashItems.length === 1 ? '' : 's'} back to their original folders?`,
      confirmLabel: 'Restore All',
      onConfirm: async () => {
        try {
          for (const item of trashItems) {
            await restoreFromTrash(item.name);
          }
          setSelected(null);
          setSelectedItems([]);
          await loadTrash();
        } catch (err) {
          setError(err.message);
        }
      },
    });
  }

  function handleEmptyTrashAll() {
    if (trashItems.length === 0) return;
    setConfirmDialog({
      title: 'Empty Trash',
      message: `Permanently delete all ${trashItems.length} item${trashItems.length === 1 ? '' : 's'} in Trash? This cannot be undone.`,
      confirmLabel: 'Empty Trash',
      onConfirm: async () => {
        try {
          for (const item of trashItems) {
            await deleteFromTrash(item.name);
          }
          setSelected(null);
          setSelectedItems([]);
          await loadTrash();
        } catch (err) {
          setError(err.message);
        }
      },
    });
  }

  function handleContextMenu(e, item) {
    e.preventDefault();
    e.stopPropagation();
    setCanvasMenu(null);
    setSidebarMenu(null);
    if (!isItemSelected(item)) {
      setSelected(item);
      setSelectedItems([item]);
    }
    const x = Math.min(e.clientX, window.innerWidth - 230);
    const y = Math.min(e.clientY, window.innerHeight - 280);
    setContextMenu({ x, y, item });
  }

  async function openPreview(file, startEditing = false, event = null) {
    if (file.is_folder || category === 'trash') return;
    let origin = { x: 0, y: 24 };
    const rect = event?.currentTarget?.getBoundingClientRect?.();
    if (rect) {
      origin = {
        x: Math.round(rect.left + rect.width / 2 - window.innerWidth / 2),
        y: Math.round(rect.top + rect.height / 2 - window.innerHeight / 2),
      };
    }
    if (isVideoFile(file.name) || isAudioFile(file.name)) {
      const folder = file.folder ?? effectiveFolder;
      setPreviewFile(null);
      setActiveMedia((prev) => {
        if (prev && prev.file.name === file.name && (prev.folder || '') === (folder || '')) {
          return { ...prev, mode: 'preview', origin };
        }
        return {
          file,
          folder,
          type: isVideoFile(file.name) ? 'video' : 'audio',
          mode: 'preview',
          origin,
        };
      });
      return;
    }
    setPreviewFile({ ...file, _origin: origin });
    setPreviewText('');
    setPreviewEditing(startEditing);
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

  async function handleSaveNote() {
    if (!previewFile) return;
    setPreviewSaving(true);
    setPreviewError('');
    try {
      await saveFileContent(previewFile.name, previewText, effectiveFolder);
      setPreviewEditing(false);
      if (activeLoom) {
        await loadLoomWorkspace(activeLoom);
      } else {
        await loadFiles(currentFolder);
      }
    } catch (err) {
      setPreviewError(err.message);
    } finally {
      setPreviewSaving(false);
    }
  }

  async function handleCreateNote(e) {
    e.preventDefault();
    let name = newNoteName.trim();
    if (!name) return;
    if (!/\.(md|txt)$/i.test(name)) name += '.md';
    setError('');
    try {
      await saveFileContent(name, `# ${name.replace(/\.(md|txt)$/i, '')}\n\n`, effectiveFolder);
      setNewNoteName('');
      setShowNoteModal(false);
      if (activeLoom) {
        await loadLoomWorkspace(activeLoom);
      } else {
        await loadFiles(currentFolder);
      }
      openPreview({ name, is_folder: false, size_bytes: 0 }, true);
    } catch (err) {
      setError(err.message);
    }
  }

  function matchesCategory(item) {
    if (activeTag) {
      return (itemTags[item.name] || []).includes(activeTag);
    }
    if (category === 'all' || category === 'trash') return true;
    if (category === 'shared') return false;
    if (item.is_folder) return false;
    if (category === 'photos') return isImageFile(item.name);
    if (category === 'videos') return /\.(mp4|mkv|webm|mov|avi)$/i.test(item.name);
    if (category === 'music') return /\.(mp3|wav|flac|ogg|m4a)$/i.test(item.name);
    if (category === 'docs') return /\.(txt|md|pdf|docx?|xlsx?|pptx?|csv)$/i.test(item.name);
    return true;
  }

  function toggleSort(field) {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  }

  function handleMarqueeStart(e) {
    if (e.button !== 0) return;
    if (e.target.closest('.cl-file-card, .cl-folder-card, .cl-list-row, button, a, input')) return;
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    function onMove(ev) {
      const bounds = contentRef.current?.getBoundingClientRect();
      const clampedX = bounds
        ? Math.max(bounds.left, Math.min(bounds.right, ev.clientX))
        : ev.clientX;
      const clampedY = bounds
        ? Math.max(bounds.top, Math.min(bounds.bottom, ev.clientY))
        : ev.clientY;
      const dx = clampedX - startX;
      const dy = clampedY - startY;
      if (!moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      moved = true;
      const rect = {
        x: Math.min(startX, clampedX),
        y: Math.min(startY, clampedY),
        w: Math.abs(dx),
        h: Math.abs(dy),
      };
      setMarquee(rect);

      // Find every item card/row intersecting the marquee rectangle
      if (contentRef.current) {
        const nodes = contentRef.current.querySelectorAll('[data-item-name]');
        const hitNames = new Set();
        nodes.forEach((node) => {
          const b = node.getBoundingClientRect();
          const overlaps =
            b.left < rect.x + rect.w &&
            b.right > rect.x &&
            b.top < rect.y + rect.h &&
            b.bottom > rect.y;
          if (overlaps) hitNames.add(node.getAttribute('data-item-name'));
        });
        const list = category === 'trash' ? trashItems : items;
        const hits = list.filter((i) => hitNames.has(i.name));
        setSelectedItems(hits);
        setSelected(hits[hits.length - 1] || null);
      }
    }

    function onUp() {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      if (moved) {
        justMarqueedRef.current = true;
        setTimeout(() => {
          justMarqueedRef.current = false;
        }, 50);
      }
      setMarquee(null);
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  const activeList = search.trim() && searchResults !== null
    ? searchResults
    : category === 'trash'
      ? trashItems
      : items;
  const filtered = activeList
    .filter(
      (item) =>
        item.name.toLowerCase().includes(search.toLowerCase()) &&
        (search.trim() ? true : matchesCategory(item)),
    )
    .sort((a, b) => {
      if (a.is_folder !== b.is_folder) return a.is_folder ? -1 : 1;
      let cmp = 0;
      if (sortBy === 'size') {
        cmp = (a.size_bytes || 0) - (b.size_bytes || 0);
      } else if (sortBy === 'location') {
        cmp = (a.original_folder || '').localeCompare(b.original_folder || '');
      } else if (sortBy === 'deleted_at') {
        cmp = (a.deleted_at || '').localeCompare(b.deleted_at || '');
      } else if (sortBy === 'type') {
        const extA = a.is_folder ? '' : (a.name.split('.').pop() || '').toLowerCase();
        const extB = b.is_folder ? '' : (b.name.split('.').pop() || '').toLowerCase();
        cmp = extA.localeCompare(extB);
      } else {
        cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  const folders = filtered.filter((i) => i.is_folder);
  const files = filtered.filter((i) => !i.is_folder);
  const totalBytes = items.reduce((sum, i) => sum + (i.size_bytes || 0), 0);

  // Public Share Download Page (no login required!)
  if (shareToken) {
    return (
      <div className="cl-modal-backdrop" style={{ background: 'var(--cl-bg)' }}>
        <div className="cl-modal" style={{ maxWidth: 420 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo.png" alt="CloudLoom" style={{ width: 32, height: 32, borderRadius: 8 }} />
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
            <img src="/logo.png" alt="CloudLoom" style={{ width: 32, height: 32, borderRadius: 8 }} />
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
        if (contextMenu) setContextMenu(null);
        if (sidebarMenu) setSidebarMenu(null);
        if (canvasMenu) setCanvasMenu(null);
      }}
    >
      {/* Global Topbar */}
      <header className="cl-topbar">
        <button
          type="button"
          className="cl-icon-btn cl-mobile-menu-btn"
          aria-label="Toggle menu"
          onClick={() => setMobileSidebarOpen((v) => !v)}
        >
          <Menu size={20} />
        </button>
        <div className="cl-brand">
          <img src="/logo.png" alt="CloudLoom" style={{ width: 32, height: 32, borderRadius: 8 }} />
          <span className="cl-brand-text">CloudLoom</span>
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
                  setShowFolderModal(true);
                }}
              >
                <FolderPlus size={16} /> New Folder
              </button>

              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />

              <button
                className="cl-nav-item"
                onClick={() => {
                  setShowNewMenu(false);
                  fileInputRef.current?.click();
                }}
              >
                <Upload size={16} /> File Upload
              </button>
              <button
                className="cl-nav-item"
                onClick={() => {
                  setShowNewMenu(false);
                  folderInputRef.current?.click();
                }}
              >
                <FolderUp size={16} /> Folder Upload
              </button>

              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />

              <button
                className="cl-nav-item"
                onClick={() => {
                  setShowNewMenu(false);
                  setShowNoteModal(true);
                }}
              >
                <FilePlus2 size={16} /> New Note (.md)
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              const snapshot = Array.from(e.target.files || []);
              e.target.value = '';
              handleUploadFiles(snapshot);
            }}
          />
          <input
            ref={folderInputRef}
            type="file"
            webkitdirectory=""
            directory=""
            multiple
            hidden
            onChange={(e) => {
              const snapshot = Array.from(e.target.files || []);
              e.target.value = '';
              handleUploadFiles(snapshot);
            }}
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
                  CloudLoom v0.3.0
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="cl-body">
        {mobileSidebarOpen && (
          <div className="cl-mobile-backdrop" onClick={() => setMobileSidebarOpen(false)} />
        )}
        {/* Sidebar with iOS Files-style inline Edit Mode + Drag-to-Pin + Right-Click */}
        <aside
          className={`cl-sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}
          onContextMenu={(e) => {
            e.preventDefault();
            openSidebarMenu({
              x: Math.min(e.clientX, window.innerWidth - 210),
              y: Math.min(e.clientY, window.innerHeight - 180),
            });
          }}
          onDragOver={(e) => {
            const batch = getDragBatch().filter((i) => i.is_folder);
            if (batch.length === 0) return;
            e.preventDefault();
          }}
          onDrop={(e) => {
            const batch = getDragBatch().filter((i) => i.is_folder);
            if (batch.length === 0) return;
            e.preventDefault();
            const existing = new Set(sidebarConfig.pinned.map((p) => p.folder));
            const nextPins = [...sidebarConfig.pinned];
            for (const item of batch) {
              const fullPath = [item.folder ?? effectiveFolder, item.name].filter(Boolean).join('/');
              if (!existing.has(fullPath)) {
                existing.add(fullPath);
                nextPins.push({ label: item.name, folder: fullPath });
              }
            }
            updateSidebarConfig({ pinned: nextPins });
            setDraggedItem(null);
            setDropTargetFolder('');
          }}
        >
          <nav className="cl-nav">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px 6px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--cl-text-muted)' }}>
                Browse
              </span>
              <button
                className={`cl-icon-btn ${editingSidebar ? 'cl-btn-primary' : ''}`}
                style={{ width: 26, height: 26, borderRadius: '50%' }}
                title={editingSidebar ? 'Done editing sidebar' : 'Edit sidebar'}
                onClick={() => setEditingSidebar((v) => !v)}
              >
                {editingSidebar ? <Check size={14} /> : <Pencil size={13} />}
              </button>
            </div>

            <div
              className={`cl-tree-root ${category === 'all' && currentFolder === '' && !activeLoom && !activeTag ? 'active' : ''}`}
              style={dropTargetFolder === '__root__' ? { outline: '2px solid var(--cl-accent)' } : undefined}
              onDragOver={(e) => {
                if (!draggedItem) return;
                e.preventDefault();
                setDropTargetFolder('__root__');
              }}
              onDragLeave={() => setDropTargetFolder('')}
              onDrop={(e) => {
                if (!draggedItem) return;
                e.preventDefault();
                handleDropToPath('', e.ctrlKey || e.metaKey);
              }}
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
                  setActiveTag('');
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
                    style={dropTargetFolder === `side:${folder.name}` ? { outline: '2px solid var(--cl-accent)' } : undefined}
                    onDragOver={(e) => {
                      if (!draggedItem) return;
                      e.preventDefault();
                      setDropTargetFolder(`side:${folder.name}`);
                    }}
                    onDragLeave={() => setDropTargetFolder('')}
                    onDrop={(e) => {
                      if (!draggedItem) return;
                      e.preventDefault();
                      handleDropToPath(folder.name, e.ctrlKey || e.metaKey);
                    }}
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

            {sidebarConfig.pinned.map((pin) => (
              <div key={pin.folder} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  className={`cl-nav-item ${!activeLoom && !activeTag && category === 'all' && currentFolder === pin.folder ? 'active' : ''}`}
                  style={{ flex: 1, ...(dropTargetFolder === `pin:${pin.folder}` ? { outline: '2px solid var(--cl-accent)' } : {}) }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openSidebarMenu({
                      x: Math.min(e.clientX, window.innerWidth - 210),
                      y: Math.min(e.clientY, window.innerHeight - 180),
                      pin,
                    });
                  }}
                  onDragOver={(e) => {
                    if (!draggedItem || draggedItem.is_folder) return;
                    e.preventDefault();
                    e.stopPropagation();
                    setDropTargetFolder(`pin:${pin.folder}`);
                  }}
                  onDragLeave={() => setDropTargetFolder('')}
                  onDrop={(e) => {
                    if (!draggedItem || draggedItem.is_folder) return;
                    e.preventDefault();
                    e.stopPropagation();
                    handleDropToPath(pin.folder, e.ctrlKey || e.metaKey);
                  }}
                  onClick={() => {
                    setActiveLoom(null);
                    setActiveTag('');
                    setCategory('all');
                    setCurrentFolder(pin.folder);
                  }}
                >
                  <Folder size={16} fill="currentColor" style={{ opacity: 0.8 }} />
                  <span className="cl-folder-name">{pin.label}</span>
                </button>
                {editingSidebar && (
                  <button
                    className="cl-icon-btn"
                    style={{ width: 24, height: 24, color: 'var(--cl-danger)' }}
                    title="Unpin"
                    onClick={() => handleUnpinFolder(pin.folder)}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            ))}

            {[
              { key: 'photos', label: 'Photos', icon: <ImageIcon size={17} /> },
              { key: 'videos', label: 'Videos', icon: <Film size={17} /> },
              { key: 'music', label: 'Music', icon: <Music size={17} /> },
              { key: 'docs', label: 'Documents', icon: <FileText size={17} /> },
            ].map((cat) =>
              editingSidebar ? (
                <div key={cat.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 8px', fontSize: '0.84rem', color: 'var(--cl-text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{cat.icon} {cat.label}</span>
                  <button
                    type="button"
                    className={`cl-switch ${sidebarConfig[cat.key] ? 'on' : ''}`}
                    style={{ transform: 'scale(0.8)', transformOrigin: 'right center' }}
                    onClick={() => updateSidebarConfig({ [cat.key]: !sidebarConfig[cat.key] })}
                  >
                    <span>I</span>
                    <span>O</span>
                    <span className="cl-switch-thumb" />
                  </button>
                </div>
              ) : sidebarConfig[cat.key] ? (
                <button
                  key={cat.key}
                  className={`cl-nav-item ${!activeLoom && !activeTag && category === cat.key ? 'active' : ''}`}
                  onClick={() => {
                    setActiveLoom(null);
                    setActiveTag('');
                    setCategory(cat.key);
                    setCurrentFolder('');
                  }}
                >
                  {cat.icon} {cat.label}
                </button>
              ) : null,
            )}
            <button
              className={`cl-nav-item ${!activeLoom && category === 'trash' ? 'active' : ''}`}
              style={dropTargetFolder === '__trash__' ? { outline: '2px solid var(--cl-danger)' } : undefined}
              onDragOver={(e) => {
                if (!draggedItem) return;
                e.preventDefault();
                setDropTargetFolder('__trash__');
              }}
              onDragLeave={() => setDropTargetFolder('')}
              onDrop={async (e) => {
                const batch = getDragBatch();
                if (batch.length === 0) return;
                e.preventDefault();
                setDraggedItem(null);
                setDropTargetFolder('');
                try {
                  for (const item of batch) {
                    await deleteItem(item.name, item.folder ?? effectiveFolder);
                  }
                  setSelected(null);
                  setSelectedItems([]);
                  if (activeLoom) await loadLoomWorkspace(activeLoom);
                  else await loadFiles(currentFolder);
                } catch (err) {
                  setError(err.message);
                }
              }}
              onClick={() => {
                setActiveLoom(null);
                setCategory('trash');
                setCurrentFolder('');
              }}
            >
              <Trash2 size={17} /> Trash
            </button>

            {(sidebarConfig.looms || editingSidebar) && (
              <>
                <div className="cl-nav-divider" />

                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 10px' }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openSidebarMenu({
                      x: Math.min(e.clientX, window.innerWidth - 210),
                      y: Math.min(e.clientY, window.innerHeight - 160),
                      section: 'looms',
                    });
                  }}
                >
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--cl-text-muted)' }}>
                    Looms
                  </span>
                  {editingSidebar ? (
                    <button
                      type="button"
                      className={`cl-switch ${sidebarConfig.looms ? 'on' : ''}`}
                      style={{ transform: 'scale(0.75)', transformOrigin: 'right center' }}
                      onClick={() => updateSidebarConfig({ looms: !sidebarConfig.looms })}
                    >
                      <span>I</span>
                      <span>O</span>
                      <span className="cl-switch-thumb" />
                    </button>
                  ) : (
                    <button
                      className="cl-icon-btn"
                      style={{ width: 24, height: 24 }}
                      title="Create new Loom workspace"
                      onClick={() => setShowLoomModal(true)}
                    >
                      <Plus size={14} />
                    </button>
                  )}
                </div>

                {sidebarConfig.looms && (
                  <button
                    className={`cl-nav-item ${!activeLoom && !activeTag && category === 'shared' ? 'active' : ''}`}
                    onClick={() => {
                      setActiveLoom(null);
                      setActiveTag('');
                      setCategory('shared');
                      setCurrentFolder('');
                    }}
                  >
                    <Users size={16} /> Shared with me
                  </button>
                )}

                {sidebarConfig.looms && looms.map((loom) => (
                  <div key={loom.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      className={`cl-nav-item ${activeLoom?.id === loom.id ? 'active' : ''}`}
                      style={{ flex: 1, ...(dropTargetFolder === `loom:${loom.name}` ? { outline: '2px solid var(--cl-accent)' } : {}) }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openSidebarMenu({
                          x: Math.min(e.clientX, window.innerWidth - 210),
                          y: Math.min(e.clientY, window.innerHeight - 160),
                          section: 'looms',
                          loom,
                        });
                      }}
                      onDragOver={(e) => {
                        if (!draggedItem) return;
                        e.preventDefault();
                        setDropTargetFolder(`loom:${loom.name}`);
                      }}
                      onDragLeave={() => setDropTargetFolder('')}
                      onDrop={(e) => {
                        if (!draggedItem) return;
                        e.preventDefault();
                        handleDropToPath(`.looms/${loom.name}`, e.ctrlKey || e.metaKey);
                      }}
                      onClick={() => {
                        setActiveLoom(loom);
                        setActiveTag('');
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
                    {editingSidebar && (
                      <button
                        className="cl-icon-btn"
                        style={{ width: 24, height: 24, color: 'var(--cl-danger)' }}
                        title="Delete Loom"
                        onClick={() => handleDeleteLoom(loom)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </>
            )}

            {/* iOS Files-style Color Tags section */}
            {(sidebarConfig.tags || editingSidebar) && (
              <>
                <div className="cl-nav-divider" />
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 10px' }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openSidebarMenu({
                      x: Math.min(e.clientX, window.innerWidth - 210),
                      y: Math.min(e.clientY, window.innerHeight - 160),
                      section: 'tags',
                    });
                  }}
                >
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--cl-text-muted)' }}>
                    Tags
                  </span>
                  {editingSidebar && (
                    <button
                      type="button"
                      className={`cl-switch ${sidebarConfig.tags ? 'on' : ''}`}
                      style={{ transform: 'scale(0.75)', transformOrigin: 'right center' }}
                      onClick={() => updateSidebarConfig({ tags: !sidebarConfig.tags })}
                    >
                      <span>I</span>
                      <span>O</span>
                      <span className="cl-switch-thumb" />
                    </button>
                  )}
                </div>
                {sidebarConfig.tags && TAG_PRESETS.map((tag) => (
                  <button
                    key={tag.id}
                    className={`cl-nav-item ${activeTag === tag.id ? 'active' : ''}`}
                    style={{ padding: '6px 12px', fontSize: '0.84rem' }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openSidebarMenu({
                        x: Math.min(e.clientX, window.innerWidth - 210),
                        y: Math.min(e.clientY, window.innerHeight - 180),
                        section: 'tags',
                        tag,
                      });
                    }}
                    onClick={() => {
                      setActiveLoom(null);
                      setCategory('all');
                      setCurrentFolder('');
                      setActiveTag(activeTag === tag.id ? '' : tag.id);
                    }}
                  >
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: tag.color, flexShrink: 0 }} />
                    <span>{tag.label}</span>
                  </button>
                ))}
              </>
            )}
          </nav>

          <div
            className="cl-storage-card"
            title={diskStats ? `${formatBytes(diskStats.free_bytes)} free of ${formatBytes(diskStats.total_bytes)}` : undefined}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Cloud size={15} style={{ color: 'var(--cl-accent)' }} /> Storage
              </span>
              <span style={{ fontSize: '0.76rem', color: 'var(--cl-text-muted)' }}>
                {diskStats ? `${diskStats.percent_used}%` : 'Local'}
              </span>
            </div>
            <div className="cl-storage-bar" style={{ height: 5 }}>
              <div
                className="cl-storage-fill"
                style={{ width: `${diskStats ? Math.min(100, diskStats.percent_used) : 0}%` }}
              />
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--cl-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {diskStats
                ? `${formatBytes(diskStats.used_bytes)} of ${formatBytes(diskStats.total_bytes)} used`
                : `${formatBytes(totalBytes)} used`}
            </div>
          </div>
        </aside>

        {/* Rounded Main File Canvas */}
        <main
          className={`cl-canvas ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            if (draggedItem) return;
            if (!e.dataTransfer.types.includes('Files')) return;
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            if (draggedItem) return;
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files?.length) {
              handleUploadFiles(Array.from(e.dataTransfer.files));
            }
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
                    className={`cl-crumb-btn ${!currentFolder && category === 'all' ? 'current' : ''}`}
                    onClick={() => {
                      setActiveLoom(null);
                      setCurrentFolder('');
                      setCategory('all');
                      setSelected(null);
                    }}
                  >
                    <Home size={15} /> My Files
                  </button>
                  {currentFolder &&
                    currentFolder.split('/').map((segment, idx, arr) => {
                      const pathUpTo = arr.slice(0, idx + 1).join('/');
                      const isLast = idx === arr.length - 1;
                      return (
                        <React.Fragment key={pathUpTo}>
                          <ChevronRight size={14} color="var(--cl-text-muted)" style={{ flexShrink: 0 }} />
                          <button
                            className={`cl-crumb-btn ${isLast ? 'current' : ''}`}
                            onClick={() => {
                              setCurrentFolder(pathUpTo);
                              setSelected(null);
                            }}
                          >
                            {segment}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  {category !== 'all' && (
                    <>
                      <ChevronRight size={14} color="var(--cl-text-muted)" style={{ flexShrink: 0 }} />
                      <span className="cl-crumb-btn current" style={{ textTransform: 'capitalize', cursor: 'default' }}>
                        {category}
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            {category === 'trash' && trashItems.length > 0 && selectedItems.length <= 1 && (
              <>
                <button
                  className="cl-tool-btn"
                  onClick={handleRestoreAllTrash}
                >
                  <RotateCcw size={15} /> Restore all
                </button>
                <button
                  className="cl-tool-btn"
                  style={{ color: 'var(--cl-danger)' }}
                  onClick={handleEmptyTrashAll}
                >
                  <Trash2 size={15} /> Empty Trash
                </button>
              </>
            )}

            {selectedItems.length > 1 ? (
              <button
                className="cl-tool-btn"
                style={{ color: 'var(--cl-danger)' }}
                onClick={handleBulkDelete}
              >
                <Trash2 size={15} /> Delete
              </button>
            ) : selected && (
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
                        href={getDownloadUrl(selected.name, selected.folder ?? effectiveFolder)}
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

            {activeLoom && (
              <button
                className="cl-tool-btn"
                title="Sync this Loom via WebDAV"
                onClick={() => setSyncLoom(activeLoom)}
              >
                <HardDrive size={15} /> Sync
              </button>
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
              title="Sort items"
              onClick={() => toggleSort(sortBy === 'name' ? 'size' : sortBy === 'size' ? 'type' : 'name')}
            >
              Sort: {sortBy.charAt(0).toUpperCase() + sortBy.slice(1)} {sortDir === 'asc' ? '↑' : '↓'}
            </button>
            <button
              className="cl-tool-btn"
              onClick={toggleViewMode}
            >
              {viewMode === 'grid' ? <List size={15} /> : <LayoutGrid size={15} />}
              {viewMode === 'grid' ? 'List' : 'Grid'}
            </button>
          </div>

          <div
            ref={contentRef}
            className="cl-content"
            style={{ userSelect: marquee ? 'none' : 'auto' }}
            onMouseDown={handleMarqueeStart}
            onContextMenu={(e) => {
              if (e.target.closest('.cl-file-card, .cl-folder-card, .cl-list-row')) return;
              e.preventDefault();
              setContextMenu(null);
              setSidebarMenu(null);
              setCanvasMenu({
                x: Math.min(e.clientX, window.innerWidth - 220),
                y: Math.min(e.clientY, window.innerHeight - 240),
              });
            }}
            onClick={(e) => {
              if (justMarqueedRef.current) return;
              if (e.target.closest('.cl-file-card, .cl-folder-card, .cl-list-row')) return;
              setSelected(null);
              setSelectedItems([]);
            }}
          >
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
            <img src="/logo.png" alt="CloudLoom" style={{ width: 32, height: 32, borderRadius: 8 }} />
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
            <img src="/logo.png" alt="CloudLoom" style={{ width: 32, height: 32, borderRadius: 8 }} />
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
                {category === 'trash' ? (
                  <div className="cl-list-header" style={{ gridTemplateColumns: '1.4fr 1.1fr 145px 95px 85px' }}>
                    <span className="cl-sort-col" onClick={() => toggleSort('name')}>
                      Name {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                    <span className="cl-sort-col" onClick={() => toggleSort('location')}>
                      Original Location {sortBy === 'location' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                    <span className="cl-sort-col" onClick={() => toggleSort('deleted_at')}>
                      Date Deleted {sortBy === 'deleted_at' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                    <span className="cl-sort-col" onClick={() => toggleSort('size')}>
                      Size {sortBy === 'size' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                    <span className="cl-sort-col" onClick={() => toggleSort('type')}>
                      Item type {sortBy === 'type' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                  </div>
                ) : (
                  <div className="cl-list-header">
                    <span className="cl-sort-col" onClick={() => toggleSort('name')}>
                      Name {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                    <span className="cl-sort-col" onClick={() => toggleSort('size')}>
                      Size {sortBy === 'size' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                    <span className="cl-sort-col" onClick={() => toggleSort('type')}>
                      Type {sortBy === 'type' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </span>
                  </div>
                )}
                {filtered.map((item) => (
                  <div
                    key={item.name}
                    data-item-name={item.name}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', item.name);
                      e.dataTransfer.effectAllowed = 'move';
                      setDraggedItem(item);
                    }}
                    onDragEnd={() => {
                      setDraggedItem(null);
                      setDropTargetFolder('');
                    }}
                    className={`cl-list-row ${isItemSelected(item) ? 'selected' : ''}`}
                    style={category === 'trash' ? { gridTemplateColumns: '1.4fr 1.1fr 145px 95px 85px' } : undefined}
                    onClick={(e) => handleSelectItem(e, item)}
                    onContextMenu={(e) => handleContextMenu(e, item)}
                    onDoubleClick={() => {
                      if (item.is_folder) {
                        setCurrentFolder(currentFolder ? `${currentFolder}/${item.name}` : item.name);
                        setSelected(null);
                      } else {
                        openPreview(item, false, e);
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      {item.is_folder ? (
                        <Folder size={18} color="var(--cl-accent)" />
                      ) : isImageFile(item.name) ? (
                        <ImageIcon size={18} color="#ea4335" />
                      ) : (
                        <FileText size={18} color="var(--cl-text-muted)" />
                      )}
                      <span className="cl-folder-name">{item.name}</span>
                    </div>
                    {category === 'trash' && (
                      <>
                        <span className="cl-folder-name" style={{ color: 'var(--cl-text-muted)', fontSize: '0.82rem' }}>
                          {item.original_folder ? `My Files / ${item.original_folder}` : 'My Files'}
                        </span>
                        <span style={{ color: 'var(--cl-text-muted)', fontSize: '0.8rem' }}>
                          {item.deleted_at ? new Date(item.deleted_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                        </span>
                      </>
                    )}
                    <span style={{ color: 'var(--cl-text-muted)' }}>
                      {item.is_folder ? 'Folder' : formatBytes(item.size_bytes)}
                    </span>
                    <span style={{ color: 'var(--cl-text-muted)' }}>
                      {item.is_folder ? 'Folder' : item.name.split('.').pop()?.toUpperCase()}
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
                          data-item-name={folder.name}
                          draggable={category !== 'trash'}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', folder.name);
                            e.dataTransfer.effectAllowed = 'move';
                            setDraggedItem(folder);
                          }}
                          onDragEnd={() => {
                            setDraggedItem(null);
                            setDropTargetFolder('');
                          }}
                          className={`cl-folder-card ${
                            isItemSelected(folder) || dropTargetFolder === folder.name ? 'selected' : ''
                          }`}
                          onClick={(e) => handleSelectItem(e, folder)}
                          onContextMenu={(e) => handleContextMenu(e, folder)}
                          onDragOver={(e) => {
                            if (!draggedItem || draggedItem.name === folder.name) return;
                            e.preventDefault();
                            setDropTargetFolder(folder.name);
                          }}
                          onDragLeave={() => setDropTargetFolder('')}
                          onDrop={(e) => {
                            if (!draggedItem) return;
                            e.preventDefault();
                            e.stopPropagation();
                            handleDropIntoFolder(folder.name, e.ctrlKey || e.metaKey);
                          }}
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
                          data-item-name={file.name}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', file.name);
                            e.dataTransfer.effectAllowed = 'move';
                            setDraggedItem(file);
                          }}
                          onDragEnd={() => {
                            setDraggedItem(null);
                            setDropTargetFolder('');
                          }}
                          className={`cl-file-card ${isItemSelected(file) ? 'selected' : ''}`}
                          onClick={(e) => handleSelectItem(e, file)}
                          onContextMenu={(e) => handleContextMenu(e, file)}
                          onDoubleClick={(e) => openPreview(file, false, e)}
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
                              <img src={getDownloadUrl(file.name, file.folder ?? effectiveFolder, true)} alt={file.name} loading="lazy" />
                            ) : isVideoFile(file.name) && category !== 'trash' ? (
                              <video
                                src={getDownloadUrl(file.name, file.folder ?? effectiveFolder)}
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

            <div className="cl-preset-row" style={{ borderBottom: '1px solid var(--cl-border)', paddingBottom: 10 }}>
              <button
                className={`cl-btn ${inspectorTab === 'details' ? 'cl-btn-primary' : ''}`}
                style={{ flex: 1, padding: '6px 10px' }}
                onClick={() => setInspectorTab('details')}
              >
                Details
              </button>
              <button
                className={`cl-btn ${inspectorTab === 'activity' ? 'cl-btn-primary' : ''}`}
                style={{ flex: 1, padding: '6px 10px' }}
                onClick={() => setInspectorTab('activity')}
              >
                Activity
              </button>
            </div>

            {inspectorTab === 'details' ? (
              <>
                <div className="cl-inspector-preview">
                  {selected.is_folder ? (
                    <Folder size={52} color="var(--cl-accent)" />
                  ) : isImageFile(selected.name) && category !== 'trash' ? (
                    <img src={getDownloadUrl(selected.name, selected.folder ?? effectiveFolder, true)} alt={selected.name} />
                  ) : isVideoFile(selected.name) && category !== 'trash' ? (
                    <video src={getDownloadUrl(selected.name, selected.folder ?? effectiveFolder)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <FileText size={52} color="var(--cl-text-muted)" />
                  )}
                </div>

                <div className="cl-settings-card" style={{ gap: 8 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>Who has access</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="cl-avatar-btn" style={{ width: 28, height: 28, fontSize: '0.75rem', marginLeft: 0 }}>
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--cl-text-muted)' }}>
                      {activeLoom ? `Shared in Loom: ${activeLoom.name}` : 'Private to you'}
                    </div>
                  </div>
                  {!selected.is_folder && (
                    <button
                      className="cl-btn"
                      style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                      onClick={() => {
                        setShareTarget(selected);
                        setSharePassword('');
                        setShareMaxDownloads('');
                        setShareExpiresHours('');
                        setCreatedShare(null);
                      }}
                    >
                      <Share2 size={14} /> Manage / Share link
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.84rem' }}>
                  <div style={{ fontWeight: 600 }}>File details</div>
                  <div>
                    <div className="cl-stat-label">Type</div>
                    <div>{selected.is_folder ? 'Folder' : `${selected.name.split('.').pop()?.toUpperCase()} File`}</div>
                  </div>
                  {!selected.is_folder && (
                    <div>
                      <div className="cl-stat-label">Size</div>
                      <div>{formatBytes(selected.size_bytes)}</div>
                    </div>
                  )}
                  <div>
                    <div className="cl-stat-label">Location</div>
                    <div>{activeLoom ? `Looms / ${activeLoom.name}` : currentFolder ? `My Files / ${currentFolder}` : 'My Files'}</div>
                  </div>
                  <div>
                    <div className="cl-stat-label">Owner</div>
                    <div>{user.username}</div>
                  </div>
                </div>
              </>
            ) : (
              <div className="cl-settings-card" style={{ gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="cl-avatar-btn" style={{ width: 28, height: 28, fontSize: '0.75rem', marginLeft: 0 }}>
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ fontSize: '0.82rem' }}>
                    <strong>{user.username}</strong> stored this item in{' '}
                    <strong>{activeLoom ? activeLoom.name : currentFolder || 'My Files'}</strong>
                  </div>
                </div>
              </div>
            )}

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
                  href={getDownloadUrl(selected.name, selected.folder ?? effectiveFolder)}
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

      {/* Empty Space Right-Click Context Menu */}
      {canvasMenu && (
        <div
          className="cl-context-menu"
          style={{ left: canvasMenu.x, top: canvasMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {category === 'trash' ? (
            <>
              {trashItems.length > 0 && (
                <>
                  <button
                    className="cl-context-item"
                    onClick={() => {
                      setCanvasMenu(null);
                      handleRestoreAllTrash();
                    }}
                  >
                    <RotateCcw size={15} /> Restore all
                  </button>
                  <button
                    className="cl-context-item danger"
                    onClick={() => {
                      setCanvasMenu(null);
                      handleEmptyTrashAll();
                    }}
                  >
                    <Trash2 size={15} /> Empty Trash
                  </button>
                  <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />
                </>
              )}
              <button
                className="cl-context-item"
                onClick={() => {
                  setCanvasMenu(null);
                  loadTrash();
                }}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </>
          ) : (
            <>
              <button
                className="cl-context-item"
                onClick={() => {
                  setCanvasMenu(null);
                  setShowFolderModal(true);
                }}
              >
                <FolderPlus size={15} /> New Folder
              </button>
              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />
              <button
                className="cl-context-item"
                onClick={() => {
                  setCanvasMenu(null);
                  fileInputRef.current?.click();
                }}
              >
                <Upload size={15} /> File Upload
              </button>
              <button
                className="cl-context-item"
                onClick={() => {
                  setCanvasMenu(null);
                  folderInputRef.current?.click();
                }}
              >
                <FolderUp size={15} /> Folder Upload
              </button>
              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />
              <button
                className="cl-context-item"
                onClick={() => {
                  setCanvasMenu(null);
                  setShowNoteModal(true);
                }}
              >
                <FilePlus2 size={15} /> New Note (.md)
              </button>
              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />
              <button
                className="cl-context-item"
                onClick={() => {
                  setCanvasMenu(null);
                  if (activeLoom) loadLoomWorkspace(activeLoom);
                  else loadFiles(currentFolder);
                }}
              >
                <RefreshCw size={15} /> Refresh
              </button>
            </>
          )}
        </div>
      )}

      {/* Context-Aware Sidebar Right-Click Menu */}
      {sidebarMenu && (
        <div
          className="cl-context-menu"
          style={{ left: sidebarMenu.x, top: sidebarMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {sidebarMenu.section === 'tags' ? (
            <>
              <button
                className="cl-context-item"
                onClick={() => {
                  setShowNewTagModal(true);
                  setSidebarMenu(null);
                }}
              >
                <Plus size={15} /> New tag
              </button>
              {sidebarMenu.tag && (
                <>
                  <button
                    className="cl-context-item"
                    onClick={() => {
                      setRenamingTag({ id: sidebarMenu.tag.id, label: sidebarMenu.tag.label });
                      setSidebarMenu(null);
                    }}
                  >
                    <Pencil size={15} /> Rename "{sidebarMenu.tag.label}"
                  </button>
                  <button
                    className="cl-context-item danger"
                    onClick={() => {
                      removeTag(sidebarMenu.tag.id);
                      setSidebarMenu(null);
                    }}
                  >
                    <Trash2 size={15} /> Remove tag
                  </button>
                </>
              )}
              {hiddenTags.length > 0 && (
                <button
                  className="cl-context-item"
                  onClick={() => {
                    restoreAllTags();
                    setSidebarMenu(null);
                  }}
                >
                  <RotateCcw size={15} /> Restore all tags ({hiddenTags.length})
                </button>
              )}
            </>
          ) : sidebarMenu.section === 'looms' ? (
            <>
              <button
                className="cl-context-item"
                onClick={() => {
                  setShowLoomModal(true);
                  setSidebarMenu(null);
                }}
              >
                <Plus size={15} /> New Loom
              </button>
              {sidebarMenu.loom && (
                <>
                  <button
                    className="cl-context-item"
                    onClick={() => {
                      setSyncLoom(sidebarMenu.loom);
                      setSidebarMenu(null);
                    }}
                  >
                    <HardDrive size={15} /> Sync (WebDAV)
                  </button>
                  <button
                    className="cl-context-item"
                    onClick={() => {
                      setEditingLoom({ ...sidebarMenu.loom });
                      setSidebarMenu(null);
                    }}
                  >
                    <Settings size={15} /> Loom properties
                  </button>
                  <button
                    className="cl-context-item danger"
                    onClick={() => {
                      const target = sidebarMenu.loom;
                      setSidebarMenu(null);
                      handleDeleteLoom(target);
                    }}
                  >
                    <Trash2 size={15} /> Delete "{sidebarMenu.loom.name}"
                  </button>
                </>
              )}
            </>
          ) : sidebarMenu.pin ? (
            <button
              className="cl-context-item danger"
              onClick={() => {
                handleUnpinFolder(sidebarMenu.pin.folder);
                setSidebarMenu(null);
              }}
            >
              <X size={15} /> Remove "{sidebarMenu.pin.label}"
            </button>
          ) : (
            <>
              <button
                className="cl-context-item"
                onClick={() => {
                  setEditingSidebar((v) => !v);
                  setSidebarMenu(null);
                }}
              >
                <Pencil size={15} /> {editingSidebar ? 'Done editing sidebar' : 'Edit sidebar'}
              </button>
              <button
                className="cl-context-item"
                onClick={() => {
                  setShowFolderModal(true);
                  setSidebarMenu(null);
                }}
              >
                <FolderPlus size={15} /> New Folder
              </button>
            </>
          )}
        </div>
      )}

      {/* Rubber-band / Marquee Selection Box */}
      {marquee && (
        <div
          className="cl-marquee"
          style={{
            left: marquee.x,
            top: marquee.y,
            width: marquee.w,
            height: marquee.h,
          }}
        />
      )}

      {/* Google Drive-style Right-Click Context Menu */}
      {contextMenu && (
        <div
          className="cl-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {category === 'trash' ? (
            <>
              <button
                className="cl-context-item"
                onClick={() => {
                  const item = contextMenu.item;
                  setContextMenu(null);
                  handleRestore(item);
                }}
              >
                <RotateCcw size={15} /> Restore
              </button>
              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />
              <button
                className="cl-context-item danger"
                onClick={() => {
                  const item = contextMenu.item;
                  setContextMenu(null);
                  if (selectedItems.length > 1) handleBulkDelete();
                  else handleDelete(item);
                }}
              >
                <Trash2 size={15} /> Delete forever
              </button>
            </>
          ) : (
            <>
              {contextMenu.item.is_folder ? (
                <button
                  className="cl-context-item"
                  onClick={() => {
                    const folder = contextMenu.item;
                    setContextMenu(null);
                    setCurrentFolder(currentFolder ? `${currentFolder}/${folder.name}` : folder.name);
                    setSelected(null);
                  }}
                >
                  <Folder size={15} /> Open folder
                </button>
              ) : (
                <>
                  <button
                    className="cl-context-item"
                    onClick={() => {
                      const file = contextMenu.item;
                      setContextMenu(null);
                      openPreview(file, false);
                    }}
                  >
                    <Eye size={15} /> Preview
                  </button>
                  {isTextFile(contextMenu.item.name) && (
                    <button
                      className="cl-context-item"
                      onClick={() => {
                        const file = contextMenu.item;
                        setContextMenu(null);
                        openPreview(file, true);
                      }}
                    >
                      <Pencil size={15} /> Edit note
                    </button>
                  )}
                  <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />
                  <a
                    className="cl-context-item"
                    href={getDownloadUrl(contextMenu.item.name, effectiveFolder)}
                    download={contextMenu.item.name}
                    onClick={() => setContextMenu(null)}
                  >
                    <Download size={15} /> Download
                  </a>
                  <button
                    className="cl-context-item"
                    onClick={() => {
                      const file = contextMenu.item;
                      setContextMenu(null);
                      setShareTarget(file);
                      setSharePassword('');
                      setShareMaxDownloads('');
                      setShareExpiresHours('');
                      setCreatedShare(null);
                    }}
                  >
                    <Share2 size={15} /> Share
                  </button>
                </>
              )}

              <button
                className="cl-context-item"
                onClick={() => {
                  const target = contextMenu.item;
                  setContextMenu(null);
                  setRenamingItem({ oldName: target.name, newName: target.name });
                }}
              >
                <Pencil size={15} /> Rename
              </button>
              <button
                className="cl-context-item"
                onClick={() => {
                  const batch = selectedItems.length > 1 && isItemSelected(contextMenu.item) ? selectedItems : [contextMenu.item];
                  setContextMenu(null);
                  setTransferModal({ mode: 'copy', items: batch });
                }}
              >
                <Copy size={15} /> Copy to...
              </button>
              <button
                className="cl-context-item"
                onClick={() => {
                  const batch = selectedItems.length > 1 && isItemSelected(contextMenu.item) ? selectedItems : [contextMenu.item];
                  setContextMenu(null);
                  setTransferModal({ mode: 'move', items: batch });
                }}
              >
                <Folder size={15} /> Move to...
              </button>

              <button
                className="cl-context-item"
                onClick={() => {
                  setSelected(contextMenu.item);
                  setShowInspector(true);
                  setContextMenu(null);
                }}
              >
                <Info size={15} /> File information
              </button>

              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />

              <div style={{ padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
                {TAG_PRESETS.map((tag) => {
                  const hasTag = (itemTags[contextMenu.item.name] || []).includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      title={`Tag: ${tag.label}`}
                      onClick={() => toggleItemTag(contextMenu.item.name, tag.id)}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: '50%',
                        background: tag.color,
                        border: hasTag ? '2px solid var(--cl-text)' : '2px solid transparent',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </div>

              <div className="cl-nav-divider" style={{ margin: '4px 6px' }} />

              <button
                className="cl-context-item danger"
                onClick={() => {
                  const item = contextMenu.item;
                  setContextMenu(null);
                  if (selectedItems.length > 1) handleBulkDelete();
                  else handleDelete(item);
                }}
              >
                <Trash2 size={15} /> Move to trash
              </button>
            </>
          )}
        </div>
      )}

      <PreviewModal
        previewFile={previewFile}
        setPreviewFile={setPreviewFile}
        previewText={previewText}
        setPreviewText={setPreviewText}
        previewEditing={previewEditing}
        setPreviewEditing={setPreviewEditing}
        previewSaving={previewSaving}
        previewError={previewError}
        handleSaveNote={handleSaveNote}
        activeMedia={activeMedia}
        setActiveMedia={setActiveMedia}
        effectiveFolder={effectiveFolder}
        getDownloadUrl={getDownloadUrl}
        formatBytes={formatBytes}
        isImageFile={isImageFile}
        isPdfFile={isPdfFile}
        isTextFile={isTextFile}
      />

      <ActionModals
        showNewTagModal={showNewTagModal}
        setShowNewTagModal={setShowNewTagModal}
        handleCreateTag={handleCreateTag}
        newTagName={newTagName}
        setNewTagName={setNewTagName}
        newTagColor={newTagColor}
        setNewTagColor={setNewTagColor}
        renamingItem={renamingItem}
        setRenamingItem={setRenamingItem}
        handleRenameSubmit={handleRenameSubmit}
        renamingTag={renamingTag}
        setRenamingTag={setRenamingTag}
        renameTag={renameTag}
        confirmDialog={confirmDialog}
        setConfirmDialog={setConfirmDialog}
        showNoteModal={showNoteModal}
        setShowNoteModal={setShowNoteModal}
        handleCreateNote={handleCreateNote}
        newNoteName={newNoteName}
        setNewNoteName={setNewNoteName}
        showLoomModal={showLoomModal}
        setShowLoomModal={setShowLoomModal}
        handleCreateLoom={handleCreateLoom}
        newLoomName={newLoomName}
        setNewLoomName={setNewLoomName}
        newLoomDesc={newLoomDesc}
        setNewLoomDesc={setNewLoomDesc}
        newLoomColor={newLoomColor}
        setNewLoomColor={setNewLoomColor}
        editingLoom={editingLoom}
        setEditingLoom={setEditingLoom}
        handleUpdateLoom={handleUpdateLoom}
        showLoomColorPicker={showLoomColorPicker}
        setShowLoomColorPicker={setShowLoomColorPicker}
        handleDeleteLoom={handleDeleteLoom}
        showFolderModal={showFolderModal}
        setShowFolderModal={setShowFolderModal}
        handleCreateFolder={handleCreateFolder}
        newFolderName={newFolderName}
        setNewFolderName={setNewFolderName}
      />

      <ShareModal
        shareTarget={shareTarget}
        setShareTarget={setShareTarget}
        createdShare={createdShare}
        getFullShareUrl={getFullShareUrl}
        copyText={copyText}
        copiedToken={copiedToken}
        handleCreateShare={handleCreateShare}
        sharePassword={sharePassword}
        setSharePassword={setSharePassword}
        shareMaxDownloads={shareMaxDownloads}
        setShareMaxDownloads={setShareMaxDownloads}
        shareExpiresHours={shareExpiresHours}
        setShareExpiresHours={setShareExpiresHours}
      />

      {/* Copy to / Move to Destination Picker Modal */}
      {transferModal && (
        <div className="cl-modal-backdrop" onClick={() => setTransferModal(null)}>
          <div className="cl-modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="cl-inspector-header">
              <h3 style={{ margin: 0 }}>
                {transferModal.mode === 'copy' ? 'Copy to...' : 'Move to...'}
              </h3>
              <button className="cl-icon-btn" onClick={() => setTransferModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
              <button className="cl-nav-item" onClick={() => handleTransferTo('')}>
                <Home size={16} /> My Files (Root)
              </button>
              {rootFolders.map((f) => (
                <button key={f.name} className="cl-nav-item" onClick={() => handleTransferTo(f.name)}>
                  <Folder size={16} /> {f.name}
                </button>
              ))}
              {looms.length > 0 && <div className="cl-nav-divider" />}
              {looms.map((l) => (
                <button key={l.id} className="cl-nav-item" onClick={() => handleTransferTo(`.looms/${l.name}`)}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: l.color || 'var(--cl-accent)' }} />
                  {l.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stacking PiP-aware Notification Toasts + Live Upload Progress */}
      {(toasts.length > 0 || uploadProgress) && (
        <div
          className="cl-toast-stack"
          style={(() => {
            const isTop = toastPosition.startsWith('top');
            const isLeft = toastPosition.endsWith('left');
            const isCenter = toastPosition.endsWith('center');
            const pipOffset =
              toastPosition === 'bottom-right' && activeMedia?.mode === 'pip'
                ? activeMedia.type === 'video'
                  ? 286
                  : 132
                : 20;
            return {
              '--toast-out-x': isLeft ? '-48px' : isCenter ? '0px' : '48px',
              '--toast-out-y': isCenter ? (isTop ? '-36px' : '36px') : '0px',
              ...(isTop ? { top: 72 } : { bottom: pipOffset }),
              ...(isLeft
                ? { left: 20, right: 'auto' }
                : isCenter
                  ? { left: '50%', right: 'auto', transform: 'translateX(-50%)' }
                  : { right: 20, left: 'auto' }),
              flexDirection: isTop ? 'column' : 'column-reverse',
            };
          })()}
        >
          {uploadProgress && (
            <div className="cl-toast" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <Upload size={14} style={{ color: 'var(--cl-accent)', flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {uploadProgress.total > 1
                      ? `Uploading (${uploadProgress.index}/${uploadProgress.total}): ${uploadProgress.name}`
                      : `Uploading ${uploadProgress.name}`}
                  </span>
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--cl-text-muted)', flexShrink: 0 }}>
                  {uploadProgress.percent}%
                </span>
              </div>
              <div className="cl-storage-bar" style={{ height: 4, margin: 0 }}>
                <div className="cl-storage-fill" style={{ width: `${uploadProgress.percent}%` }} />
              </div>
            </div>
          )}
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onDismiss={dismissToast} />
          ))}
        </div>
      )}

      <SyncModal
        syncLoom={syncLoom}
        onClose={() => setSyncLoom(null)}
        onCopy={(text) => {
          navigator.clipboard.writeText(text);
          addToast('Copied to clipboard!');
        }}
      />

      <SettingsModal
        showSettings={showSettings}
        setShowSettings={setShowSettings}
        settingsTab={settingsTab}
        setSettingsTab={setSettingsTab}
        user={user}
        theme={theme}
        setTheme={setTheme}
        accent={accent}
        setAccent={setAccent}
        showColorPicker={showColorPicker}
        setShowColorPicker={setShowColorPicker}
        blurEnabled={blurEnabled}
        setBlurEnabled={setBlurEnabled}
        animationsEnabled={animationsEnabled}
        setAnimationsEnabled={setAnimationsEnabled}
        toastPosition={toastPosition}
        setToastPosition={setToastPosition}
        onTestToast={addToast}
        themeSavedMsg={themeSavedMsg}
        handleRevertTheme={handleRevertTheme}
        handleSaveThemeToServer={handleSaveThemeToServer}
        sidebarConfig={sidebarConfig}
        updateSidebarConfig={updateSidebarConfig}
        handlePinFolder={handlePinFolder}
        pinFolder={pinFolder}
        setPinFolder={setPinFolder}
        pinLabel={pinLabel}
        setPinLabel={setPinLabel}
        handleUnpinFolder={handleUnpinFolder}
        looms={looms}
        handleDeleteLoom={handleDeleteLoom}
        customCss={customCss}
        setCustomCss={setCustomCss}
        usersError={usersError}
        handleCreateUser={handleCreateUser}
        newUserName={newUserName}
        setNewUserName={setNewUserName}
        newUserPass={newUserPass}
        setNewUserPass={setNewUserPass}
        newUserAdmin={newUserAdmin}
        setNewUserAdmin={setNewUserAdmin}
        usersList={usersList}
        handleDeleteUser={handleDeleteUser}
      />
    </div>
  );
}
