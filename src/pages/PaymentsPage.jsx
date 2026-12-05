import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Plus, RefreshCw } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { formatCurrency, formatDateTimeVN, pick, unwrapList } from '../utils/format';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    booking_id: '',
    payer_user_id: '',
    amount: '',
    payment_type: 'DEPOSIT',
    payment_method: 'TRANSFER',
    payment_status: 'PAID',
  });
  const [saving, setSaving] = useState(false);

  async function loadPayments() {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listPayments();
      setPayments(unwrapList(res));
    } catch (err) {
      setError(err.message || 'Không tải được danh sách payments.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPayments();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) => JSON.stringify(p).toLowerCase().includes(q));
  }, [payments, search]);

  const totalAmount = useMemo(
    () =>
      filtered.reduce((sum, p) => sum + Number(pick(p, ['amount', 'total_amount'], 0)), 0),
    [filtered]
  );

  async function handleViewDetail(p) {
    const id = pick(p, ['payment_id', 'id']);
    if (!id) {
      setDetail(p);
      return;
    }
    try {
      const res = await adminApi.getPayment(id);
      setDetail(res?.data || p);
    } catch {
      setDetail(p);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await adminApi.createPayment({
        booking_id: form.booking_id.trim(),
        payer_user_id: form.payer_user_id.trim(),
        amount: Number(form.amount),
        payment_type: form.payment_type,
        payment_method: form.payment_method,
        payment_status: form.payment_status,
      });
      setCreateOpen(false);
      setForm({
        booking_id: '',
        payer_user_id: '',
        amount: '',
        payment_type: 'DEPOSIT',
        payment_method: 'TRANSFER',
        payment_status: 'PAID',
      });
      setNotice('Đã tạo payment mới.');
      await loadPayments();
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
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm payment ID, booking ID, payer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#047857' }}>
            Tổng ({filtered.length} giao dịch): {formatCurrency(totalAmount)}
          </span>
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={loadPayments} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> Tạo Payment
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
                <th>Payment ID</th>
                <th>Booking ID</th>
                <th>Payer User ID</th>
                <th>Số tiền</th>
                <th>Loại / Phương thức</th>
                <th>Trạng thái</th>
                <th>Thời gian</th>
                <th>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    Đang tải lịch sử thanh toán...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">
                    Chưa có giao dịch thanh toán nào.
                  </td>
                </tr>
              ) : (
                filtered.map((p, idx) => {
                  const id = pick(p, ['payment_id', 'id'], idx);
                  const st = pick(p, ['payment_status', 'status'], 'PAID');
                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td>#{pick(p, ['booking_id'], '—')}</td>
                      <td>#{pick(p, ['payer_user_id', 'user_id'], '—')}</td>
                      <td>
                        <strong>{formatCurrency(pick(p, ['amount', 'total_amount'], 0))}</strong>
                      </td>
                      <td>
                        {pick(p, ['payment_type'], '—')} / {pick(p, ['payment_method'], '—')}
                      </td>
                      <td>
                        <Badge status={st} />
                      </td>
                      <td>{formatDateTimeVN(pick(p, ['paid_at', 'created_at']))}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleViewDetail(p)}
                        >
                          <Eye size={14} /> Xem
                        </button>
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
        title="Chi tiết Payment"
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
        open={createOpen}
        title="Ghi nhận thanh toán (POST /payments/create)"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreate}>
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
              <label className="field-label">Payer User ID *</label>
              <input
                type="text"
                className="input"
                value={form.payer_user_id}
                onChange={(e) => setForm((s) => ({ ...s, payer_user_id: e.target.value }))}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Số tiền (VNĐ) *</label>
            <input
              type="number"
              className="input"
              value={form.amount}
              onChange={(e) => setForm((s) => ({ ...s, amount: e.target.value }))}
            />
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">payment_type</label>
              <select
                className="select"
                value={form.payment_type}
                onChange={(e) => setForm((s) => ({ ...s, payment_type: e.target.value }))}
              >
                <option value="DEPOSIT">DEPOSIT</option>
                <option value="FULL">FULL</option>
                <option value="REMAINING">REMAINING</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">payment_status</label>
              <select
                className="select"
                value={form.payment_status}
                onChange={(e) => setForm((s) => ({ ...s, payment_status: e.target.value }))}
              >
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setCreateOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang gửi...' : 'Tạo Payment'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
