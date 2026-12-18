export const API_BASE = import.meta.env.DEV ? 'http://127.0.0.1:8000' : '';

export async function fetchStorage(folder = '', recursive = false) {
  const params = new URLSearchParams();
  if (folder) params.set('folder', folder);
  if (recursive) params.set('recursive', 'true');
  const query = params.toString() ? `?${params}` : '';
  const res = await fetch(`${API_BASE}/api/storage${query}`, { headers: authHeaders() });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to load files');
  }
  return res.json();
}

export async function fetchStorageStats() {
  const res = await fetch(`${API_BASE}/api/storage/stats`, { headers: authHeaders() });
  if (!res.ok) return null;
  return res.json();
}

export async function createFolder(name, folder = '') {
  const params = new URLSearchParams({ name });
  if (folder) params.set('folder', folder);
  const res = await fetch(`${API_BASE}/api/folder?${params}`, { method: 'POST', headers: authHeaders() });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to create folder');
  }
  return res.json();
}

function xhrUpload(url, formData, headers = {}, onProgress = null) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    if (onProgress && xhr.upload) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
    }
    xhr.onload = () => {
      try {
        const data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.detail || 'Upload failed'));
      } catch {
        if (xhr.status >= 200 && xhr.status < 300) resolve({});
        else reject(new Error('Upload failed'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(formData);
  });
}

export async function uploadFile(file, folder = '', onProgress = null) {
  const formData = new FormData();
  formData.append('file', file, file.name);
  const url = folder
    ? `${API_BASE}/api/storage/upload?folder=${encodeURIComponent(folder)}`
    : `${API_BASE}/api/storage/upload`;
  return xhrUpload(url, formData, authHeaders(), onProgress);
}

export async function deleteItem(name, folder = '') {
  const params = new URLSearchParams({ name });
  if (folder) params.set('folder', folder);
  const res = await fetch(`${API_BASE}/api/storage?${params}`, { method: 'DELETE', headers: authHeaders() });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to delete item');
  }
  return res.json();
}

export async function fetchTrash() {
  const res = await fetch(`${API_BASE}/api/trash`, { headers: authHeaders() });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to load trash');
  }
  return res.json();
}

export async function restoreFromTrash(name) {
  const res = await fetch(
    `${API_BASE}/api/trash/restore?name=${encodeURIComponent(name)}`,
    { method: 'POST', headers: authHeaders() },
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
    { method: 'DELETE', headers: authHeaders() },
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
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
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
  const res = await fetch(`${API_BASE}/api/shares`, { headers: authHeaders() });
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

export function getFullShareUrl(token) {
  return `${window.location.origin}/?share=${encodeURIComponent(token)}`;
}

export async function fetchShareInfo(token) {
  const res = await fetch(`${API_BASE}/api/shares/${encodeURIComponent(token)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Share link not found');
  }
  return res.json();
}

export async function downloadSharedFile(token, password = '') {
  const params = new URLSearchParams();
  if (password) params.set('password', password);
  const query = params.toString() ? `?${params}` : '';
  const res = await fetch(`${API_BASE}/api/shares/${encodeURIComponent(token)}/download${query}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Download failed');
  }
  const blob = await res.blob();
  return blob;
}

function authHeaders() {
  const token = localStorage.getItem('cl-token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchAuthStatus() {
  const res = await fetch(`${API_BASE}/api/auth/status`);
  if (!res.ok) throw new Error('Failed to check auth status');
  return res.json();
}

export async function fetchCurrentUser() {
  const res = await fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() });
  if (!res.ok) return null;
  return res.json();
}

export async function setupAdmin(username, password) {
  const res = await fetch(`${API_BASE}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Setup failed');
  }
  return res.json();
}

export async function loginUser(username, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Login failed');
  }
  return res.json();
}

export async function logoutUser() {
  await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    headers: authHeaders(),
  }).catch(() => {});
  localStorage.removeItem('cl-token');
}

export async function fetchThemeSettings() {
  const res = await fetch(`${API_BASE}/api/settings/theme`);
  if (!res.ok) return null;
  return res.json();
}

export async function saveThemeSettings({ theme, accent, custom_css }) {
  const res = await fetch(`${API_BASE}/api/settings/theme`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ theme, accent, custom_css }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to save theme settings');
  }
  return res.json();
}

export async function fetchUsers() {
  const res = await fetch(`${API_BASE}/api/auth/users`, { headers: authHeaders() });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to load users');
  }
  return res.json();
}

export async function createUser(username, password, is_admin = false) {
  const res = await fetch(`${API_BASE}/api/auth/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ username, password, is_admin }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to create user');
  }
  return res.json();
}

