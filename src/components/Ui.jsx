import React from 'react';
import { X } from 'lucide-react';
import { statusBadgeVariant } from '../utils/format';

export function Badge({ status, children }) {
  const label = children ?? status ?? '—';
  const variant = statusBadgeVariant(status);
  return <span className={`badge badge-${variant}`}>{label}</span>;
}

export function Modal({ open, title, onClose, children, footer }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>
        <div>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function StatCard({ label, value, sub, icon: Icon, tint = '#10b981', bg = '#ecfdf5' }) {
  return (
    <div className="card stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ background: bg, color: tint }}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
