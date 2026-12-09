import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, Plus, RefreshCw, Trash2, XCircle } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { flattenUserFields, formatDateTimeVN, pick, unwrapList } from '../utils/format';

export default function OwnerProfilesPage() {
  const [owners, setOwners] = useState([]);
  const [rawResponse, setRawResponse] = useState(null);
  const [showRaw, setShowRaw] = useState(false);
  const [usersMap, setUsersMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [detailItem, setDetailItem] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [formUserId, setFormUserId] = useState('');
  const [formStatus, setFormStatus] = useState('PENDING');
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [ownersRes, usersRes] = await Promise.allSettled([
        adminApi.listUsers({ role: 'OWNER' }),
        adminApi.listUsers(),
      ]);
      if (ownersRes.status === 'rejected') {
        throw ownersRes.reason;
      }
      setRawResponse(ownersRes.value);
      setOwners(unwrapList(ownersRes.value).map(flattenUserFields));

      const map = new Map();
      if (usersRes.status === 'fulfilled') {
        unwrapList(usersRes.value).forEach((raw) => {
          const u = flattenUserFields(raw);
          const uid = String(pick(u, ['user_id', 'player_user_id', 'id'], ''));
          if (uid) map.set(uid, u);
        });
      }
      setUsersMap(map);
    } catch (err) {
      setError(err.message || 'Không tải được danh sách hồ sơ chủ sân.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return owners.filter((o) => {
      const rawStatus = o.business_registration_status;
      const st = rawStatus ? String(rawStatus).toUpperCase() : 'UNREGISTERED';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      const uid = String(pick(o, ['user_id', 'owner_user_id', 'owner_id', 'id'], ''));
      const user = usersMap.get(uid) || {};
      const hay = [
        uid,
        o.user_name,
        o.email,
        o.phone_number,
        user.user_name,
        user.email,
        user.phone_number,
        st,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [owners, usersMap, statusFilter, search]);

  async function handleUpdateStatus(owner, nextStatus) {
    const uid = pick(owner, ['user_id', 'owner_user_id', 'owner_id', 'id']);
    if (!uid) return;
    if (!window.confirm(`Cập nhật hồ sơ chủ sân #${uid} sang trạng thái ${nextStatus}?`)) {
      return;
    }
    setNotice('');
    setError('');
    try {
      const hasProfile =
        owner.business_registration_status !== null &&
        owner.business_registration_status !== undefined &&
        owner.business_registration_status !== '';
      if (!hasProfile) {
        await adminApi.createOwnerProfile({
          user_id: String(uid),
          business_registration_status: nextStatus,
        });
      } else {
        await adminApi.updateOwnerProfile(uid, { business_registration_status: nextStatus });
      }
      setNotice(`Đã cập nhật hồ sơ chủ sân #${uid} thành ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(owner) {
    const uid = pick(owner, ['user_id', 'owner_user_id', 'owner_id', 'id']);
    if (!uid) return;
    if (!window.confirm(`Xóa bản ghi owner_profiles của chủ sân #${uid}?`)) {
      return;
    }
    setNotice('');
    setError('');
    try {
      await adminApi.deleteOwnerProfile(uid);
      setNotice(`Đã xóa hồ sơ chủ sân #${uid}.`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleViewDetail(owner) {
    const uid = pick(owner, ['user_id', 'owner_user_id', 'owner_id', 'id']);
    if (!uid) return;
    try {
      const res = await adminApi.getUser(uid);
      setDetailItem(res?.data || owner);
    } catch {
      setDetailItem(owner);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!formUserId.trim()) {
      setError('Vui lòng nhập user_id.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await adminApi.createOwnerProfile({
        user_id: formUserId.trim(),
        business_registration_status: formStatus,
      });
      setCreateOpen(false);
      setFormUserId('');
      setNotice('Đã tạo hồ sơ chủ sân mới.');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="tabs">
            {[
              { id: 'ALL', label: `Tất cả (${owners.length})` },
              { id: 'UNREGISTERED', label: 'Chưa tạo hồ sơ' },
              { id: 'PENDING', label: 'PENDING' },
              { id: 'APPROVED', label: 'APPROVED' },
              { id: 'REJECTED', label: 'REJECTED' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                className={`tab-btn ${statusFilter === st.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(st.id)}
              >
                {st.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm theo user_id, tên, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={() => setShowRaw((v) => !v)}>
            {showRaw ? 'Ẩn JSON API' : 'Xem JSON API'}
          </button>
          <button type="button" className="btn btn-outline" onClick={loadData} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> Thêm hồ sơ Owner
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {showRaw && rawResponse && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Phản hồi thô từ GET /users?role=OWNER</h3>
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
                <th>User ID</th>
                <th>Chủ sân</th>
                <th>Liên hệ</th>
                <th>Cơ sở</th>
                <th>Trạng thái đăng ký</th>
                <th>Cập nhật</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Đang tải danh sách chủ sân...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Không có chủ sân nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((o, idx) => {
                  const uid = String(pick(o, ['user_id', 'owner_user_id', 'owner_id', 'id'], idx));
                  const user = usersMap.get(uid) || {};
                  const hasProfile =
                    o.business_registration_status !== null &&
                    o.business_registration_status !== undefined &&
                    o.business_registration_status !== '';
                  const status = hasProfile
                    ? String(o.business_registration_status).toUpperCase()
                    : 'UNREGISTERED';
                  const facilitiesCount = o.facilities_count ?? 0;
                  return (
                    <tr key={uid}>
                      <td>#{uid}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {o.avatar_url ? (
                            <img src={o.avatar_url} alt="" className="thumb" />
                          ) : (
                            <div
                              className="thumb"
                              style={{ display: 'grid', placeItems: 'center', fontWeight: 700 }}
                            >
                              {String(o.user_name || user.user_name || 'O').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <strong>{pick(o, ['user_name'], user.user_name || 'Chưa rõ tên')}</strong>
                            {o.account_status && (
                              <div style={{ fontSize: 12, color: '#64748b' }}>
                                {o.account_status}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{pick(o, ['email'], user.email || '—')}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {pick(o, ['phone_number'], user.phone_number || '—')}
                        </div>
                      </td>
                      <td>{facilitiesCount} cơ sở</td>
                      <td>
                        {hasProfile ? (
                          <Badge status={status} />
                        ) : (
                          <Badge status="PENDING">CHƯA DUYỆT</Badge>
                        )}
                      </td>
                      <td>{formatDateTimeVN(pick(o, ['updated_at', 'created_at']))}</td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleViewDetail(o)}
                          >
                            <Eye size={14} /> Xem
                          </button>
                          {status !== 'APPROVED' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleUpdateStatus(o, 'APPROVED')}
                            >
                              <CheckCircle2 size={14} /> Duyệt
                            </button>
                          )}
                          {status !== 'REJECTED' && (
                            <button
                              type="button"
                              className="btn btn-warning btn-sm"
                              onClick={() => handleUpdateStatus(o, 'REJECTED')}
                            >
                              <XCircle size={14} /> Từ chối
                            </button>
                          )}
                          {hasProfile && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              title="Xóa bản ghi owner_profiles"
                              onClick={() => handleDelete(o)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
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
        open={Boolean(detailItem)}
        title="Chi tiết hồ sơ Owner"
        onClose={() => setDetailItem(null)}
        footer={
          <button type="button" className="btn btn-outline" onClick={() => setDetailItem(null)}>
            Đóng
          </button>
        }
      >
        {detailItem && (
          <pre
            style={{
              background: '#f8fafc',
              padding: 14,
              borderRadius: 10,
              overflowX: 'auto',
              fontSize: 12,
              margin: 0,
            }}
          >
            {JSON.stringify(detailItem, null, 2)}
          </pre>
        )}
      </Modal>

      <Modal
        open={createOpen}
        title="Tạo hồ sơ Owner mới"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreate}>
          <div className="field-group">
            <label className="field-label">User ID *</label>
            <input
              type="text"
              list="owner-create-users-datalist"
              className="input"
              placeholder="Ví dụ: 1 hoặc chọn từ danh sách user"
              value={formUserId}
              onChange={(e) => setFormUserId(e.target.value)}
            />
            <datalist id="owner-create-users-datalist">
              {Array.from(usersMap.values()).map((u) => {
                const uid = String(pick(u, ['user_id', 'player_user_id', 'id'], ''));
                if (!uid) return null;
                return (
                  <option key={uid} value={uid}>
                    {u.user_name || u.email || `User #${uid}`}
                  </option>
                );
              })}
            </datalist>
          </div>
          <div className="field-group">
            <label className="field-label">Trạng thái ban đầu</label>
            <select
              className="select"
              value={formStatus}
              onChange={(e) => setFormStatus(e.target.value)}
            >
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Tạo hồ sơ'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
