import React, { useState } from 'react';
import {
  COMMODITY_GRADES,
  COMMODITY_OPTIONS,
  COUNTRY_OPTIONS,
  SAMPLE_WEIGHT_OPTIONS,
} from '../constants/spices';

function extractWeightGrams(weightLabel) {
  const match = weightLabel.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 500;
}

/**
 * SampleForm Component (Controlled Component)
 * Submits validated payload to NestJS POST /samples endpoint.
 * @param {{ onAddSample: Function, onCancel: Function }} props
 */
export default function SampleForm({ onAddSample, onCancel }) {
  const initialCommodity = COMMODITY_OPTIONS[0];
  const initialGrade = COMMODITY_GRADES[initialCommodity][0];

  const [formData, setFormData] = useState({
    buyerName: '',
    companyName: '',
    email: '',
    country: '',
    shippingAddress: '',
    commodity: initialCommodity,
    grade: initialGrade,
    sampleWeight: SAMPLE_WEIGHT_OPTIONS[1], // default "500 gram"
    requiresCoa: true,
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleCommodityChange = (e) => {
    const selectedCommodity = e.target.value;
    const availableGrades = COMMODITY_GRADES[selectedCommodity] || [];
    const firstGrade = availableGrades[0] || '';

    setFormData((prev) => ({
      ...prev,
      commodity: selectedCommodity,
      grade: firstGrade,
    }));

    if (errors.commodity || errors.grade) {
      setErrors((prev) => ({
        ...prev,
        commodity: '',
        grade: '',
      }));
    }
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.buyerName.trim() || formData.buyerName.trim().length < 3) {
      newErrors.buyerName = 'Nama PIC / Buyer minimal 3 karakter.';
    }
    if (!formData.companyName.trim() || formData.companyName.trim().length < 3) {
      newErrors.companyName = 'Nama Perusahaan Importir minimal 3 karakter.';
    }
    if (
      formData.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      newErrors.email = 'Format email bisnis tidak valid.';
    }
    if (!formData.country.trim()) {
      newErrors.country = 'Negara tujuan wajib dipilih.';
    }
    if (
      !formData.shippingAddress.trim() ||
      formData.shippingAddress.trim().length < 10
    ) {
      newErrors.shippingAddress =
        'Alamat lengkap kurir pengiriman wajib diisi (minimal 10 karakter).';
    }
    if (!formData.commodity.trim()) {
      newErrors.commodity = 'Komoditas rempah wajib dipilih.';
    }
    if (!formData.grade.trim()) {
      newErrors.grade = 'Grade kualitas ekspor wajib dipilih.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload = {
      buyerName: formData.buyerName.trim(),
      companyName: formData.companyName.trim(),
      country: formData.country.trim(),
      shippingAddress: formData.shippingAddress.trim(),
      commodity: formData.commodity,
      grade: formData.grade,
      sampleWeight: formData.sampleWeight,
      weightGrams: extractWeightGrams(formData.sampleWeight),
      requiresCoa: formData.requiresCoa,
      courierService: 'DHL Express International',
      packagingType: 'Vacuum-Sealed Foil Bag + Outer Rigid Export Box',
      dispatchNotes:
        'Permintaan sampel baru dicatat. Menunggu verifikasi tim logistik dan penerbitan COA.',
      requestDate: new Date().toISOString().split('T')[0],
    };

    if (formData.email.trim()) {
      payload.email = formData.email.trim();
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      await onAddSample(payload);
      setFormData({
        buyerName: '',
        companyName: '',
        email: '',
        country: '',
        shippingAddress: '',
        commodity: initialCommodity,
        grade: initialGrade,
        sampleWeight: SAMPLE_WEIGHT_OPTIONS[1],
        requiresCoa: true,
      });
      setErrors({});
    } catch (err) {
      setSubmitError(
        err.message || 'Gagal menyimpan permintaan sampel ke server.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentAvailableGrades = COMMODITY_GRADES[formData.commodity] || [];

  return (
    <div className="dedicated-form-container">
      <div className="dedicated-form-card" aria-labelledby="form-heading">
        <div className="form-card-header">
          <div className="form-card-header__icon">
            <i className="bi bi-box-seam-fill"></i>
          </div>
          <div>
            <h2 id="form-heading" className="card-title font-serif">
              Catat Permintaan Sampel Baru
            </h2>
            <p className="card-subtitle">
              Input data pengiriman sampel rempah untuk dikirim ke backend NestJS dan diproses via kurir udara.
            </p>
          </div>
        </div>

        {submitError && (
          <div
            className="portal-notification"
            role="alert"
            id="form-api-error"
            style={{
              background: '#fef2f2',
              borderColor: '#fecaca',
              color: '#991b1b',
              marginBottom: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <i className="bi bi-exclamation-octagon-fill fs-5"></i>
              <span>{submitError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSubmitError('')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'inherit',
                fontSize: '1rem',
              }}
              aria-label="Tutup pesan error"
            >
              <i className="bi bi-x-lg"></i>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Section 1: Partner & Buyer Info */}
          <div className="form-section-block">
            <h3 className="form-section-title">
              <i className="bi bi-building-check me-2"></i>
              1. Informasi Mitra Importir &amp; PIC
            </h3>
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="buyerName" className="form-label">
                  Nama PIC / Contact Person <span className="req">*</span>
                </label>
                <input
                  type="text"
                  id="buyerName"
                  name="buyerName"
                  className={`form-control ${errors.buyerName ? 'is-invalid' : ''}`}
                  placeholder="cth. Elena Rostova"
                  value={formData.buyerName}
                  onChange={handleChange}
                />
                {errors.buyerName && <p className="form-error">{errors.buyerName}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="companyName" className="form-label">
                  Nama Perusahaan Importir <span className="req">*</span>
                </label>
                <input
                  type="text"
                  id="companyName"
                  name="companyName"
                  className={`form-control ${errors.companyName ? 'is-invalid' : ''}`}
                  placeholder="cth. Nordic Spice Imports AB"
                  value={formData.companyName}
                  onChange={handleChange}
                />
                {errors.companyName && <p className="form-error">{errors.companyName}</p>}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email Bisnis Importir (Opsional)
              </label>
              <input
                type="email"
                id="email"
                name="email"
                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                placeholder="cth. elena@nordicspice.se"
                value={formData.email}
                onChange={handleChange}
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>
          </div>

          {/* Section 2: Commodity & Quality Grade (Dependent Selection) */}
          <div className="form-section-block">
            <h3 className="form-section-title">
              <i className="bi bi-flower1 me-2"></i>
              2. Spesifikasi Mutu &amp; Grade Rempah
            </h3>
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="commodity" className="form-label">
                  Komoditas Rempah Utama <span className="req">*</span>
                </label>
                <select
                  id="commodity"
                  name="commodity"
                  className={`form-select ${errors.commodity ? 'is-invalid' : ''}`}
                  value={formData.commodity}
                  onChange={handleCommodityChange}
                >
                  {COMMODITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.commodity && <p className="form-error">{errors.commodity}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="grade" className="form-label">
                  Grade Kualitas Ekspor (Dependent) <span className="req">*</span>
                </label>
                <select
                  id="grade"
                  name="grade"
                  className={`form-select ${errors.grade ? 'is-invalid' : ''}`}
                  value={formData.grade}
                  onChange={handleChange}
                >
                  {currentAvailableGrades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                {errors.grade && <p className="form-error">{errors.grade}</p>}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="sampleWeight" className="form-label">
                  Ukuran Paket Sampel <span className="req">*</span>
                </label>
                <select
                  id="sampleWeight"
                  name="sampleWeight"
                  className="form-select"
                  value={formData.sampleWeight}
                  onChange={handleChange}
                >
                  {SAMPLE_WEIGHT_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="country" className="form-label">
                  Negara Tujuan Ekspor <span className="req">*</span>
                </label>
                <select
                  id="country"
                  name="country"
                  className={`form-select ${errors.country ? 'is-invalid' : ''}`}
                  value={formData.country}
                  onChange={handleChange}
                >
                  <option value="">-- Pilih Negara Tujuan --</option>
                  {COUNTRY_OPTIONS.map((countryName) => (
                    <option key={countryName} value={countryName}>
                      {countryName}
                    </option>
                  ))}
                </select>
                {errors.country && <p className="form-error">{errors.country}</p>}
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '0.25rem' }}>
              <label
                htmlFor="requiresCoa"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  cursor: 'pointer',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                }}
              >
                <input
                  type="checkbox"
                  id="requiresCoa"
                  name="requiresCoa"
                  checked={formData.requiresCoa}
                  onChange={handleChange}
                  style={{ width: '16px', height: '16px', accentColor: '#2D5016' }}
                />
                <span>Sertakan Certificate of Analysis (COA) Laboratorium Ekspor</span>
              </label>
            </div>
          </div>

          {/* Section 3: Full Courier Shipping Address */}
          <div className="form-section-block">
            <h3 className="form-section-title">
              <i className="bi bi-geo-alt-fill me-2"></i>
              3. Alamat Lengkap Pengiriman Kurir Internasional
            </h3>
            <div className="form-group">
              <label htmlFor="shippingAddress" className="form-label">
                Alamat Kantor / Fasilitas QC Penerima <span className="req">*</span>
              </label>
              <textarea
                id="shippingAddress"
                name="shippingAddress"
                rows="3"
                className={`form-control ${errors.shippingAddress ? 'is-invalid' : ''}`}
                placeholder="Contoh: Industriestrasse 42, Speicherstadt Warehouse #4, 20457 Hamburg, Germany"
                value={formData.shippingAddress}
                onChange={handleChange}
              ></textarea>
              {errors.shippingAddress && (
                <p className="form-error">{errors.shippingAddress}</p>
              )}
              <p className="form-help-text">
                Wajib mencantumkan nama jalan, gedung/gudang, kode pos, dan kota tujuan untuk pencetakan Airway Bill (AWB).
              </p>
            </div>
          </div>

          {/* Form Actions */}
          <div className="form-actions-bar">
            <button
              type="button"
              className="btn-secondary-action"
              onClick={onCancel}
              id="btn-cancel-form"
              disabled={isSubmitting}
            >
              <i className="bi bi-arrow-left"></i>
              Batal / Kembali ke Monitoring
            </button>
            <button
              type="submit"
              className="btn-primary-action"
              id="btn-submit-sample"
              disabled={isSubmitting}
            >
              <i className="bi bi-check2-circle"></i>
              {isSubmitting ? 'Menyimpan ke Server...' : 'Catat Permintaan Sampel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
