import React from 'react';
import { Copy, Link2, X } from 'lucide-react';

export default function ShareModal({
  shareTarget,
  setShareTarget,
  createdShare,
  getFullShareUrl,
  copyText,
  copiedToken,
  handleCreateShare,
  sharePassword,
  setSharePassword,
  shareMaxDownloads,
  setShareMaxDownloads,
  shareExpiresHours,
  setShareExpiresHours,
}) {
  if (!shareTarget) return null;

  return (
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
  );
}
