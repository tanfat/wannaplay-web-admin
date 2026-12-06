import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, Trash2, XCircle } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { formatCurrency, formatDateTimeVN, pick, unwrapList } from '../utils/format';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [confirmModal, setConfirmModal] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('PARTIALLY_PAID');

  const [cancelModal, setCancelModal] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadBookings() {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listBookings();
      setBookings(unwrapList(res));
    } catch (err) {
      setError(err.message || 'Không tải được danh sách booking.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const st = String(pick(b, ['booking_status', 'status'], 'PENDING')).toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return [
        b.booking_id,
        b.booking_code,
        b.user_name,
        b.user_phone,
        b.facility_name,
        b.field_name,
        st,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [bookings, statusFilter, search]);

  function openConfirm(b, defaultPayStatus = 'PARTIALLY_PAID') {
    setConfirmModal(b);
    setPaymentStatus(defaultPayStatus);
  }

  async function submitConfirm(e) {
    e.preventDefault();
    if (!confirmModal) return;
    const id = pick(confirmModal, ['booking_id', 'id']);
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await adminApi.updateBooking(id, {
        booking_status: 'CONFIRMED',
        payment_status: paymentStatus,
      });
      setConfirmModal(null);
      setNotice(`Đã xác nhận booking #${id} (${paymentStatus} · BANK_TRANSFER).`);
      await loadBookings();
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setConfirmModal(null);
        await loadBookings();
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitCancel(e) {
    e.preventDefault();
    if (!cancelModal) return;
    const id = pick(cancelModal, ['booking_id', 'id']);
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await adminApi.updateBooking(id, {
        booking_status: 'CANCELLED',
        cancellation_reason: cancelReason.trim() || 'Admin hủy đơn',
      });
      setCancelModal(null);
      setCancelReason('');
      setNotice(`Đã hủy booking #${id}.`);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(b) {
    const id = pick(b, ['booking_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Xóa vĩnh viễn booking #${id}?`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deleteBooking(id);
      setNotice(`Đã xóa booking #${id}.`);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="tabs">
            {['ALL', 'PENDING', 'CONFIRMED', 'IN_USE', 'COMPLETED', 'CANCELLED'].map((st) => (
              <button
                key={st}
                type="button"
                className={`tab-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL' ? `Tất cả (${bookings.length})` : st}
              </button>
            ))}
          </div>
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm ID, mã đơn, người đặt, sân..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="button" className="btn btn-outline" onClick={loadBookings} disabled={loading}>
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Người đặt</th>
                <th>Cơ sở / Sân</th>
                <th>Khung giờ</th>
                <th>Tổng tiền / Cọc</th>
                <th>Thanh toán</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    Đang tải danh sách booking...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    Không có đơn đặt sân nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((b, idx) => {
                  const id = pick(b, ['booking_id', 'id'], idx);
                  const bStatus = String(pick(b, ['booking_status', 'status'], 'PENDING')).toUpperCase();
                  const pStatus = String(pick(b, ['payment_status'], 'PENDING')).toUpperCase();
                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td>
                        <strong>{pick(b, ['user_name'], `User #${b.user_id || '?'}`)}</strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {pick(b, ['user_phone', 'phone'], '')}
                        </div>
                      </td>
                      <td>
                        <div>{pick(b, ['field_name'], 'Sân')}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {pick(b, ['facility_name'], '')}
                        </div>
                      </td>
                      <td>
                        <div>{formatDateTimeVN(b.start_at)}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          → {formatDateTimeVN(b.end_at)}
                        </div>
                      </td>
                      <td>
                        <div>{formatCurrency(pick(b, ['total_amount', 'total_price'], 0))}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          Cọc: {formatCurrency(b.deposit_amount || 0)}
                        </div>
                      </td>
                      <td>
                        <Badge status={pStatus} />
                      </td>
                      <td>
                        <Badge status={bStatus} />
                      </td>
                      <td>
                        <div className="actions-cell">
                          {bStatus === 'PENDING' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => openConfirm(b, 'PARTIALLY_PAID')}
                            >
                              <CheckCircle2 size={14} /> Xác nhận
                            </button>
                          )}
                          {bStatus === 'CONFIRMED' && pStatus === 'PARTIALLY_PAID' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => openConfirm(b, 'PAID')}
                            >
                              <CheckCircle2 size={14} /> Thu đủ
                            </button>
                          )}
                          {bStatus !== 'CANCELLED' && bStatus !== 'COMPLETED' && (
                            <button
                              type="button"
                              className="btn btn-warning btn-sm"
                              onClick={() => {
                                setCancelModal(b);
                                setCancelReason('');
                              }}
                            >
                              <XCircle size={14} /> Hủy
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(b)}
                            title="Xóa booking (Role ADMIN)"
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
        open={Boolean(confirmModal)}
        title={`Xác nhận Booking #${pick(confirmModal, ['booking_id', 'id'], '')}`}
        onClose={() => setConfirmModal(null)}
      >
        <form onSubmit={submitConfirm}>
          <div className="alert alert-info" style={{ marginBottom: 14 }}>
            Xác nhận chuyển khoản thủ công (<code>BANK_TRANSFER</code>). Hệ thống tự tính tiền cọc 20%
            nếu chọn <code>PARTIALLY_PAID</code>, hoặc đủ 100% nếu chọn <code>PAID</code> (không cần
            nhập <code>deposit_amount</code>).
          </div>
          <div className="field-group">
            <label className="field-label">Trạng thái thanh toán *</label>
            <select
              className="select"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              <option value="PARTIALLY_PAID">PARTIALLY_PAID (Đã nhận cọc 20%)</option>
              <option value="PAID">PAID (Đã thanh toán đủ 100%)</option>
            </select>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setConfirmModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang xử lý...' : 'Xác nhận đơn'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(cancelModal)}
        title={`Từ chối / Hủy Booking #${pick(cancelModal, ['booking_id', 'id'], '')}`}
        onClose={() => setCancelModal(null)}
      >
        <form onSubmit={submitCancel}>
          <div className="field-group">
            <label className="field-label">Lý do hủy</label>
            <textarea
              rows={3}
              className="textarea"
              placeholder="Ví dụ: Sân bảo trì / Chưa nhận được tiền..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setCancelModal(null)}>
              Đóng
            </button>
            <button type="submit" className="btn btn-warning" disabled={saving}>
              {saving ? 'Đang hủy...' : 'Xác nhận hủy'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
