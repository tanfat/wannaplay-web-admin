import React, { useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarCheck,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Settings2,
  Star,
  Tags,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  clearSession,
  getApiBase,
  getDefaultApiBase,
  getStoredSession,
  saveSession,
  setApiBase,
  setUnauthorizedHandler,
} from './api/client';
import { Modal } from './components/Ui';
import BookingsPage from './pages/BookingsPage';
import CatalogPage from './pages/CatalogPage';
import DashboardPage from './pages/DashboardPage';
import FacilitiesPage from './pages/FacilitiesPage';
import LoginPage from './pages/LoginPage';
import NotificationsPage from './pages/NotificationsPage';
import OwnerProfilesPage from './pages/OwnerProfilesPage';
import PaymentsPage from './pages/PaymentsPage';
import ReviewsPage from './pages/ReviewsPage';
import UsersPage from './pages/UsersPage';
import WithdrawalsPage from './pages/WithdrawalsPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', desc: 'Dashboard & thống kê toàn hệ thống', icon: LayoutDashboard },
  { id: 'owners', label: 'Duyệt chủ sân', desc: 'Hồ sơ đăng ký kinh doanh (owner-profiles)', icon: UserCheck },
  { id: 'users', label: 'Người dùng', desc: 'Quản lý user-profiles trên hệ thống', icon: Users },
  { id: 'facilities', label: 'Cơ sở & Sân', desc: 'Cơ sở thể thao, sân con và trạng thái', icon: Building2 },
  { id: 'bookings', label: 'Đặt sân', desc: 'Theo dõi, xác nhận, hủy hoặc xóa đơn', icon: CalendarCheck },
  { id: 'payments', label: 'Thanh toán & Giao dịch', desc: 'Quản lý payments và payment-transactions', icon: CreditCard },
  { id: 'withdrawals', label: 'Rút tiền chủ sân', desc: 'Duyệt / từ chối yêu cầu rút tiền (/owner/withdrawals)', icon: Wallet },
  { id: 'reviews', label: 'Đánh giá', desc: 'Quản lý đánh giá cơ sở (/reviews)', icon: Star },
  { id: 'catalog', label: 'Thể thao & Roles', desc: 'Quản lý sport-types và roles hệ thống', icon: Tags },
  { id: 'notifications', label: 'Thông báo', desc: 'Gửi thông báo SYSTEM tới người dùng', icon: Bell },
];

export default function App() {
  const [session, setSession] = useState(() => getStoredSession());
  const [authNotice, setAuthNotice] = useState('');
  const [activePage, setActivePage] = useState('dashboard');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiInput, setApiInput] = useState(() => getApiBase());

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      clearSession();
      setSession({ token: null, user: null });
      setAuthNotice(msg || 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
    });
  }, []);

  function handleLoginSuccess(token, user) {
    saveSession(token, user);
    setAuthNotice('');
    setSession({ token, user });
    setActivePage('dashboard');
  }

  function handleLogout() {
    clearSession();
    setSession({ token: null, user: null });
  }

  function handleSaveApi(e) {
    e.preventDefault();
    setApiBase(apiInput);
    setSettingsOpen(false);
    window.location.reload();
  }

  if (!session.token) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} initialNotice={authNotice} />;
  }

  const currentMeta = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  function renderPage() {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActivePage} />;
      case 'owners':
        return <OwnerProfilesPage />;
      case 'users':
        return <UsersPage />;
      case 'facilities':
        return <FacilitiesPage />;
      case 'bookings':
        return <BookingsPage />;
      case 'payments':
        return <PaymentsPage />;
      case 'withdrawals':
        return <WithdrawalsPage />;
      case 'reviews':
        return <ReviewsPage />;
      case 'catalog':
        return <CatalogPage />;
      case 'notifications':
        return <NotificationsPage />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo" style={{ width: 38, height: 38, fontSize: 17 }}>
            W
          </div>
          <div>
            <div className="sidebar-brand-title">WannaPlay Admin</div>
            <div className="sidebar-brand-sub">Quản trị hệ thống</div>
          </div>
        </div>

        <div className="nav-section-label">Điều hướng</div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-item-left">
                <Icon size={17} />
                <span>{item.label}</span>
              </span>
            </button>
          );
        })}

        <div className="sidebar-footer">
          <div className="admin-chip">
            <div className="admin-chip-name">{session.user?.user_name || 'Administrator'}</div>
            <div className="admin-chip-email">{session.user?.email || 'ADMIN'}</div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#e2e8f0', borderColor: 'rgba(255,255,255,0.12)' }}
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 size={14} /> API: {getApiBase()}
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
            <LogOut size={14} /> Đăng xuất
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <h2 className="topbar-title">{currentMeta.label}</h2>
            <p className="topbar-sub">{currentMeta.desc}</p>
          </div>
          <div className="topbar-actions">
            <span className="badge badge-success">Role: {session.user?.role || 'ADMIN'}</span>
          </div>
        </header>
        <div className="page-content">{renderPage()}</div>
      </main>

      <Modal
        open={settingsOpen}
        title="Cấu hình địa chỉ Backend API"
        onClose={() => setSettingsOpen(false)}
      >
        <form onSubmit={handleSaveApi}>
          <div className="field-group">
            <label className="field-label">API Base URL</label>
            <input
              type="text"
              className="input"
              value={apiInput}
              onChange={(e) => setApiInput(e.target.value)}
              placeholder={getDefaultApiBase()}
            />
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Dùng <code>/api</code> khi chạy Vite dev server (tự proxy sang{' '}
              <code>http://103.173.154.88:3000</code>, không cần bật CORS). Hoặc nhập{' '}
              <code>http://103.173.154.88:3000</code> nếu backend đã bật CORS.
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setSettingsOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu & Tải lại
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
