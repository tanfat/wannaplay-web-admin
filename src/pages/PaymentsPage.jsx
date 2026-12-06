import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { formatCurrency, formatDateTimeVN, pick, unwrapList } from '../utils/format';

const EMPTY_PAYMENT = {
  payment_id: '',
  booking_id: '',
  payer_user_id: '',
  amount: '',
  payment_type: 'DEPOSIT',
  payment_method: 'CASH',
  status: 'PAID',
  paid_at: '',
};

const EMPTY_TX = {
  payment_transaction_id: '',
  payment_id: '',
  provider: 'PAYOS',
  provider_transaction_id: '',
  status: 'SUCCESS',
  request_reference: '',
};

export default function PaymentsPage() {
  const [subTab, setSubTab] = useState('payments'); // 'payments' | 'transactions'
  const [payments, setPayments] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [detail, setDetail] = useState(null);

  const [paymentModal, setPaymentModal] = useState(null); // null | 'create' | 'edit'
  const [paymentForm, setPaymentForm] = useState(EMPTY_PAYMENT);

  const [txModal, setTxModal] = useState(null); // null | 'create' | 'edit'
  const [txForm, setTxForm] = useState(EMPTY_TX);
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [payRes, txRes] = await Promise.allSettled([
        adminApi.listPayments(),
        adminApi.listPaymentTransactions(),
      ]);
      if (payRes.status === 'fulfilled') setPayments(unwrapList(payRes.value));
      else setError(payRes.reason?.message || 'Không tải được danh sách payments.');

      if (txRes.status === 'fulfilled') setTransactions(unwrapList(txRes.value));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const st = String(pick(p, ['status', 'payment_status'], 'PENDING')).toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return JSON.stringify(p).toLowerCase().includes(q);
    });
  }, [payments, search, statusFilter]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      const st = String(pick(t, ['status'], '')).toUpperCase();
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return JSON.stringify(t).toLowerCase().includes(q);
    });
  }, [transactions, search, statusFilter]);

  const totalPaidAmount = useMemo(
    () =>
      filteredPayments.reduce((sum, p) => {
        const st = String(pick(p, ['status', 'payment_status'], '')).toUpperCase();
        if (st !== 'PAID') return sum;
        return sum + Number(pick(p, ['amount', 'total_amount'], 0));
      }, 0),
    [filteredPayments]
  );

  async function handleViewPaymentDetail(p) {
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

  async function handleViewTxDetail(tx) {
    const id = pick(tx, ['payment_transaction_id', 'id']);
    if (!id) {
      setDetail(tx);
      return;
    }
    try {
      const res = await adminApi.getPaymentTransaction(id);
      setDetail(res?.data || tx);
    } catch {
      setDetail(tx);
    }
  }

  function openCreatePayment() {
    setPaymentForm(EMPTY_PAYMENT);
    setPaymentModal('create');
  }

  function openEditPayment(p) {
    setPaymentForm({
      payment_id: String(pick(p, ['payment_id', 'id'], '')),
      booking_id: String(pick(p, ['booking_id'], '')),
      payer_user_id: String(pick(p, ['payer_user_id', 'user_id'], '')),
      amount: String(pick(p, ['amount', 'total_amount'], '')),
      payment_type: String(pick(p, ['payment_type'], 'DEPOSIT')),
      payment_method: String(pick(p, ['payment_method'], 'CASH')),
      status: String(pick(p, ['status', 'payment_status'], 'PAID')).toUpperCase(),
      paid_at: p.paid_at ? String(p.paid_at) : '',
    });
    setPaymentModal('edit');
  }

  async function submitPayment(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        booking_id: paymentForm.booking_id.trim(),
        payer_user_id: paymentForm.payer_user_id.trim(),
        amount: Number(paymentForm.amount),
        payment_type: paymentForm.payment_type,
        payment_method: paymentForm.payment_method,
        status: paymentForm.status,
      };
      if (paymentForm.paid_at.trim()) {
        payload.paid_at = paymentForm.paid_at.trim();
      }
      if (!payload.booking_id || !payload.payer_user_id || !Number.isFinite(payload.amount) || payload.amount <= 0) {
        throw new Error('Vui lòng nhập booking_id, payer_user_id và số tiền > 0.');
      }

      if (paymentModal === 'create') {
        await adminApi.createPayment(payload);
        setNotice('Đã tạo payment mới.');
      } else {
        await adminApi.updatePayment(paymentForm.payment_id, payload);
        setNotice(`Đã cập nhật payment #${paymentForm.payment_id}.`);
      }
      setPaymentModal(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deletePayment(p) {
    const id = pick(p, ['payment_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Xóa payment #${id}?`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deletePayment(id);
      setNotice(`Đã xóa payment #${id}.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  function openCreateTx() {
    setTxForm(EMPTY_TX);
    setTxModal('create');
  }

  function openEditTx(tx) {
    setTxForm({
      payment_transaction_id: String(pick(tx, ['payment_transaction_id', 'id'], '')),
      payment_id: String(pick(tx, ['payment_id'], '')),
      provider: String(pick(tx, ['provider'], 'PAYOS')),
      provider_transaction_id: String(pick(tx, ['provider_transaction_id'], '')),
      status: String(pick(tx, ['status'], 'SUCCESS')).toUpperCase(),
      request_reference: String(pick(tx, ['request_reference'], '')),
    });
    setTxModal('edit');
  }

  async function submitTx(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        payment_id: txForm.payment_id.trim(),
        provider: txForm.provider.trim(),
        provider_transaction_id: txForm.provider_transaction_id.trim() || undefined,
        status: txForm.status.trim(),
        request_reference: txForm.request_reference.trim(),
      };
      if (!payload.payment_id || !payload.provider || !payload.status || !payload.request_reference) {
        throw new Error('Bắt buộc nhập payment_id, provider, status và request_reference.');
      }
      if (txModal === 'create') {
        await adminApi.createPaymentTransaction(payload);
        setNotice('Đã tạo payment transaction mới.');
      } else {
        await adminApi.updatePaymentTransaction(txForm.payment_transaction_id, payload);
        setNotice(`Đã cập nhật transaction #${txForm.payment_transaction_id}.`);
      }
      setTxModal(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteTx(tx) {
    const id = pick(tx, ['payment_transaction_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Xóa payment transaction #${id}?`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deletePaymentTransaction(id);
      setNotice(`Đã xóa transaction #${id}.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${subTab === 'payments' ? 'active' : ''}`}
              onClick={() => {
                setSubTab('payments');
                setStatusFilter('ALL');
              }}
            >
              Payments ({payments.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${subTab === 'transactions' ? 'active' : ''}`}
              onClick={() => {
                setSubTab('transactions');
                setStatusFilter('ALL');
              }}
            >
              Giao dịch cổng TT ({transactions.length})
            </button>
          </div>
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm ID, booking ID, provider, ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {subTab === 'payments' && (
            <select
              className="select"
              style={{ width: 'auto', minWidth: 130 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PAID">PAID</option>
              <option value="PENDING">PENDING</option>
              <option value="FAILED">FAILED</option>
              <option value="REFUNDED">REFUNDED</option>
            </select>
          )}
          {subTab === 'payments' && (
            <span style={{ fontSize: 13, fontWeight: 700, color: '#047857' }}>
              Tổng đã thu (PAID): {formatCurrency(totalPaidAmount)}
            </span>
          )}
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={loadAll} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          {subTab === 'payments' ? (
            <button type="button" className="btn btn-primary" onClick={openCreatePayment}>
              <Plus size={15} /> Tạo Payment
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={openCreateTx}>
              <Plus size={15} /> Tạo Transaction
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      {subTab === 'payments' ? (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Booking ID</th>
                  <th>Payer ID</th>
                  <th>Số tiền</th>
                  <th>Loại / Phương thức</th>
                  <th>Trạng thái</th>
                  <th>Thời gian</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="empty-state">
                      Đang tải lịch sử thanh toán...
                    </td>
                  </tr>
                ) : filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state">
                      Chưa có giao dịch thanh toán nào.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p, idx) => {
                    const id = pick(p, ['payment_id', 'id'], idx);
                    const st = String(pick(p, ['status', 'payment_status'], 'PENDING')).toUpperCase();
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
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleViewPaymentDetail(p)}
                            >
                              <Eye size={14} /> Xem
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditPayment(p)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => deletePayment(p)}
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
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tx ID</th>
                  <th>Payment ID</th>
                  <th>Provider</th>
                  <th>Provider Tx ID</th>
                  <th>Reference</th>
                  <th>Trạng thái</th>
                  <th>Thời gian</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="empty-state">
                      Đang tải payment transactions...
                    </td>
                  </tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state">
                      Chưa có bản ghi payment transaction nào.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx, idx) => {
                    const id = pick(tx, ['payment_transaction_id', 'id'], idx);
                    const st = String(pick(tx, ['status'], 'PENDING')).toUpperCase();
                    return (
                      <tr key={id}>
                        <td>#{id}</td>
                        <td>#{pick(tx, ['payment_id'], '—')}</td>
                        <td><strong>{pick(tx, ['provider'], '—')}</strong></td>
                        <td>{pick(tx, ['provider_transaction_id'], '—')}</td>
                        <td>{pick(tx, ['request_reference'], '—')}</td>
                        <td>
                          <Badge status={st === 'SUCCESS' ? 'PAID' : st} />
                        </td>
                        <td>{formatDateTimeVN(pick(tx, ['created_at', 'updated_at']))}</td>
                        <td>
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleViewTxDetail(tx)}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditTx(tx)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => deleteTx(tx)}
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
      )}

      <Modal
        open={Boolean(detail)}
        title="Chi tiết bản ghi"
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
        open={Boolean(paymentModal)}
        title={paymentModal === 'create' ? 'Tạo Payment (POST /payments/create)' : `Sửa Payment #${paymentForm.payment_id}`}
        onClose={() => setPaymentModal(null)}
      >
        <form onSubmit={submitPayment}>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Booking ID *</label>
              <input
                type="text"
                className="input"
                value={paymentForm.booking_id}
                onChange={(e) => setPaymentForm((s) => ({ ...s, booking_id: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Payer User ID *</label>
              <input
                type="text"
                className="input"
                value={paymentForm.payer_user_id}
                onChange={(e) => setPaymentForm((s) => ({ ...s, payer_user_id: e.target.value }))}
              />
            </div>
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Số tiền (VNĐ) *</label>
              <input
                type="number"
                className="input"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm((s) => ({ ...s, amount: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">payment_method *</label>
              <select
                className="select"
                value={paymentForm.payment_method}
                onChange={(e) => setPaymentForm((s) => ({ ...s, payment_method: e.target.value }))}
              >
                <option value="CASH">CASH</option>
                <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                <option value="PAYOS">PAYOS</option>
                <option value="VNPAY">VNPAY</option>
              </select>
            </div>
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">payment_type *</label>
              <select
                className="select"
                value={paymentForm.payment_type}
                onChange={(e) => setPaymentForm((s) => ({ ...s, payment_type: e.target.value }))}
              >
                <option value="DEPOSIT">DEPOSIT</option>
                <option value="FULL">FULL</option>
                <option value="REMAINING">REMAINING</option>
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">status</label>
              <select
                className="select"
                value={paymentForm.status}
                onChange={(e) => setPaymentForm((s) => ({ ...s, status: e.target.value }))}
              >
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
                <option value="FAILED">FAILED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">paid_at (ISO, tùy chọn)</label>
            <input
              type="text"
              className="input"
              placeholder="Ví dụ: 2026-12-06T10:00:00+07:00"
              value={paymentForm.paid_at}
              onChange={(e) => setPaymentForm((s) => ({ ...s, paid_at: e.target.value }))}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setPaymentModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu Payment'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(txModal)}
        title={txModal === 'create' ? 'Tạo Payment Transaction' : `Sửa Transaction #${txForm.payment_transaction_id}`}
        onClose={() => setTxModal(null)}
      >
        <form onSubmit={submitTx}>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Payment ID *</label>
              <input
                type="text"
                className="input"
                value={txForm.payment_id}
                onChange={(e) => setTxForm((s) => ({ ...s, payment_id: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Provider *</label>
              <input
                type="text"
                className="input"
                placeholder="PAYOS / VNPAY..."
                value={txForm.provider}
                onChange={(e) => setTxForm((s) => ({ ...s, provider: e.target.value }))}
              />
            </div>
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Status *</label>
              <input
                type="text"
                className="input"
                placeholder="SUCCESS / PENDING / FAILED"
                value={txForm.status}
                onChange={(e) => setTxForm((s) => ({ ...s, status: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Request Reference *</label>
              <input
                type="text"
                className="input"
                placeholder="ref-001"
                value={txForm.request_reference}
                onChange={(e) => setTxForm((s) => ({ ...s, request_reference: e.target.value }))}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Provider Transaction ID</label>
            <input
              type="text"
              className="input"
              value={txForm.provider_transaction_id}
              onChange={(e) => setTxForm((s) => ({ ...s, provider_transaction_id: e.target.value }))}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setTxModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu Transaction'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
