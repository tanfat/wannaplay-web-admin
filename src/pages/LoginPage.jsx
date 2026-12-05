import React, { useState } from 'react';
import { LogIn, Settings2, ShieldCheck } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { getApiBase, getDefaultApiBase, setApiBase } from '../api/client';

export default function LoginPage({ onLoginSuccess, initialNotice }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [apiUrl, setApiUrl] = useState(getApiBase());
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialNotice || '');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setApiBase(apiUrl);

    if (!email.trim() || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu Admin.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminApi.signIn(email.trim(), password);
      const token = res?.data?.accessToken;
      const user = res?.data?.user;
      if (!token || !user) {
        throw new Error('Phản hồi đăng nhập không hợp lệ (thiếu accessToken).');
      }
      if (String(user.role || '').toUpperCase() !== 'ADMIN') {
        throw new Error(`Tài khoản này có role "${user.role}", không phải ADMIN.`);
      }
      onLoginSuccess(token, user);
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="brand-row">
          <div className="brand-logo">W</div>
          <div>
            <h1>WannaPlay Web Admin</h1>
            <p className="login-sub">Cổng quản trị hệ thống đặt sân thể thao</p>
          </div>
        </div>

        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <ShieldCheck size={16} /> Yêu cầu tài khoản role ADMIN
          </div>
          <div style={{ fontSize: 12, marginTop: 4 }}>
            API đăng nhập gửi <code>role: &quot;ADMIN&quot;</code> tới{' '}
            <code>POST /auth/signIn</code>.
          </div>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        <div className="field-group">
          <label className="field-label" htmlFor="admin-email">
            Email Admin
          </label>
          <input
            id="admin-email"
            type="email"
            className="input"
            placeholder="admin@wannaplay.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="admin-password">
            Mật khẩu
          </label>
          <input
            id="admin-password"
            type="password"
            className="input"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: 14 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setShowApiConfig((prev) => !prev)}
          >
            <Settings2 size={14} /> Cấu hình API ({apiUrl})
          </button>
          {showApiConfig && (
            <div style={{ marginTop: 10 }}>
              <input
                type="text"
                className="input"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder={getDefaultApiBase()}
              />
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>
                Mặc định <code>/api</code> dùng Vite proxy trỏ về{' '}
                <code>http://103.173.154.88:3000</code> để tránh lỗi CORS trên trình duyệt.
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%', padding: '11px 16px' }}
          disabled={loading}
        >
          <LogIn size={16} /> {loading ? 'Đang đăng nhập...' : 'Đăng nhập quản trị'}
        </button>
      </form>
    </div>
  );
}
