import React, { useEffect, useState } from 'react';
import { Bell, Check, RefreshCw, Send, Trash2 } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { formatDateTimeVN, pick, unwrapList } from '../utils/format';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'read'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [form, setForm] = useState({
    user_id: '',
    notification_type: 'SYSTEM',
    title: '',
    message: '',
    booking_id: '',
  });
  const [sending, setSending] = useState(false);

  async function loadAll(selectedFilter = filter) {
    setLoading(true);
    setError('');
    try {
      const [listRes, countRes, usersRes] = await Promise.allSettled([
        adminApi.listNotifications(selectedFilter),
        adminApi.getUnreadCount(),
        adminApi.listUserProfiles(),
      ]);
      if (listRes.status === 'fulfilled') setItems(unwrapList(listRes.value));
      else setError(listRes.reason?.message || 'Không tải được thông báo.');

      if (countRes.status === 'fulfilled') {
        setUnreadCount(countRes.value?.data?.unread_count ?? 0);
      }
      if (usersRes.status === 'fulfilled') {
        setUsers(unwrapList(usersRes.value));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll(filter);
  }, [filter]);

  async function handleMarkRead(n) {
    const id = pick(n, ['notification_id', 'id']);
    if (!id) return;
    try {
      await adminApi.markNotificationRead(id);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(n) {
    const id = pick(n, ['notification_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Xóa thông báo #${id}?`)) return;
    try {
      await adminApi.deleteNotification(id);
      setNotice(`Đã xóa thông báo #${id}.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!form.user_id.trim() || !form.title.trim() || !form.message.trim()) {
      setError('Vui lòng nhập user_id, tiêu đề và nội dung.');
      return;
    }
    setSending(true);
    setError('');
    setNotice('');
    try {
      await adminApi.createNotification({
        user_id: form.user_id.trim(),
        notification_type: form.notification_type,
        title: form.title.trim(),
        message: form.message.trim(),
        booking_id: form.booking_id.trim() ? form.booking_id.trim() : null,
      });
      setComposeOpen(false);
      setForm({
        user_id: '',
        notification_type: 'SYSTEM',
        title: '',
        message: '',
        booking_id: '',
      });
      setNotice('Đã gửi thông báo thành công.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="tabs">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'unread', label: `Chưa đọc (${unreadCount})` },
              { id: 'read', label: 'Đã đọc' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${filter === t.id ? 'active' : ''}`}
                onClick={() => setFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={() => loadAll()} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setComposeOpen(true)}>
            <Send size={15} /> Gửi thông báo (ADMIN)
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Loại</th>
                <th>Tiêu đề & Nội dung</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    Đang tải thông báo...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    <Bell size={20} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Không có thông báo nào.
                  </td>
                </tr>
              ) : (
                items.map((n, idx) => {
                  const id = pick(n, ['notification_id', 'id'], idx);
                  const isRead = Boolean(n.read_at || n.is_read);
                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td>
                        <Badge status="INFO">{n.notification_type || 'SYSTEM'}</Badge>
                      </td>
                      <td>
                        <strong>{n.title || 'Thông báo'}</strong>
                        <div style={{ fontSize: 13, color: '#475569' }}>{n.message}</div>
                      </td>
                      <td>
                        <Badge status={isRead ? 'ACTIVE' : 'PENDING'}>
                          {isRead ? 'Đã đọc' : 'Chưa đọc'}
                        </Badge>
                      </td>
                      <td>{formatDateTimeVN(n.created_at)}</td>
                      <td>
                        <div className="actions-cell">
                          {!isRead && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleMarkRead(n)}
                            >
                              <Check size={14} /> Đã đọc
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(n)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={composeOpen}
        title="Gửi thông báo hệ thống (POST /notifications/create)"
        onClose={() => setComposeOpen(false)}
      >
        <form onSubmit={handleSend}>
          <div className="field-group">
            <label className="field-label">Người nhận (User ID) *</label>
            <input
              type="text"
              list="users-datalist"
              className="input"
              placeholder="Nhập user_id hoặc chọn từ gợi ý..."
              value={form.user_id}
              onChange={(e) => setForm((s) => ({ ...s, user_id: e.target.value }))}
            />
            <datalist id="users-datalist">
              {users.map((u) => {
                const uid = String(pick(u, ['user_id', 'id'], ''));
                return (
                  <option key={uid} value={uid}>
                    {u.user_name || u.email || `User #${uid}`}
                  </option>
                );
              })}
            </datalist>
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Loại thông báo</label>
              <input
                type="text"
                className="input"
                value={form.notification_type}
                onChange={(e) => setForm((s) => ({ ...s, notification_type: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Booking ID (tùy chọn)</label>
              <input
                type="text"
                className="input"
                placeholder="Để trống nếu không gắn booking"
                value={form.booking_id}
                onChange={(e) => setForm((s) => ({ ...s, booking_id: e.target.value }))}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Tiêu đề *</label>
            <input
              type="text"
              className="input"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Nội dung *</label>
            <textarea
              rows={3}
              className="textarea"
              value={form.message}
              onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setComposeOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? 'Đang gửi...' : 'Gửi thông báo'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
