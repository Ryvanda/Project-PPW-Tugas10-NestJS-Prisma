import React, { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import StatsSummary from './components/StatsSummary';
import SampleForm from './components/SampleForm';
import SampleList from './components/SampleList';
import EmptyState from './components/EmptyState';
import SampleDetailModal from './components/SampleDetailModal';
import {
  createSample,
  deleteSample,
  fetchSamples,
  resetSamples,
  updateSample,
} from './services/sampleApi';

/**
 * App Component (Root)
 * Integrated with NestJS MVC REST API (http://localhost:3000/samples).
 * Supports full CRUD persistence (GET, POST, PATCH, DELETE) with live metrics,
 * dependent grade taxonomy, and interactive Sample Request Detail Dossier Modal.
 */
export default function App() {
  const [samples, setSamples] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [apiConnected, setApiConnected] = useState(false);

  // Active view tab: 'monitoring' | 'form'
  const [activeTab, setActiveTab] = useState('monitoring');

  // Selected sample for Detail Dossier Modal
  const [selectedSample, setSelectedSample] = useState(null);

  // Notification message state: { text: string, type: 'success' | 'error' } | null
  const [notification, setNotification] = useState(null);

  const triggerNotification = useCallback((text, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => {
      setNotification((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadSamples = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const data = await fetchSamples();
      setSamples(Array.isArray(data) ? data : []);
      setApiConnected(true);
    } catch (err) {
      setApiConnected(false);
      setApiError(
        err.message ||
          'Gagal terhubung ke backend NestJS di http://localhost:3000.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchSamples()
      .then((data) => {
        if (cancelled) return;
        setSamples(Array.isArray(data) ? data : []);
        setApiConnected(true);
        setApiError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setApiConnected(false);
        setApiError(
          err.message ||
            'Gagal terhubung ke backend NestJS di http://localhost:3000.',
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Handler: Add a new sample request via POST /samples
  const handleAddSample = async (payload) => {
    const created = await createSample(payload);
    setSamples((prev) => [created, ...prev]);
    setApiConnected(true);
    setActiveTab('monitoring');
    triggerNotification(
      `Permintaan sampel ${created.id} untuk "${created.companyName}" (${created.country}) berhasil disimpan ke backend NestJS.`,
    );
    return created;
  };

  // Handler: Delete a sample request via DELETE /samples/:id
  const handleDeleteSample = async (id) => {
    const target = samples.find((item) => item.id === id);
    try {
      await deleteSample(id);
      setSamples((prev) => prev.filter((item) => item.id !== id));
      if (selectedSample && selectedSample.id === id) {
        setSelectedSample(null);
      }
      if (target) {
        triggerNotification(
          `Permintaan ${id} (${target.companyName}) berhasil dihapus dari backend.`,
        );
      }
    } catch (err) {
      triggerNotification(`Gagal menghapus ${id}: ${err.message}`, 'error');
    }
  };

  // Handler: Cycle through lifecycle stages via PATCH /samples/:id
  const handleToggleStatus = async (id) => {
    const target = samples.find((item) => item.id === id);
    if (!target) return;

    let nextStatus = 'Shipped / Dispatched';
    if (target.status === 'Pending Review') nextStatus = 'Shipped / Dispatched';
    else if (target.status === 'Shipped / Dispatched') nextStatus = 'Delivered';
    else nextStatus = 'Pending Review';

    try {
      const updated = await updateSample(id, { status: nextStatus });
      setSamples((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );
      if (selectedSample && selectedSample.id === id) {
        setSelectedSample(updated);
      }
      triggerNotification(
        `Status ${updated.id} diperbarui menjadi "${updated.status}" di backend.`,
      );
    } catch (err) {
      triggerNotification(
        `Gagal memperbarui status ${id}: ${err.message}`,
        'error',
      );
    }
  };

  // Handler: Explicit status & notes update from Detail Dossier Modal via PATCH /samples/:id
  const handleUpdateSampleStatus = async (id, newStatus, newNotes) => {
    const payload = { status: newStatus };
    if (newNotes !== undefined) {
      payload.dispatchNotes = newNotes;
    }

    const updated = await updateSample(id, payload);
    setSamples((prev) => prev.map((item) => (item.id === id ? updated : item)));
    if (selectedSample && selectedSample.id === id) {
      setSelectedSample(updated);
    }
    triggerNotification(
      `Status dossier ${id} berhasil disimpan sebagai "${updated.status}".`,
    );
    return updated;
  };

  // Handler: Clear all items via DELETE /samples/:id
  const handleClearAll = async () => {
    try {
      await Promise.all(samples.map((item) => deleteSample(item.id)));
      setSamples([]);
      setSelectedSample(null);
      triggerNotification(
        'Semua antrean sampel telah dihapus dari backend untuk pengujian empty state.',
      );
    } catch (err) {
      triggerNotification(
        `Gagal mengosongkan antrean: ${err.message}`,
        'error',
      );
    }
  };

  // Handler: Restore initial seed data via POST /samples/reset
  const handleResetInitial = async () => {
    try {
      const restored = await resetSamples();
      setSamples(Array.isArray(restored) ? restored : []);
      setSelectedSample(null);
      setApiConnected(true);
      setApiError('');
      triggerNotification(
        'Data sampel awal B2B berhasil dipulihkan dari backend NestJS.',
      );
    } catch (err) {
      triggerNotification(
        `Gagal memulihkan data awal: ${err.message}`,
        'error',
      );
    }
  };

  return (
    <div className="app-container">
      {/* 1. Header Component */}
      <Header apiConnected={apiConnected} />

      {/* 2. Top Navigation Tabs Bar */}
      <nav className="portal-tabs-nav" aria-label="Portal Navigation Tabs">
        <div className="portal-tabs-container">
          <button
            type="button"
            className={`tab-nav-btn ${activeTab === 'monitoring' ? 'tab-nav-btn--active' : ''}`}
            onClick={() => setActiveTab('monitoring')}
            id="tab-btn-monitoring"
          >
            <i className="bi bi-bar-chart-steps"></i>
            <span>Monitoring &amp; Pelacakan Sampel</span>
            <span className="tab-counter-badge">{samples.length}</span>
          </button>

          <button
            type="button"
            className={`tab-nav-btn ${activeTab === 'form' ? 'tab-nav-btn--active' : ''}`}
            onClick={() => setActiveTab('form')}
            id="tab-btn-form"
          >
            <i className="bi bi-plus-circle-fill"></i>
            <span>Catat Permintaan Sampel Baru</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="main-content">
        {/* Dynamic Notification Toast */}
        {notification && (
          <div
            className="portal-notification"
            role="alert"
            style={
              notification.type === 'error'
                ? {
                    background: '#fef2f2',
                    borderColor: '#fecaca',
                    color: '#991b1b',
                  }
                : undefined
            }
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <i
                className={`bi ${
                  notification.type === 'error'
                    ? 'bi-exclamation-triangle-fill'
                    : 'bi-check-circle-fill'
                } fs-5`}
              ></i>
              <span>{notification.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'inherit',
                fontSize: '1rem',
              }}
              aria-label="Tutup notifikasi"
            >
              <i className="bi bi-x-lg"></i>
            </button>
          </div>
        )}

        {/* API Connection Error Banner */}
        {apiError && (
          <div
            className="portal-notification"
            role="alert"
            style={{
              background: '#fef2f2',
              borderColor: '#fecaca',
              color: '#991b1b',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <i className="bi bi-wifi-off fs-5"></i>
              <span>{apiError}</span>
            </div>
            <button
              type="button"
              className="btn-action-status"
              onClick={loadSamples}
              id="btn-retry-api"
            >
              <i className="bi bi-arrow-clockwise me-1"></i> Coba Lagi
            </button>
          </div>
        )}

        {/* View 1: Monitoring & Tracking Dashboard */}
        {activeTab === 'monitoring' && (
          <div className="tab-view-monitoring">
            {/* Dynamic Metric Statistics */}
            <StatsSummary samples={samples} />

            {/* Test Helper Bar */}
            <div className="monitoring-test-bar">
              <span className="text-muted small">
                <i className="bi bi-database-check me-1"></i>
                Total {samples.length} permintaan sampel tersimpan permanen di PostgreSQL (Prisma ORM).
              </span>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {samples.length > 0 && (
                  <button
                    type="button"
                    className="btn-action-delete"
                    onClick={handleClearAll}
                    id="btn-clear-all"
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.78rem' }}
                  >
                    <i className="bi bi-trash3 me-1"></i> Kosongkan Antrean (Uji Empty State)
                  </button>
                )}
                {samples.length === 0 && !isLoading && (
                  <button
                    type="button"
                    className="btn-action-status"
                    onClick={handleResetInitial}
                    id="btn-quick-reset"
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.78rem' }}
                  >
                    <i className="bi bi-arrow-clockwise me-1"></i> Pulihkan Data Awal
                  </button>
                )}
              </div>
            </div>

            {/* Loading / Empty State / List */}
            {isLoading ? (
              <div className="empty-state-modern-card" role="status">
                <div className="empty-state__icon-wrap">
                  <i className="bi bi-arrow-repeat"></i>
                </div>
                <h3 className="empty-state__title font-serif">
                  Memuat data sampel dari NestJS Backend...
                </h3>
                <p className="empty-state__desc">
                  Mengambil daftar permintaan sampel B2B dari endpoint <code>GET /samples</code>.
                </p>
              </div>
            ) : samples.length === 0 ? (
              <EmptyState
                onSwitchTab={setActiveTab}
                onResetData={handleResetInitial}
              />
            ) : (
              <SampleList
                samples={samples}
                onDelete={handleDeleteSample}
                onToggleStatus={handleToggleStatus}
                onSelectSample={setSelectedSample}
              />
            )}
          </div>
        )}

        {/* View 2: Dedicated Form View */}
        {activeTab === 'form' && (
          <div className="tab-view-form">
            <SampleForm
              onAddSample={handleAddSample}
              onCancel={() => setActiveTab('monitoring')}
            />
          </div>
        )}
      </main>

      {/* Interactive Detail Dossier Modal */}
      {selectedSample && (
        <SampleDetailModal
          key={selectedSample.id}
          sample={selectedSample}
          onClose={() => setSelectedSample(null)}
          onUpdateStatus={handleUpdateSampleStatus}
        />
      )}

      {/* Footer */}
      <footer className="portal-footer">
        <p>
          &copy; 2026{' '}
          <strong>Ryco Spices International Trade Desk</strong> · B2B Sample
          Tracking &amp; Monitoring System (Fullstack: React + NestJS + Prisma ORM + PostgreSQL)
        </p>
      </footer>
    </div>
  );
}
