import React, { useEffect, useMemo, useState } from 'react';
import { Building2, MapPin, Pencil, Plus, RefreshCw, Trash2, Upload } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { Badge, Modal } from '../components/Ui';
import { formatCurrency, pick, unwrapList } from '../utils/format';

const EMPTY_FACILITY = {
  facility_id: '',
  facility_name: '',
  description: '',
  address_text: '',
  longitude: '106.7',
  latitude: '10.77',
  qr_code_url: '',
};

const EMPTY_FIELD = {
  field_id: '',
  facility_id: '',
  field_name: '',
  sport_type_id: '1',
  description: '',
  base_price: '200000',
  image_url: '',
};

export default function FacilitiesPage() {
  const [subTab, setSubTab] = useState('facilities'); // 'facilities' | 'fields'
  const [facilities, setFacilities] = useState([]);
  const [fields, setFields] = useState([]);
  const [sportTypes, setSportTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [facilityFilter, setFacilityFilter] = useState('ALL');

  const [facModal, setFacModal] = useState(null); // null | 'create' | 'edit'
  const [facForm, setFacForm] = useState(EMPTY_FACILITY);
  const [fieldModal, setFieldModal] = useState(null); // null | 'create' | 'edit'
  const [fieldForm, setFieldForm] = useState(EMPTY_FIELD);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [facRes, fieldRes, sportRes] = await Promise.allSettled([
        adminApi.listFacilities(),
        adminApi.listFields(),
        adminApi.listSportTypes(),
      ]);
      if (facRes.status === 'fulfilled') setFacilities(unwrapList(facRes.value));
      else setError(facRes.reason?.message || 'Lỗi tải cơ sở.');

      if (fieldRes.status === 'fulfilled') setFields(unwrapList(fieldRes.value));
      if (sportRes.status === 'fulfilled') setSportTypes(unwrapList(sportRes.value));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filteredFacilities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return facilities;
    return facilities.filter((f) =>
      [f.facility_id, f.facility_name, f.address_text, f.description]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [facilities, search]);

  const filteredFields = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fields.filter((f) => {
      const fid = String(pick(f, ['facility_id'], ''));
      if (facilityFilter !== 'ALL' && fid !== facilityFilter) return false;
      if (!q) return true;
      return [f.field_id, f.field_name, f.facility_name, f.sport_name, f.status]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [fields, facilityFilter, search]);

  function openCreateFacility() {
    setFacForm(EMPTY_FACILITY);
    setFacModal('create');
  }

  function openEditFacility(f) {
    setFacForm({
      facility_id: String(pick(f, ['facility_id', 'id'], '')),
      facility_name: f.facility_name || '',
      description: f.description || '',
      address_text: f.address_text || '',
      longitude: String(f.longitude ?? '106.7'),
      latitude: String(f.latitude ?? '10.77'),
      qr_code_url: f.qr_code_url || '',
    });
    setFacModal('edit');
  }

  function openCreateField() {
    const firstFacId = facilities[0] ? String(pick(facilities[0], ['facility_id', 'id'], '')) : '';
    const firstSportId = sportTypes[0] ? String(pick(sportTypes[0], ['sport_type_id', 'id'], '1')) : '1';
    setFieldForm({ ...EMPTY_FIELD, facility_id: firstFacId, sport_type_id: firstSportId });
    setFieldModal('create');
  }

  function openEditField(f) {
    setFieldForm({
      field_id: String(pick(f, ['field_id', 'id'], '')),
      facility_id: String(pick(f, ['facility_id'], '')),
      field_name: f.field_name || '',
      sport_type_id: String(pick(f, ['sport_type_id'], '1')),
      description: f.description || '',
      base_price: String(f.base_price ?? '200000'),
      image_url: f.image_url || '',
    });
    setFieldModal('edit');
  }

  async function handleUploadImage(file, purpose, onUrl) {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await adminApi.uploadImage(file, purpose);
      const url = res?.data?.secure_url;
      if (url) onUrl(url);
    } catch (err) {
      setError(`Upload ảnh thất bại: ${err.message}`);
    } finally {
      setUploading(false);
    }
  }

  async function saveFacility(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        facility_name: facForm.facility_name.trim(),
        description: facForm.description.trim(),
        address_text: facForm.address_text.trim(),
        longitude: Number(facForm.longitude),
        latitude: Number(facForm.latitude),
        qr_code_url: facForm.qr_code_url.trim() || null,
      };
      if (!payload.facility_name || !payload.address_text) {
        throw new Error('Tên cơ sở và địa chỉ là bắt buộc.');
      }
      if (facModal === 'create') {
        await adminApi.createFacility(payload);
        setNotice('Đã tạo cơ sở mới.');
      } else {
        await adminApi.updateFacility(facForm.facility_id, payload);
        setNotice(`Đã cập nhật cơ sở #${facForm.facility_id}.`);
      }
      setFacModal(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteFacility(f) {
    const id = pick(f, ['facility_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Xóa cơ sở "${f.facility_name}" (#${id})?`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deleteFacility(id);
      setNotice(`Đã xóa cơ sở #${id}.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveField(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (!fieldForm.field_name.trim()) throw new Error('Tên sân là bắt buộc.');
      if (fieldModal === 'create') {
        await adminApi.createField({
          facility_id: fieldForm.facility_id,
          field_name: fieldForm.field_name.trim(),
          sport_type_id: String(fieldForm.sport_type_id),
          description: fieldForm.description.trim() || undefined,
          base_price: Number(fieldForm.base_price),
          image_url: fieldForm.image_url.trim() || undefined,
        });
        setNotice('Đã tạo sân mới.');
      } else {
        await adminApi.updateField(fieldForm.field_id, {
          field_name: fieldForm.field_name.trim(),
          sport_type_id: String(fieldForm.sport_type_id),
          description: fieldForm.description.trim() || undefined,
          base_price: Number(fieldForm.base_price),
          image_url: fieldForm.image_url.trim() || undefined,
        });
        setNotice(`Đã cập nhật sân #${fieldForm.field_id}.`);
      }
      setFieldModal(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeFieldStatus(field, nextStatus) {
    const id = pick(field, ['field_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Đổi trạng thái sân "${field.field_name}" (#${id}) sang ${nextStatus}?`)) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await adminApi.updateFieldStatus(id, nextStatus);
      setNotice(`Đã đổi trạng thái sân #${id} thành ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteField(field) {
    const id = pick(field, ['field_id', 'id']);
    if (!id) return;
    if (!window.confirm(`Xóa sân "${field.field_name}" (#${id})?`)) return;
    setError('');
    setNotice('');
    try {
      await adminApi.deleteField(id);
      setNotice(`Đã xóa sân #${id}.`);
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
              className={`tab-btn ${subTab === 'facilities' ? 'active' : ''}`}
              onClick={() => setSubTab('facilities')}
            >
              Cơ sở ({facilities.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${subTab === 'fields' ? 'active' : ''}`}
              onClick={() => setSubTab('fields')}
            >
              Sân con ({fields.length})
            </button>
          </div>
          <input
            type="search"
            className="input search-input"
            placeholder="Tìm cơ sở, địa chỉ, tên sân..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {subTab === 'fields' && (
            <select
              className="select"
              style={{ width: 'auto', minWidth: 180 }}
              value={facilityFilter}
              onChange={(e) => setFacilityFilter(e.target.value)}
            >
              <option value="ALL">Tất cả cơ sở</option>
              {facilities.map((fac) => {
                const fid = String(pick(fac, ['facility_id', 'id'], ''));
                return (
                  <option key={fid} value={fid}>
                    {fac.facility_name} (#{fid})
                  </option>
                );
              })}
            </select>
          )}
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn btn-outline" onClick={loadAll} disabled={loading}>
            <RefreshCw size={15} /> Làm mới
          </button>
          {subTab === 'facilities' ? (
            <button type="button" className="btn btn-primary" onClick={openCreateFacility}>
              <Plus size={15} /> Thêm cơ sở
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={openCreateField}>
              <Plus size={15} /> Thêm sân con
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      {subTab === 'facilities' ? (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Cơ sở</th>
                  <th>Địa chỉ</th>
                  <th>Số sân</th>
                  <th>QR / Ảnh</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      Đang tải danh sách cơ sở...
                    </td>
                  </tr>
                ) : filteredFacilities.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      Không có cơ sở nào.
                    </td>
                  </tr>
                ) : (
                  filteredFacilities.map((f, idx) => {
                    const id = pick(f, ['facility_id', 'id'], idx);
                    const cover = Array.isArray(f.images) && f.images[0]?.image_url;
                    return (
                      <tr key={id}>
                        <td>#{id}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {cover ? (
                              <img src={cover} alt="" className="thumb" />
                            ) : (
                              <div className="thumb" style={{ display: 'grid', placeItems: 'center' }}>
                                <Building2 size={18} color="#64748b" />
                              </div>
                            )}
                            <div>
                              <strong>{f.facility_name}</strong>
                              <div style={{ fontSize: 12, color: '#64748b' }}>
                                {f.description || '—'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <MapPin size={14} color="#64748b" />
                            <span>{f.address_text || '—'}</span>
                          </div>
                        </td>
                        <td>{f.field_count ?? '—'} sân</td>
                        <td>
                          {f.qr_code_url ? (
                            <a
                              href={f.qr_code_url}
                              target="_blank"
                              rel="noreferrer"
                              style={{ color: '#059669', fontWeight: 600 }}
                            >
                              Có QR
                            </a>
                          ) : (
                            'Chưa có QR'
                          )}
                        </td>
                        <td>
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditFacility(f)}
                            >
                              <Pencil size={14} /> Sửa
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => deleteFacility(f)}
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
                  <th>ID</th>
                  <th>Sân con</th>
                  <th>Cơ sở</th>
                  <th>Môn thể thao</th>
                  <th>Giá gốc</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      Đang tải danh sách sân...
                    </td>
                  </tr>
                ) : filteredFields.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      Không có sân nào.
                    </td>
                  </tr>
                ) : (
                  filteredFields.map((f, idx) => {
                    const id = pick(f, ['field_id', 'id'], idx);
                    const status = String(f.status || 'ACTIVE').toUpperCase();
                    return (
                      <tr key={id}>
                        <td>#{id}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {f.image_url && <img src={f.image_url} alt="" className="thumb" />}
                            <strong>{f.field_name}</strong>
                          </div>
                        </td>
                        <td>{f.facility_name || `#${f.facility_id}`}</td>
                        <td>{pick(f, ['sport_name', 'sport_type_name'], '—')}</td>
                        <td>
                          <strong>{formatCurrency(f.base_price)}</strong>
                        </td>
                        <td>
                          <Badge status={status} />
                        </td>
                        <td>
                          <div className="actions-cell">
                            <select
                              className="select"
                              style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                              value={status}
                              onChange={(e) => changeFieldStatus(f, e.target.value)}
                            >
                              <option value="ACTIVE">ACTIVE</option>
                              <option value="INACTIVE">INACTIVE</option>
                              <option value="SUSPENDED">SUSPENDED</option>
                            </select>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditField(f)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => deleteField(f)}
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
        open={Boolean(facModal)}
        title={facModal === 'create' ? 'Thêm cơ sở mới' : `Sửa cơ sở #${facForm.facility_id}`}
        onClose={() => setFacModal(null)}
      >
        <form onSubmit={saveFacility}>
          <div className="field-group">
            <label className="field-label">Tên cơ sở *</label>
            <input
              type="text"
              className="input"
              value={facForm.facility_name}
              onChange={(e) => setFacForm((s) => ({ ...s, facility_name: e.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Địa chỉ *</label>
            <input
              type="text"
              className="input"
              value={facForm.address_text}
              onChange={(e) => setFacForm((s) => ({ ...s, address_text: e.target.value }))}
            />
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Kinh độ (Longitude) *</label>
              <input
                type="number"
                step="any"
                className="input"
                value={facForm.longitude}
                onChange={(e) => setFacForm((s) => ({ ...s, longitude: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Vĩ độ (Latitude) *</label>
              <input
                type="number"
                step="any"
                className="input"
                value={facForm.latitude}
                onChange={(e) => setFacForm((s) => ({ ...s, latitude: e.target.value }))}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Mô tả</label>
            <textarea
              rows={2}
              className="textarea"
              value={facForm.description}
              onChange={(e) => setFacForm((s) => ({ ...s, description: e.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="field-label">QR Code URL (tùy chọn)</label>
            <div className="toolbar-group">
              <input
                type="text"
                className="input"
                style={{ flex: 1 }}
                value={facForm.qr_code_url}
                onChange={(e) => setFacForm((s) => ({ ...s, qr_code_url: e.target.value }))}
                placeholder="https://..."
              />
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> {uploading ? 'Đang tải...' : 'Upload QR'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    handleUploadImage(e.target.files?.[0], 'qr', (url) =>
                      setFacForm((s) => ({ ...s, qr_code_url: url }))
                    )
                  }
                />
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setFacModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
              {saving ? 'Đang lưu...' : 'Lưu cơ sở'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(fieldModal)}
        title={fieldModal === 'create' ? 'Thêm sân con mới' : `Sửa sân #${fieldForm.field_id}`}
        onClose={() => setFieldModal(null)}
      >
        <form onSubmit={saveField}>
          {fieldModal === 'create' && (
            <div className="field-group">
              <label className="field-label">Thuộc cơ sở *</label>
              <select
                className="select"
                value={fieldForm.facility_id}
                onChange={(e) => setFieldForm((s) => ({ ...s, facility_id: e.target.value }))}
              >
                {facilities.map((fac) => {
                  const fid = String(pick(fac, ['facility_id', 'id'], ''));
                  return (
                    <option key={fid} value={fid}>
                      {fac.facility_name} (#{fid})
                    </option>
                  );
                })}
              </select>
            </div>
          )}
          <div className="field-group">
            <label className="field-label">Tên sân *</label>
            <input
              type="text"
              className="input"
              value={fieldForm.field_name}
              onChange={(e) => setFieldForm((s) => ({ ...s, field_name: e.target.value }))}
            />
          </div>
          <div className="two-col">
            <div className="field-group">
              <label className="field-label">Môn thể thao *</label>
              <select
                className="select"
                value={fieldForm.sport_type_id}
                onChange={(e) => setFieldForm((s) => ({ ...s, sport_type_id: e.target.value }))}
              >
                {sportTypes.length === 0 ? (
                  <option value={fieldForm.sport_type_id}>ID {fieldForm.sport_type_id}</option>
                ) : (
                  sportTypes.map((st) => {
                    const sid = String(pick(st, ['sport_type_id', 'id'], '1'));
                    const sname = pick(st, ['sport_name', 'name', 'sport_type_name'], `Loại #${sid}`);
                    return (
                      <option key={sid} value={sid}>
                        {sname}
                      </option>
                    );
                  })
                )}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">Giá cơ bản (VNĐ/giờ) *</label>
              <input
                type="number"
                className="input"
                value={fieldForm.base_price}
                onChange={(e) => setFieldForm((s) => ({ ...s, base_price: e.target.value }))}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Mô tả</label>
            <textarea
              rows={2}
              className="textarea"
              value={fieldForm.description}
              onChange={(e) => setFieldForm((s) => ({ ...s, description: e.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Ảnh sân</label>
            <div className="toolbar-group">
              <input
                type="text"
                className="input"
                style={{ flex: 1 }}
                value={fieldForm.image_url}
                onChange={(e) => setFieldForm((s) => ({ ...s, image_url: e.target.value }))}
                placeholder="https://..."
              />
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> {uploading ? 'Đang tải...' : 'Upload ảnh'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    handleUploadImage(e.target.files?.[0], 'field', (url) =>
                      setFieldForm((s) => ({ ...s, image_url: url }))
                    )
                  }
                />
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={() => setFieldModal(null)}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
              {saving ? 'Đang lưu...' : 'Lưu sân'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
