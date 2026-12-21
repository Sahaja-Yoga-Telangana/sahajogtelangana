'use client';

import { useState, useEffect } from 'react';
import { MdUpload, MdCheckCircle, MdPending, MdVisibility, MdAutoAwesome, MdDelete, MdAdd } from 'react-icons/md';
import axios from 'axios';
import EmptyState from '@/components/EmptyState';

type ExtractedSeeker = {
  id: string;
  name: string;
  phone: string;
  city: string;
  email: string;
  preferredLanguage: string;
  notes: string;
};

type DocumentUpload = {
  _id: string;
  fileName: string;
  fileData: string;
  fileType: 'image' | 'csv' | 'pdf';
  uploadedByName: string;
  uploadedByEmail: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  processedSeekers?: number;
  createdAt: string;
};

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
};

const FILE_TYPE_ICONS: Record<string, string> = {
  image: '🖼️',
  pdf: '📄',
  csv: '📊',
};

export default function DocumentUploadsPage() {
  const [uploads, setUploads] = useState<DocumentUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUpload, setSelectedUpload] = useState<DocumentUpload | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [savingExtracted, setSavingExtracted] = useState(false);
  const [extractedSeekers, setExtractedSeekers] = useState<ExtractedSeeker[]>([]);
  const [extractMessage, setExtractMessage] = useState('');

  useEffect(() => {
    fetchUploads();
  }, []);

  const openUploadModal = (upload: DocumentUpload) => {
    setSelectedUpload(upload);
    setExtractedSeekers([]);
    setExtractMessage('');
  };

  const handleExtractSeekers = async (upload: DocumentUpload) => {
    if (upload.fileType === 'csv') {
      setExtractMessage('CSV files cannot be extracted with image AI.');
      return;
    }
    try {
      setExtracting(true);
      setExtractMessage('');
      const res = await axios.post('/api/ocr', {
        image: upload.fileData,
        fileType: upload.fileType === 'pdf' ? 'pdf' : 'image',
      });
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      if (rows.length === 0) {
        setExtractedSeekers([]);
        setExtractMessage('No seeker rows were detected automatically. You can still add rows manually below.');
        return;
      }
      setExtractedSeekers(
        rows.map((r: any, idx: number) => ({
          id: String(r.id || `admin-ocr-${Date.now()}-${idx}`),
          name: String(r.name || ''),
          phone: String(r.phone || ''),
          city: String(r.city || ''),
          email: String(r.email || ''),
          preferredLanguage: String(r.preferredLanguage || 'English'),
          notes: String(r.notes || `Extracted from ${upload.fileName}`),
        }))
      );
      setExtractMessage(`Extracted ${rows.length} seeker${rows.length === 1 ? '' : 's'} (${res.data?.provider || 'AI'}). Review and save below.`);
    } catch (err: any) {
      setExtractMessage(err?.response?.data?.message || 'AI extraction failed for this document.');
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveExtractedSeekers = async () => {
    if (!selectedUpload || extractedSeekers.length === 0) return;
    const valid = extractedSeekers.filter((s) => s.name.trim() && s.phone.trim() && s.city.trim());
    if (valid.length !== extractedSeekers.length) {
      setExtractMessage('Every seeker needs Name, Phone, and City before saving.');
      return;
    }
    try {
      setSavingExtracted(true);
      await axios.post(
        '/api/auth/add-seeker',
        valid.map((s) => ({
          name: s.name.trim(),
          phone: s.phone.trim(),
          city: s.city.trim(),
          email: s.email.trim(),
          preferredLanguage: s.preferredLanguage.trim() || 'English',
          notes: s.notes.trim() || `Extracted from ${selectedUpload.fileName}`,
          source: 'Document Upload',
        }))
      );
      await axios.patch(`/api/auth/admin/document-uploads/${selectedUpload._id}`, {
        status: 'completed',
        processedSeekers: valid.length,
        notes: `AI extracted ${valid.length} seekers`,
      });
      setUploads((prev) =>
        prev.map((u) => (u._id === selectedUpload._id ? { ...u, status: 'completed', processedSeekers: valid.length } : u))
      );
      setSelectedUpload((prev) => (prev ? { ...prev, status: 'completed', processedSeekers: valid.length } : null));
      setExtractedSeekers([]);
      setExtractMessage(`Saved ${valid.length} seekers and marked upload completed.`);
    } catch (err: any) {
      setExtractMessage(err?.response?.data?.error || 'Could not save extracted seekers.');
    } finally {
      setSavingExtracted(false);
    }
  };

  const fetchUploads = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/auth/admin/document-uploads');
      if (res.data.data) {
        setUploads(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch uploads:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: 'completed' | 'failed') => {
    try {
      setUpdatingId(id);
      await axios.patch(`/api/auth/admin/document-uploads/${id}`, { status });
      setUploads((prev) =>
        prev.map((u) => (u._id === id ? { ...u, status } : u))
      );
      if (selectedUpload?._id === id) {
        setSelectedUpload((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="admin-card p-6 md:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted)]">
              Document Uploads
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--ink)] md:text-4xl">
              Review seeker registration documents
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[color:var(--muted)] md:text-base">
              Documents uploaded by volunteers through the mobile app. Review and process seeker registrations.
            </p>
          </div>
        </div>
      </section>

      {loading ? (
        <section className="admin-card p-12 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent" />
          <p className="mt-4 text-sm text-[color:var(--muted)]">Loading uploads...</p>
        </section>
      ) : uploads.length === 0 ? (
        <EmptyState
          icon={<MdUpload size={48} />}
          title="No document uploads"
          message="Documents uploaded through the mobile app will appear here."
        />
      ) : (
        <section className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[color:var(--border)]">
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[color:var(--muted)]">
                    File
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[color:var(--muted)]">
                    Uploaded By
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[color:var(--muted)]">
                    Date
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[color:var(--muted)]">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-[color:var(--muted)]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--border)]">
                {uploads.map((upload) => (
                  <tr key={upload._id} className="hover:bg-[color:var(--surface-2)]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{FILE_TYPE_ICONS[upload.fileType] || '📁'}</span>
                        <div>
                          <p className="text-sm font-medium text-[color:var(--ink)]">{upload.fileName}</p>
                          <p className="text-xs text-[color:var(--muted)] capitalize">{upload.fileType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-[color:var(--ink)]">{upload.uploadedByName || 'Unknown'}</p>
                      <p className="text-xs text-[color:var(--muted)]">{upload.uploadedByEmail}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-[color:var(--ink)]">
                        {new Date(upload.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                      <p className="text-xs text-[color:var(--muted)]">
                        {new Date(upload.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[upload.status]}`}>
                        {upload.status === 'pending' && <MdPending size={14} className="mr-1" />}
                        {upload.status === 'completed' && <MdCheckCircle size={14} className="mr-1" />}
                        {upload.status.charAt(0).toUpperCase() + upload.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openUploadModal(upload)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--border)] px-3 py-1.5 text-xs font-medium text-[color:var(--ink)] transition-colors hover:bg-[color:var(--surface-2)]"
                        >
                          <MdVisibility size={14} /> View
                        </button>
                        {upload.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(upload._id, 'completed')}
                              disabled={updatingId === upload._id}
                              className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-50"
                            >
                              <MdCheckCircle size={14} /> Approve
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(upload._id, 'failed')}
                              disabled={updatingId === upload._id}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* View Modal */}
      {selectedUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelectedUpload(null)}>
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-[color:var(--surface)] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[color:var(--ink)]">{selectedUpload.fileName}</h2>
              <button onClick={() => setSelectedUpload(null)} className="text-[color:var(--muted)] hover:text-[color:var(--ink)]">
                ✕
              </button>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-[color:var(--muted)]">Uploaded by</p>
                <p className="font-medium text-[color:var(--ink)]">{selectedUpload.uploadedByName || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-[color:var(--muted)]">Email</p>
                <p className="font-medium text-[color:var(--ink)]">{selectedUpload.uploadedByEmail}</p>
              </div>
              <div>
                <p className="text-[color:var(--muted)]">File type</p>
                <p className="font-medium text-[color:var(--ink)] capitalize">{selectedUpload.fileType}</p>
              </div>
              <div>
                <p className="text-[color:var(--muted)]">Date</p>
                <p className="font-medium text-[color:var(--ink)]">
                  {new Date(selectedUpload.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="mb-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm text-[color:var(--muted)]">Document Preview</p>
                {selectedUpload.fileType !== 'csv' && (
                  <button
                    onClick={() => handleExtractSeekers(selectedUpload)}
                    disabled={extracting}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-50"
                  >
                    <MdAutoAwesome size={14} />
                    {extracting ? 'Extracting with AI...' : 'Extract Seekers (AI)'}
                  </button>
                )}
              </div>
              {selectedUpload.fileType === 'image' ? (
                <img
                  src={selectedUpload.fileData}
                  alt={selectedUpload.fileName}
                  className="max-h-[420px] w-full rounded-lg border border-[color:var(--border)] object-contain"
                />
              ) : selectedUpload.fileType === 'pdf' ? (
                <iframe
                  src={selectedUpload.fileData}
                  className="h-[420px] w-full rounded-lg border border-[color:var(--border)]"
                  title="PDF Preview"
                />
              ) : (
                <pre className="max-h-[300px] overflow-auto rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-2)] p-4 text-sm">
                  CSV data available for download
                </pre>
              )}
            </div>

            {extractMessage && (
              <p className="mb-3 rounded-lg bg-[color:var(--surface-2)] px-3 py-2 text-xs text-[color:var(--ink)]">
                {extractMessage}
              </p>
            )}

            {extractedSeekers.length > 0 && (
              <div className="mb-4 space-y-2 rounded-xl border border-[color:var(--border)] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[color:var(--ink)]">
                    Extracted Seekers ({extractedSeekers.length})
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setExtractedSeekers((prev) => [
                        ...prev,
                        { id: `manual-${Date.now()}`, name: '', phone: '', city: '', email: '', preferredLanguage: 'English', notes: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[color:var(--border)] px-2 py-1 text-xs font-medium text-[color:var(--ink)] hover:bg-[color:var(--surface-2)]"
                  >
                    <MdAdd size={14} /> Add row
                  </button>
                </div>
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {extractedSeekers.map((seeker, idx) => (
                    <div key={seeker.id} className="grid grid-cols-1 gap-2 rounded-lg border border-[color:var(--border)] p-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                      <input
                        value={seeker.name}
                        onChange={(e) =>
                          setExtractedSeekers((prev) => prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)))
                        }
                        placeholder="Name *"
                        className="rounded border border-[color:var(--border)] bg-transparent px-2 py-1 text-xs text-[color:var(--ink)]"
                      />
                      <input
                        value={seeker.phone}
                        onChange={(e) =>
                          setExtractedSeekers((prev) => prev.map((row, i) => (i === idx ? { ...row, phone: e.target.value } : row)))
                        }
                        placeholder="Phone *"
                        className="rounded border border-[color:var(--border)] bg-transparent px-2 py-1 text-xs text-[color:var(--ink)]"
                      />
                      <input
                        value={seeker.city}
                        onChange={(e) =>
                          setExtractedSeekers((prev) => prev.map((row, i) => (i === idx ? { ...row, city: e.target.value } : row)))
                        }
                        placeholder="City *"
                        className="rounded border border-[color:var(--border)] bg-transparent px-2 py-1 text-xs text-[color:var(--ink)]"
                      />
                      <button
                        type="button"
                        onClick={() => setExtractedSeekers((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex items-center justify-center rounded px-2 text-red-600 hover:bg-red-50"
                        title="Remove row"
                      >
                        <MdDelete size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSaveExtractedSeekers}
                  disabled={savingExtracted}
                  className="w-full rounded-lg bg-green-600 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
                >
                  {savingExtracted
                    ? 'Saving Seekers...'
                    : `Save ${extractedSeekers.length} Seeker${extractedSeekers.length === 1 ? '' : 's'} & Mark Completed`}
                </button>
              </div>
            )}

            {selectedUpload.status === 'pending' && (
              <div className="flex gap-3">
                <button
                  onClick={() => handleStatusUpdate(selectedUpload._id, 'completed')}
                  disabled={updatingId === selectedUpload._id}
                  className="flex-1 rounded-lg bg-green-600 py-2.5 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-50"
                >
                  Approve & Process
                </button>
                <button
                  onClick={() => handleStatusUpdate(selectedUpload._id, 'failed')}
                  disabled={updatingId === selectedUpload._id}
                  className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
