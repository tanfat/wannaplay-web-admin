import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, RefreshCw, XCircle } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { flattenUserFields, formatCurrency, formatDateTimeVN, pick, unwrapList } from '../utils/format';

export default function WithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [owners, setOwners] = useState([]);
  const [rawResponse, setRawResponse] = useState(null);
  const [showRaw, setShowRaw] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [search, setSearch] = useState('');

  const [detailItem, setDetailItem] = useState(null);
  const [actionModal, setActionModal] = useState(null); // { item, nextStatus: 'COMPLETED' | 'REJECTED' }
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadAll(nextStatus = statusFilter, nextOwner = ownerFilter) {
    setLoading(true);
    setError('');
    try {
      const [wdRes, ownersRes] = await Promise.allSettled([
        adminApi.listWithdrawals({
          status: nextStatus,
          ownerUserId: nextOwner.trim() || undefined,
        }),
        adminApi.listOwnerProfiles(),
      ]);

      if (wdRes.status === 'rejected') {
        throw wdRes.reason;
      }
      setRawResponse(wdRes.value);
      setWithdrawals(unwrapList(wdRes.value));

      if (ownersRes.status === 'fulfilled') {
        setOwners(unwrapList(ownersRes.value).map(flattenUserFields));
      }
    } catch (err) {
      setError(err.message || 'Không tải được danh sách yêu cầu rút tiền.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll(statusFilter, ownerFilter);
  }, [statusFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return withdrawals.filter((w) => {
      if (!q) return true;
      return [
        w.withdrawal_id,
        w.owner_user_id,
        w.owner_name,
        w.owner_email,
        w.owner_phone,
        w.bank_name,
        w.bank_account_number,
        w.bank_account_name,
        w.status,
        w.admin_note,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [withdrawals, search]);

  const summary = useMemo(() => {
    let pendingCount = 0;
    let pendingAmount = 0;
    let completedAmount = 0;
    withdrawals.forEach((w) => {
      const st = String(w.status || '').toUpperCase();
      const amt = Number(w.amount || 0);
      if (st === 'PENDING') {
        pendingCount += 1;
        if (Number.isFinite(amt)) pendingAmount += amt;
      } else if (st === 'COMPLETED' && Number.isFinite(amt)) {
        completedAmount += amt;
      }
    });
    return { pendingCount, pendingAmount, completedAmount };
  }, [withdrawals]);

  function openAction(item, nextStatus) {
    setActionModal({ item, nextStatus });
    setAdminNote('');
  }

  async function submitAction(e) {
    e.preventDefault();
    if (!actionModal?.item) return;
    const id = pick(actionModal.item, ['withdrawal_id', 'id']);
    if (!id) return;

    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = { status: actionModal.nextStatus };
      if (adminNote.trim()) {
        payload.admin_note = adminNote.trim();
      }
      await adminApi.processWithdrawal(id, payload);
      setNotice(
        actionModal.nextStatus === 'COMPLETED'
          ? `Đã duyệt chi yêu cầu rút tiền #${id}.`
          : `Đã từ chối yêu cầu rút tiền #${id} (tiền được hoàn lại ví chủ sân).`
      );
      setActionModal(null);
      setAdminNote('');
      await loadAll();
    } catch (err) {
      setError(err.message);
      if (err.status === 409) {
        setActionModal(null);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="tabs">
            {['ALL', 'PENDING', 'COMPLETED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                className={`tab-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL' ? `Tất cả (${withdrawals.length})` : st}
              </button>
            ))}
          </div>
          <input
            type="text"
            list="withdrawal-owners-datalist"
            className="input"
            style={{ width: 170 }}
            placeholder="Lọc owner_user_id..."
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') loadAll(statusFilter, ownerFilter);
            }}
          />
          <datalist id="withdrawal-owners-datalist">
            {owners.map((o) => {
              const uid = String(pick(o, ['user_id', 'owner_user_id', 'owner_id', 'id'], ''));
              if (!uid) return null;
              return (
                <option key={uid} value={uid}>
                  {o.user_name || o.email || `Owner #${uid}`}
                </option>
              );
            })}
          </datalist>
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm mã rút, chủ sân, số TK..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={() => setShowRaw((v) => !v)}>
            {showRaw ? 'Ẩn JSON API' : 'Xem JSON API'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => loadAll(statusFilter, ownerFilter)}
            disabled={loading}
          >
            <RefreshCw size={15} /> Làm mới
          </button>
        </div>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 14 }}>
        Chờ duyệt: <strong>{summary.pendingCount}</strong> yêu cầu (
        <strong>{formatCurrency(summary.pendingAmount)}</strong>) · Đã chi:{' '}
        <strong>{formatCurrency(summary.completedAmount)}</strong>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      {showRaw && rawResponse && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Phản hồi thô từ GET /owner/withdrawals</h3>
          </div>
          <pre
            style={{
              margin: 0,
              fontSize: 12,
              overflowX: 'auto',
              background: '#f8fafc',
              padding: 12,
              borderRadius: 8,
            }}
          >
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
                <th>Chủ sân</th>
                <th>Số tiền</th>
                <th>Tài khoản nhận</th>
                <th>Trạng thái</th>
                <th>Xử lý / Thời gian</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Đang tải danh sách yêu cầu rút tiền...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">
                    Không có yêu cầu rút tiền nào phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((w, idx) => {
                  const id = pick(w, ['withdrawal_id', 'id'], idx);
                  const st = String(w.status || 'PENDING').toUpperCase();
                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td>
                        <strong>{w.owner_name || `Owner #${w.owner_user_id || '?'}`}</strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          Owner ID: #{w.owner_user_id || '—'}
                          {w.owner_phone ? ` · ${w.owner_phone}` : ''}
                        </div>
                        {w.owner_email && (
                          <div style={{ fontSize: 12, color: '#64748b' }}>{w.owner_email}</div>
                        )}
                      </td>
                      <td>
                        <strong>{formatCurrency(w.amount)}</strong>
                      </td>
                      <td>
                        <div>
                          <strong>{w.bank_name || '—'}</strong> · {w.bank_account_number || '—'}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {w.bank_account_name || '—'}
                        </div>
                      </td>
                      <td>
                        <Badge status={st} />
                        {w.admin_note && (
                          <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                            {w.admin_note}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontSize: 12 }}>Tạo: {formatDateTimeVN(w.created_at)}</div>
                        {w.processed_at && (
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            Xử lý: {formatDateTimeVN(w.processed_at)}
                            {w.processed_by_name ? ` (${w.processed_by_name})` : ''}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setDetailItem(w)}
                          >
                            <Eye size={14} /> Xem
                          </button>
                          {st === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => openAction(w, 'COMPLETED')}
                              >
                                <CheckCircle2 size={14} /> Duyệt chi
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => openAction(w, 'REJECTED')}
                              >
                                <XCircle size={14} /> Từ chối
                              </button>
                            </>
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
        title={`Chi tiết yêu cầu rút tiền #${pick(detailItem, ['withdrawal_id', 'id'], '')}`}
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
        open={Boolean(actionModal)}
        title={
          actionModal?.nextStatus === 'COMPLETED'
            ? `Duyệt chi yêu cầu #${pick(actionModal?.item, ['withdrawal_id', 'id'], '')}`
            : `Từ chối yêu cầu #${pick(actionModal?.item, ['withdrawal_id', 'id'], '')}`
        }
        onClose={() => setActionModal(null)}
      >
        <form onSubmit={submitAction}>
          <div className="alert alert-info" style={{ marginBottom: 14 }}>
            <div>
              Chủ sân:{' '}
              <strong>
                {actionModal?.item?.owner_name || `Owner #${actionModal?.item?.owner_user_id}`}
              </strong>{' '}
              — Số tiền: <strong>{formatCurrency(actionModal?.item?.amount)}</strong>
            </div>
            <div style={{ fontSize: 12, marginTop: 4 }}>
              {actionModal?.item?.bank_name} · {actionModal?.item?.bank_account_number} ·{' '}
              {actionModal?.item?.bank_account_name}
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Ghi chú của Admin (tùy chọn)</label>
            <textarea
              rows={3}
              className="textarea"
              placeholder={
                actionModal?.nextStatus === 'COMPLETED'
                  ? 'Ví dụ: Đã chuyển khoản thành công'
                  : 'Ví dụ: Sai số tài khoản ngân hàng'
              }
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setActionModal(null)}>
              Hủy
            </button>
            <button
              type="submit"
              className={`btn ${actionModal?.nextStatus === 'COMPLETED' ? 'btn-primary' : 'btn-danger'}`}
              disabled={saving}
            >
              {saving
                ? 'Đang xử lý...'
                : actionModal?.nextStatus === 'COMPLETED'
                  ? 'Xác nhận COMPLETED'
                  : 'Xác nhận REJECTED'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
