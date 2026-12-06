import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Modal } from '../components/Ui';
import { formatDateTimeVN, pick, unwrapList } from '../utils/format';

const EMPTY_REVIEW = {
  review_id: '',
  booking_id: '',
  facility_id: '',
  player_user_id: '',
  rating: '5',
  comment: '',
};

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('ALL');
  const [detail, setDetail] = useState(null);
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [form, setForm] = useState(EMPTY_REVIEW);
  const [saving, setSaving] = useState(false);

  async function loadReviews() {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listReviews();
      setReviews(unwrapList(res));
    } catch (err) {
      setError(err.message || 'Không tải được danh sách đánh giá.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (ratingFilter !== 'ALL' && String(r.rating) !== ratingFilter) return false;
      if (!q) return true;
      return JSON.stringify(r).toLowerCase().includes(q);
    });
  }, [reviews, search, ratingFilter]);

  async function viewDetail(r) {
    const id = pick(r, ['review_id', 'id']);
    if (!id) {
      setDetail(r);
      return;
    }
    try {
      const res = await adminApi.getReview(id);
      setDetail(res?.data || r);
    } catch {
      setDetail(r);
    }
  }

  function openCreate() {
    setForm(EMPTY_REVIEW);
    setModalMode('create');
  }

  function openEdit(r) {
    setForm({
      review_id: String(pick(r, ['review_id', 'id'], '')),
      booking_id: String(pick(r, ['booking_id'], '')),
      facility_id: String(pick(r, ['facility_id'], '')),
      player_user_id: String(pick(r, ['player_user_id', 'user_id'], '')),
      rating: String(r.rating ?? 5),
      comment: r.comment || '',
    });
    setModalMode('edit');
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const ratingNum = Number(form.rating);
      if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        throw new Error('Rating phải là số nguyên từ 1 đến 5.');
      }
      const payload = {
        booking_id: form.booking_id.trim(),
        facility_id: form.facility_id.trim(),
        player_user_id: form.player_user_id.trim(),
        rating: ratingNum,
        comment: form.comment.trim() || undefined,
      };
      if (!payload.booking_id || !payload.facility_id || !payload.player_user_id) {
        throw new Error('Bắt buộc nhập booking_id, facility_id và player_user_id.');
      }

      if (modalMode === 'create') {
        await adminApi.createReview(payload);
        setNotice('Đã tạo đánh giá mới.');
      } else {
        await adminApi.updateReview(form.review_id, payload);
        setNotice(`Đã cập nhật đánh giá #${form.review_id}.`);
      }
      setModalMode(null);
      await loadReviews();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(r) {
    const id = pick(r, ['review_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Xóa đánh giá #${id}?`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deleteReview(id);
      setNotice(`Đã xóa đánh giá #${id}.`);
      await loadReviews();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm theo ID, cơ sở, bình luận..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 'auto', minWidth: 140 }}
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
          >
            <option value="ALL">Tất cả sao</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={String(n)}>
                {n} sao
              </option>
            ))}
          </select>
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={loadReviews} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> Thêm đánh giá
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
                <th>Cơ sở / Booking</th>
                <th>Player ID</th>
                <th>Số sao</th>
                <th>Bình luận</th>
                <th>Thời gian</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Đang tải danh sách đánh giá...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Chưa có đánh giá nào.
                  </td>
                </tr>
              ) : (
                filtered.map((r, idx) => {
                  const id = pick(r, ['review_id', 'id'], idx);
                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td>
                        <div>Cơ sở #{pick(r, ['facility_id'], '—')}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          Booking #{pick(r, ['booking_id'], '—')}
                        </div>
                      </td>
                      <td>#{pick(r, ['player_user_id', 'user_id'], '—')}</td>
                      <td>
                        <span className="badge badge-warning" style={{ gap: 4 }}>
                          <Star size={12} /> {r.rating ?? '—'}
                        </span>
                      </td>
                      <td>{r.comment || '—'}</td>
                      <td>{formatDateTimeVN(r.created_at)}</td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => viewDetail(r)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEdit(r)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(r)}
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
        open={Boolean(detail)}
        title="Chi tiết đánh giá"
        onClose={() => setDetail(null)}
        footer={
          <button type="button" className="btn btn-outline" onClick={() => setDetail(null)}>
            Đóng
          </button>
        }
      >
        {detail && (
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
            {JSON.stringify(detail, null, 2)}
          </pre>
        )}
      </Modal>

      <Modal
        open={Boolean(modalMode)}
        title={modalMode === 'create' ? 'Tạo đánh giá mới' : `Sửa đánh giá #${form.review_id}`}
        onClose={() => setModalMode(null)}
      >
        <form onSubmit={handleSave}>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Booking ID *</label>
              <input
                type="text"
                className="input"
                value={form.booking_id}
                onChange={(e) => setForm((s) => ({ ...s, booking_id: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Facility ID *</label>
              <input
                type="text"
                className="input"
                value={form.facility_id}
                onChange={(e) => setForm((s) => ({ ...s, facility_id: e.target.value }))}
              />
            </div>
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Player User ID *</label>
              <input
                type="text"
                className="input"
                value={form.player_user_id}
                onChange={(e) => setForm((s) => ({ ...s, player_user_id: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Rating (1 - 5) *</label>
              <select
                className="select"
                value={form.rating}
                onChange={(e) => setForm((s) => ({ ...s, rating: e.target.value }))}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} sao
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Bình luận (tùy chọn)</label>
            <textarea
              rows={3}
              className="textarea"
              value={form.comment}
              onChange={(e) => setForm((s) => ({ ...s, comment: e.target.value }))}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setModalMode(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu đánh giá'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