export async function deleteUser(userId) {
  const res = await fetch(`${API_BASE}/api/auth/users/${userId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to delete user');
  }
  return res.json();
}

export async function fetchLooms() {
  const res = await fetch(`${API_BASE}/api/looms`, { headers: authHeaders() });
  if (!res.ok) return { looms: [] };
  return res.json();
}

export async function createLoom(name, description = '', color = '#6366f1') {
  const res = await fetch(`${API_BASE}/api/looms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ name, description, color }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to create Loom');
  }
  return res.json();
}

export async function updateLoom(loomId, name, description = '', color = '#6366f1') {
  const res = await fetch(`${API_BASE}/api/looms/${loomId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ name, description, color }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to update Loom');
  }
  return res.json();
}

export async function deleteLoom(loomId) {
  const res = await fetch(`${API_BASE}/api/looms/${loomId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to delete Loom');
  }
  return res.json();
}

export async function fetchLoomFiles(loomName) {
  const res = await fetch(`${API_BASE}/api/looms/${encodeURIComponent(loomName)}/files`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to load Loom files');
  }
  return res.json();
}

export async function uploadLoomFile(loomName, file, onProgress = null) {
  const formData = new FormData();
  formData.append('file', file);
  const url = `${API_BASE}/api/looms/${encodeURIComponent(loomName)}/upload`;
  return xhrUpload(url, formData, authHeaders(), onProgress);
}

export function getDownloadUrl(filename, folder = '', preview = false) {
  const params = new URLSearchParams({ filename });
  if (folder) params.set('folder', folder);
  if (preview) params.set('preview', '1');
  const token = localStorage.getItem('cl-token');
  if (token) params.set('token', token);
  return `${API_BASE}/api/storage/download?${params}`;
}

export function isImageFile(filename) {
  return /\.(png|jpe?g|gif|webp|svg|bmp|heic|heif)$/i.test(filename);
}

export function isVideoFile(filename) {
  return /\.(mp4|webm|mov|ogg|mkv)$/i.test(filename);
}

export function isAudioFile(filename) {
  return /\.(mp3|wav|flac|ogg|m4a)$/i.test(filename);
}

export function isPdfFile(filename) {
  return /\.pdf$/i.test(filename);
}

export function isTextFile(filename) {
  return /\.(txt|md|json|py|js|jsx|ts|tsx|css|html|xml|yml|yaml|csv|log|ini|cfg)$/i.test(filename);
}

export async function fetchFileContent(filename, folder = '') {
  const params = new URLSearchParams({ filename });
  if (folder) params.set('folder', folder);
  const res = await fetch(`${API_BASE}/api/storage/content?${params}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to read file');
  }
  return res.json();
}

export async function saveFileContent(filename, content, folder = '') {
  const res = await fetch(`${API_BASE}/api/storage/content`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ filename, content, folder }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to save file');
  }
  return res.json();
}

export async function moveItem(name, fromFolder = '', toFolder = '') {
  const res = await fetch(`${API_BASE}/api/storage/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ name, from_folder: fromFolder, to_folder: toFolder }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to move item');
  }
  return res.json();
}

export async function copyItem(name, fromFolder = '', toFolder = '') {
  const res = await fetch(`${API_BASE}/api/storage/copy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ name, from_folder: fromFolder, to_folder: toFolder }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to copy item');
  }
  return res.json();
}

export async function renameItem(oldName, newName, folder = '') {
  const res = await fetch(`${API_BASE}/api/storage/rename`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ old_name: oldName, new_name: newName, folder }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to rename item');
  }
  return res.json();
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export async function changePassword(currentPassword, newPassword) {
  const res = await fetch(`${API_BASE}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to change password');
  }
  return res.json();
}

export async function updateUser(userId, { quota_gb = 0, is_admin = false, new_password = '' }) {
  const res = await fetch(`${API_BASE}/api/auth/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ quota_gb: Number(quota_gb) || 0, is_admin, new_password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Failed to update user');
  }
  return res.json();
}
