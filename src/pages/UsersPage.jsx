import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { flattenUserFields, pick, unwrapList } from '../utils/format';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [rawResponse, setRawResponse] = useState(null);
  const [showRaw, setShowRaw] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit'
  const [form, setForm] = useState({ user_id: '', avatar_url: '', date_of_birth: '' });
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listUsers();
      setRawResponse(res);
      setUsers(unwrapList(res).map(flattenUserFields));
    } catch (err) {
      setError(err.message || 'Không tải được danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const roles = Array.isArray(u.roles)
        ? u.roles.map((r) => String(r).toUpperCase())
        : u.role
          ? [String(u.role).toUpperCase()]
          : [];
      if (roleFilter !== 'ALL' && !roles.includes(roleFilter)) return false;
      if (!q) return true;
      return [
        u.user_id,
        u.id,
        u.user_name,
        u.email,
        u.phone_number,
        u.date_of_birth,
        roles.join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [users, roleFilter, search]);

  function openCreate() {
    setModalMode('create');
    setForm({ user_id: '', avatar_url: '', date_of_birth: '' });
  }

  function openEdit(u) {
    setModalMode('edit');
    setForm({
      user_id: String(pick(u, ['user_id', 'player_user_id', 'id'], '')),
      avatar_url: u.avatar_url || '',
      date_of_birth: u.date_of_birth ? String(u.date_of_birth).slice(0, 10) : '',
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (modalMode === 'create') {
        if (!form.user_id.trim()) throw new Error('user_id là bắt buộc.');
        await adminApi.createUserProfile({
          user_id: form.user_id.trim(),
          avatar_url: form.avatar_url.trim() || null,
          date_of_birth: form.date_of_birth.trim() || null,
        });
        setNotice(`Đã tạo hồ sơ cho user #${form.user_id}.`);
      } else {
        const body = {
          avatar_url: form.avatar_url.trim() || null,
          date_of_birth: form.date_of_birth.trim() || null,
        };
        try {
          await adminApi.updateUserProfile(form.user_id, body);
        } catch (updateErr) {
          if (updateErr.status === 404) {
            await adminApi.createUserProfile({ user_id: form.user_id, ...body });
          } else {
            throw updateErr;
          }
        }
        setNotice(`Đã cập nhật hồ sơ user #${form.user_id}.`);
      }
      setModalMode(null);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(u) {
    const uid = pick(u, ['user_id', 'player_user_id', 'id']);
    if (!uid) return;
    if (!window.confirm(`Xóa hồ sơ người dùng #${uid}?`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deleteUserProfile(uid);
      setNotice(`Đã xóa hồ sơ người dùng #${uid}.`);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="tabs">
            {['ALL', 'PLAYER', 'OWNER', 'ADMIN'].map((r) => (
              <button
                key={r}
                type="button"
                className={`tab-btn ${roleFilter === r ? 'active' : ''}`}
                onClick={() => setRoleFilter(r)}
              >
                {r === 'ALL' ? `Tất cả (${users.length})` : r}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm theo ID, tên, email, SĐT..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={() => setShowRaw((v) => !v)}>
            {showRaw ? 'Ẩn JSON API' : 'Xem JSON API'}
          </button>
          <button type="button" className="btn btn-outline" onClick={loadUsers} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> Tạo hồ sơ User
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {showRaw && rawResponse && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Phản hồi thô từ GET /users</h3>
          </div>
          <pre style={{ margin: 0, fontSize: 12, overflowX: 'auto', background: '#f8fafc', padding: 12, borderRadius: 8 }}>
            {JSON.stringify(rawResponse, null, 2)}
          </pre>
        </div>
      )}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Người dùng</th>
                <th>Vai trò</th>
                <th>Liên hệ</th>
                <th>Hoạt động</th>
                <th>Ngày sinh</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Đang tải danh sách người dùng...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Không có dữ liệu người dùng.
                  </td>
                </tr>
              ) : (
                filtered.map((u, idx) => {
                  const uid = pick(u, ['user_id', 'player_user_id', 'id'], idx);
                  const roles = Array.isArray(u.roles)
                    ? u.roles
                    : u.role
                      ? [u.role]
                      : [];
                  return (
                    <tr key={uid}>
                      <td>#{uid}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {u.avatar_url ? (
                            <img src={u.avatar_url} alt="" className="thumb" />
                          ) : (
                            <div
                              className="thumb"
                              style={{ display: 'grid', placeItems: 'center', fontWeight: 700 }}
                            >
                              {String(u.user_name || 'U').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <strong>{u.user_name || `User #${uid}`}</strong>
                            {u.account_status && (
                              <div style={{ fontSize: 12, color: '#64748b' }}>
                                {u.account_status}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {roles.length > 0 ? (
                            roles.map((r) => <Badge key={r} status={r} />)
                          ) : (
                            <span>—</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div>{u.email || '—'}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {u.phone_number || '—'}
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>
                        <div>{u.bookings_count ?? 0} đơn đặt</div>
                        {(u.facilities_count ?? 0) > 0 && (
                          <div style={{ color: '#047857', fontWeight: 600 }}>
                            {u.facilities_count} cơ sở
                          </div>
                        )}
                      </td>
                      <td>{u.date_of_birth ? String(u.date_of_birth).slice(0, 10) : '—'}</td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEdit(u)}
                          >
                            <Pencil size={14} /> Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            title="Xóa bản ghi user_profiles"
                            onClick={() => handleDelete(u)}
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
        open={Boolean(modalMode)}
        title={modalMode === 'create' ? 'Tạo hồ sơ người dùng' : `Sửa hồ sơ #${form.user_id}`}
        onClose={() => setModalMode(null)}
      >
        <form onSubmit={handleSave}>
          {modalMode === 'create' && (
            <div className="field-group">
              <label className="field-label">User ID *</label>
              <input
                type="text"
                className="input"
                value={form.user_id}
                onChange={(e) => setForm((f) => ({ ...f, user_id: e.target.value }))}
                placeholder="ID tài khoản có sẵn"
              />
            </div>
          )}
          <div className="field-group">
            <label className="field-label">Avatar URL</label>
            <input
              type="text"
              className="input"
              value={form.avatar_url}
              onChange={(e) => setForm((f) => ({ ...f, avatar_url: e.target.value }))}
              placeholder="https://..."
            />
          </div>
          <div className="field-group">
            <label className="field-label">Ngày sinh (YYYY-MM-DD)</label>
            <input
              type="date"
              className="input"
              value={form.date_of_birth}
              onChange={(e) => setForm((f) => ({ ...f, date_of_birth: e.target.value }))}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setModalMode(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu thông tin'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
