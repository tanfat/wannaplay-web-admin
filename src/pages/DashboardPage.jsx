import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  CreditCard,
  RefreshCw,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, StatCard } from '../components/Ui';
import {
  formatCurrency,
  formatDateTimeVN,
  getVNDateKey,
  pick,
  unwrapList,
} from '../utils/format';

export default function DashboardPage({ onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [warnings, setWarnings] = useState([]);
  const [data, setData] = useState({
    owners: [],
    users: [],
    facilities: [],
    fields: [],
    bookings: [],
    payments: [],
    withdrawals: [],
  });

  async function loadAll() {
    setLoading(true);
    const results = await Promise.allSettled([
      adminApi.listUsers({ role: 'OWNER' }),
      adminApi.listUsers(),
      adminApi.listFacilities(),
      adminApi.listFields(),
      adminApi.listBookings(),
      adminApi.listPayments(),
      adminApi.listWithdrawals(),
    ]);

    const labels = [
      'GET /users?role=OWNER',
      'GET /users',
      'GET /facilities',
      'GET /fields',
      'GET /bookings',
      'GET /payments',
      'GET /owner/withdrawals',
    ];
    const errs = [];
    results.forEach((res, idx) => {
      if (res.status === 'rejected') {
        errs.push(`${labels[idx]}: ${res.reason?.message || 'Lỗi'}`);
      }
    });
    setWarnings(errs);

    setData({
      owners: results[0].status === 'fulfilled' ? unwrapList(results[0].value) : [],
      users: results[1].status === 'fulfilled' ? unwrapList(results[1].value) : [],
      facilities: results[2].status === 'fulfilled' ? unwrapList(results[2].value) : [],
      fields: results[3].status === 'fulfilled' ? unwrapList(results[3].value) : [],
      bookings: results[4].status === 'fulfilled' ? unwrapList(results[4].value) : [],
      payments: results[5].status === 'fulfilled' ? unwrapList(results[5].value) : [],
      withdrawals: results[6].status === 'fulfilled' ? unwrapList(results[6].value) : [],
    });
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  const stats = useMemo(() => {
    const pendingOwners = data.owners.filter((o) => {
      const st = String(o.business_registration_status || '').toUpperCase();
      return !st || st === 'PENDING';
    }).length;

    const pendingWithdrawals = data.withdrawals.filter(
      (w) => String(w.status || '').toUpperCase() === 'PENDING'
    );
    const pendingWithdrawalAmount = pendingWithdrawals.reduce(
      (sum, w) => sum + Number(w.amount || 0),
      0
    );

    const statusCount = {
      PENDING: 0,
      CONFIRMED: 0,
      IN_USE: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    const todayKey = getVNDateKey(new Date());
    let bookingsToday = 0;

    data.bookings.forEach((b) => {
      const s = String(pick(b, ['booking_status', 'status'], '')).toUpperCase();
      if (statusCount[s] !== undefined) statusCount[s] += 1;
      const playKey = getVNDateKey(pick(b, ['start_at', 'created_at'], ''));
      if (s !== 'CANCELLED' && playKey === todayKey) {
        bookingsToday += 1;
      }
    });

    // Tính tuần hiện tại (Thứ 2 -> Chủ nhật) theo Asia/Ho_Chi_Minh
    const nowParts = todayKey.split('-').map(Number);
    const vnTodayDate = new Date(Date.UTC(nowParts[0], nowParts[1] - 1, nowParts[2]));
    const jsDow = vnTodayDate.getUTCDay(); // 0=CN..6=T7
    const mondayOffset = jsDow === 0 ? -6 : 1 - jsDow;
    const weekStartDate = new Date(vnTodayDate.getTime() + mondayOffset * 86400000);
    const weekEndDate = new Date(weekStartDate.getTime() + 6 * 86400000);
    const weekStartKey = weekStartDate.toISOString().slice(0, 10);
    const weekEndKey = weekEndDate.toISOString().slice(0, 10);

    let paidTotal = 0;
    let revenueToday = 0;
    let revenueThisWeek = 0;

    data.payments.forEach((p) => {
      const st = String(pick(p, ['status', 'payment_status'], 'PENDING')).toUpperCase();
      if (st !== 'PAID') return;
      const amt = Number(pick(p, ['amount', 'total_amount'], 0));
      if (!Number.isFinite(amt) || amt <= 0) return;

      paidTotal += amt;
      const pKey = getVNDateKey(pick(p, ['paid_at', 'created_at'], ''));
      if (pKey === todayKey) revenueToday += amt;
      if (pKey >= weekStartKey && pKey <= weekEndKey) revenueThisWeek += amt;
    });

    // 7-day chart in Asia/Ho_Chi_Minh
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86400000);
      const key = getVNDateKey(d);
      const short = `${key.slice(8, 10)}/${key.slice(5, 7)}`;
      days.push({ key, label: short, count: 0, revenue: 0 });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));
    data.bookings.forEach((b) => {
      const dateRaw = pick(b, ['start_at', 'created_at'], '');
      const key = getVNDateKey(dateRaw);
      const slot = dayMap.get(key);
      if (slot) {
        slot.count += 1;
        const st = String(pick(b, ['booking_status', 'status'], '')).toUpperCase();
        if (st !== 'CANCELLED') {
          slot.revenue += Number(pick(b, ['total_amount', 'total_price', 'deposit_amount'], 0));
        }
      }
    });

    const maxRevenue = Math.max(...days.map((d) => d.revenue), 1);

    return {
      pendingOwners,
      statusCount,
      bookingsToday,
      paidTotal,
      revenueToday,
      revenueThisWeek,
      days,
      maxRevenue,
      pendingWithdrawalsCount: pendingWithdrawals.length,
      pendingWithdrawalAmount,
      recentBookings: [...data.bookings].slice(0, 6),
      recentPayments: [...data.payments].slice(0, 6),
    };
  }, [data]);

  return (
    <>
      <div className="toolbar">
        <div>
          <span style={{ fontSize: 13, color: '#64748b' }}>
            Tổng hợp số liệu toàn hệ thống (múi giờ Asia/Ho_Chi_Minh, doanh thu từ payments PAID)
          </span>
        </div>
        <button type="button" className="btn btn-outline" onClick={loadAll} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Đang tải...' : 'Làm mới dữ liệu'}
        </button>
      </div>

      {warnings.length > 0 && (
        <div className="alert alert-error">
          <strong>Một số API không phản hồi như mong đợi:</strong>
          <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Chủ sân chờ duyệt"
          value={stats.pendingOwners}
          sub={`Tổng ${data.owners.length} tài khoản chủ sân`}
          icon={UserCheck}
          tint="#b45309"
          bg="#fffbeb"
        />
        <StatCard
          label="Người dùng hệ thống"
          value={data.users.length}
          sub="Tổng tài khoản (PLAYER / OWNER / ADMIN)"
          icon={Users}
          tint="#1d4ed8"
          bg="#eff6ff"
        />
        <StatCard
          label="Cơ sở & Sân con"
          value={`${data.facilities.length} / ${data.fields.length}`}
          sub={`${data.fields.filter((f) => String(f.status || '').toUpperCase() === 'ACTIVE').length} sân đang ACTIVE`}
          icon={Building2}
          tint="#047857"
          bg="#ecfdf5"
        />
        <StatCard
          label="Đơn đặt hôm nay"
          value={stats.bookingsToday}
          sub={`Tổng ${data.bookings.length} đơn toàn hệ thống`}
          icon={CalendarCheck}
          tint="#0f766e"
          bg="#f0fdfa"
        />
        <StatCard
          label="Doanh thu tuần (PAID)"
          value={formatCurrency(stats.revenueThisWeek)}
          sub={`Hôm nay: ${formatCurrency(stats.revenueToday)} · Tổng: ${formatCurrency(stats.paidTotal)}`}
          icon={CreditCard}
          tint="#059669"
          bg="#ecfdf5"
        />
        <StatCard
          label="Rút tiền chờ duyệt"
          value={stats.pendingWithdrawalsCount}
          sub={`Chờ chi: ${formatCurrency(stats.pendingWithdrawalAmount)} · Tổng ${data.withdrawals.length} yêu cầu`}
          icon={Wallet}
          tint="#7c3aed"
          bg="#f5f3ff"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Lượng đặt & Giá trị booking 7 ngày gần nhất</h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>Theo ngày bắt đầu</span>
          </div>
          <div className="chart-bars">
            {stats.days.map((d) => {
              const pct = d.revenue > 0 ? Math.max(10, Math.round((d.revenue / stats.maxRevenue) * 100)) : 4;
              return (
                <div key={d.key} className="chart-col" title={`${d.label}: ${d.count} đơn — ${formatCurrency(d.revenue)}`}>
                  <div className="chart-val">{d.count} đơn</div>
                  <div className="chart-bar" style={{ height: `${pct}%` }} />
                  <div className="chart-label">{d.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Phân bố trạng thái đặt sân</h3>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('bookings')}
            >
              Xem tất cả
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Object.entries(stats.statusCount).map(([key, count]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  background: '#f8fafc',
                  borderRadius: 9,
                }}
              >
                <Badge status={key}>{key}</Badge>
                <strong>{count} đơn</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Đơn đặt sân gần đây</h3>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('bookings')}
            >
              Quản lý đơn
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Khách / Sân</th>
                  <th>Giờ chơi</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentBookings.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      Chưa có đơn đặt sân nào.
                    </td>
                  </tr>
                ) : (
                  stats.recentBookings.map((b, i) => {
                    const id = pick(b, ['booking_id', 'id'], i);
                    return (
                      <tr key={id}>
                        <td>#{id}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {pick(b, ['field_name', 'facility_name'], 'Sân')}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {pick(b, ['user_name', 'user_id'], 'Khách')}
                          </div>
                        </td>
                        <td>{formatDateTimeVN(pick(b, ['start_at', 'created_at']))}</td>
                        <td>
                          <Badge status={pick(b, ['booking_status', 'status'], 'PENDING')} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Giao dịch thanh toán gần đây</h3>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('payments')}
            >
              Xem Payments
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Booking</th>
                  <th>Số tiền</th>
                  <th>Loại</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentPayments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      Chưa có dữ liệu payment.
                    </td>
                  </tr>
                ) : (
                  stats.recentPayments.map((p, i) => {
                    const id = pick(p, ['payment_id', 'id'], i);
                    return (
                      <tr key={id}>
                        <td>#{id}</td>
                        <td>#{pick(p, ['booking_id'], '—')}</td>
                        <td>
                          <strong>{formatCurrency(pick(p, ['amount', 'total_amount'], 0))}</strong>
                        </td>
                        <td>
                          <Badge status={pick(p, ['status', 'payment_status'], 'PENDING')}>
                            {pick(p, ['payment_type', 'payment_method', 'status'], 'PENDING')}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
