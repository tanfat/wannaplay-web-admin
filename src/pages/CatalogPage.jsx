import React, { useEffect, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Modal } from '../components/Ui';
import { pick, unwrapList } from '../utils/format';

export default function CatalogPage() {
  const [subTab, setSubTab] = useState('sport-types'); // 'sport-types' | 'roles'
  const [sportTypes, setSportTypes] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [editId, setEditId] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [sportRes, roleRes] = await Promise.allSettled([
        adminApi.listSportTypes(),
        adminApi.listRoles(),
      ]);
      if (sportRes.status === 'fulfilled') setSportTypes(unwrapList(sportRes.value));
      else setError(sportRes.reason?.message || 'Lỗi tải loại thể thao.');

      if (roleRes.status === 'fulfilled') setRoles(unwrapList(roleRes.value));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openCreate() {
    setEditId('');
    setNameInput('');
    setModalMode('create');
  }

  function openEdit(item) {
    if (subTab === 'sport-types') {
      setEditId(String(pick(item, ['sport_type_id', 'id'], '')));
      setNameInput(String(pick(item, ['sport_name', 'name'], '')));
    } else {
      setEditId(String(pick(item, ['role_id', 'id'], '')));
      setNameInput(String(pick(item, ['role_name', 'name'], '')));
    }
    setModalMode('edit');
  }

  async function handleSave(e) {
    e.preventDefault();
    const val = nameInput.trim();
    if (!val) {
      setError('Vui lòng nhập tên.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (subTab === 'sport-types') {
        if (modalMode === 'create') {
          await adminApi.createSportType({ sport_name: val });
          setNotice(`Đã thêm loại thể thao "${val}".`);
        } else {
          await adminApi.updateSportType(editId, { sport_name: val });
          setNotice(`Đã cập nhật loại thể thao #${editId}.`);
        }
      } else {
        if (modalMode === 'create') {
          await adminApi.createRole({ role_name: val.toUpperCase() });
          setNotice(`Đã thêm role "${val.toUpperCase()}".`);
        } else {
          await adminApi.updateRole(editId, { role_name: val.toUpperCase() });
          setNotice(`Đã cập nhật role #${editId}.`);
        }
      }
      setModalMode(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    const isSport = subTab === 'sport-types';
    const id = pick(item, isSport ? ['sport_type_id', 'id'] : ['role_id', 'id']);
    const label = pick(item, isSport ? ['sport_name', 'name'] : ['role_name', 'name'], `#${id}`);
    if (!id) return;
    if (!window.confirm(`Xóa "${label}" (#${id})?`)) return;
    setError('');
    setNotice('');
    try {
      if (isSport) await adminApi.deleteSportType(id);
      else await adminApi.deleteRole(id);
      setNotice(`Đã xóa "${label}".`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const rows = subTab === 'sport-types' ? sportTypes : roles;

  return (
    <>
      <div className="toolbar">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${subTab === 'sport-types' ? 'active' : ''}`}
            onClick={() => setSubTab('sport-types')}
          >
            Loại thể thao ({sportTypes.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${subTab === 'roles' ? 'active' : ''}`}
            onClick={() => setSubTab('roles')}
          >
            Vai trò hệ thống ({roles.length})
          </button>
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={loadAll} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> {subTab === 'sport-types' ? 'Thêm môn thể thao' : 'Thêm Role'}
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
                <th>{subTab === 'sport-types' ? 'Tên loại thể thao (sport_name)' : 'Tên vai trò (role_name)'}</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="empty-state">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="empty-state">
                    Chưa có dữ liệu.
                  </td>
                </tr>
              ) : (
                rows.map((item, idx) => {
                  const isSport = subTab === 'sport-types';
                  const id = pick(item, isSport ? ['sport_type_id', 'id'] : ['role_id', 'id'], idx);
                  const name = pick(item, isSport ? ['sport_name', 'name'] : ['role_name', 'name'], '—');
                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td><strong>{name}</strong></td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEdit(item)}
                          >
                            <Pencil size={14} /> Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(item)}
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
        title={
          subTab === 'sport-types'
            ? (modalMode === 'create' ? 'Thêm loại thể thao' : `Sửa loại thể thao #${editId}`)
            : (modalMode === 'create' ? 'Thêm Role mới' : `Sửa Role #${editId}`)
        }
        onClose={() => setModalMode(null)}
      >
        <form onSubmit={handleSave}>
          <div className="field-group">
            <label className="field-label">
              {subTab === 'sport-types' ? 'Tên loại thể thao *' : 'Tên Role *'}
            </label>
            <input
              type="text"
              className="input"
              placeholder={subTab === 'sport-types' ? 'Ví dụ: Tennis' : 'Ví dụ: MODERATOR'}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setModalMode(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
