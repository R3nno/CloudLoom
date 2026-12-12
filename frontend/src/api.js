const API_BASE = 'http://127.0.0.1:8000';

export async function fetchStorage(folder = '') {
  const url = folder
    ? `${API_BASE}/api/storage?folder=${encodeURIComponent(folder)}`
    : `${API_BASE}/api/storage`;
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to load files');
  }
  return res.json();
}

export async function createFolder(name, folder = '') {
  const params = new URLSearchParams({ name });
  if (folder) params.set('folder', folder);
  const res = await fetch(`${API_BASE}/api/folder?${params}`, { method: 'POST' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to create folder');
  }
  return res.json();
}

export async function uploadFile(file, folder = '') {
  const formData = new FormData();
  formData.append('file', file);
  const url = folder
    ? `${API_BASE}/api/storage/upload?folder=${encodeURIComponent(folder)}`
    : `${API_BASE}/api/storage/upload`;
  const res = await fetch(url, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to upload file');
  }
  return res.json();
}

export async function deleteItem(name, folder = '') {
  const params = new URLSearchParams({ name });
  if (folder) params.set('folder', folder);
  const res = await fetch(`${API_BASE}/api/storage?${params}`, { method: 'DELETE' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to delete item');
  }
  return res.json();
}

export async function fetchTrash() {
  const res = await fetch(`${API_BASE}/api/trash`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to load trash');
  }
  return res.json();
}

export async function restoreFromTrash(name) {
  const res = await fetch(
    `${API_BASE}/api/trash/restore?name=${encodeURIComponent(name)}`,
    { method: 'POST' },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to restore item');
  }
  return res.json();
}

export async function deleteFromTrash(name) {
  const res = await fetch(
    `${API_BASE}/api/trash?name=${encodeURIComponent(name)}`,
    { method: 'DELETE' },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to permanently delete item');
  }
  return res.json();
}

export async function createShareLink({ filename, folder = '', password = '', maxDownloads = null, expiresHours = null }) {
  const res = await fetch(`${API_BASE}/api/shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename,
      folder,
      password: password || null,
      max_downloads: maxDownloads ? Number(maxDownloads) : null,
      expires_hours: expiresHours ? Number(expiresHours) : null,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to create share link');
  }
  return res.json();
}

export async function fetchShares() {
  const res = await fetch(`${API_BASE}/api/shares`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to load share links');
  }
  return res.json();
}

export async function revokeShareLink(token) {
  const res = await fetch(`${API_BASE}/api/shares/${encodeURIComponent(token)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to revoke share link');
  }
  return res.json();
}

export function getFullShareUrl(downloadPath) {
  return `${API_BASE}${downloadPath}`;
}

export function getDownloadUrl(filename, folder = '') {
  const params = new URLSearchParams({ filename });
  if (folder) params.set('folder', folder);
  return `${API_BASE}/api/storage/download?${params}`;
}

export function isImageFile(filename) {
  return /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(filename);
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
