import React, { useEffect, useState, useCallback } from 'react';
import {
  Upload, FileSpreadsheet, ArrowRight, CheckCircle2,
  Loader2, X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';
import { DEMO_BRIDGE_HISTORY } from '../demo/mockData';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

const SYSTEM_FIELDS = [
  { value: '', label: 'Skip' },
  { value: 'item_name', label: 'Item Name' },
  { value: 'quantity', label: 'Quantity' },
  { value: 'unit', label: 'Unit' },
  { value: 'unit_cost', label: 'Unit Cost' },
  { value: 'customer_name', label: 'Customer Name' },
  { value: 'customer_phone', label: 'Customer Phone' },
];

/* simple auto-mapper */
const autoMap = (header) => {
  const h = header.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (/product|item|name/.test(h) && !/customer/.test(h)) return 'item_name';
  if (/qty|quantity/.test(h)) return 'quantity';
  if (/unit(?!c)/.test(h) && !/cost|price/.test(h)) return 'unit';
  if (/cost|price|unitcost|unitprice/.test(h)) return 'unit_cost';
  if (/customer|custname/.test(h)) return 'customer_name';
  if (/phone|mobile|contact/.test(h)) return 'customer_phone';
  return '';
};

/* Demo preview data */
const DEMO_UPLOAD = {
  upload_id: 'demo-upload',
  total_rows: 12,
  headers: ['Product Name', 'Quantity', 'Unit', 'Unit Cost'],
  sample_rows: [
    { 'Product Name': 'Basmati Rice', Quantity: '50', Unit: 'kg', 'Unit Cost': '82' },
    { 'Product Name': 'Mustard Oil', Quantity: '20', Unit: 'litre', 'Unit Cost': '145' },
    { 'Product Name': 'Sugar', Quantity: '30', Unit: 'kg', 'Unit Cost': '42' },
    { 'Product Name': 'Dal Chana', Quantity: '15', Unit: 'kg', 'Unit Cost': '95' },
    { 'Product Name': 'Wheat Flour', Quantity: '40', Unit: 'kg', 'Unit Cost': '35' },
  ],
};

export default function Bridge() {
  const [step, setStep] = useState('upload'); // upload | preview | importing | done
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadData, setUploadData] = useState(null);
  const [mappings, setMappings] = useState({});
  const [importResult, setImportResult] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    if (DEMO_MODE) { setHistory(DEMO_BRIDGE_HISTORY); return; }
    try {
      const res = await API.get('/bridge/uploads');
      if (Array.isArray(res.data)) setHistory(res.data);
    } catch {
      setHistory(DEMO_BRIDGE_HISTORY);
    }
  };

  /* ── Upload ── */
  const handleFile = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      toast.error('Only .xlsx, .xls, or .csv files are supported');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5 MB');
      return;
    }

    if (DEMO_MODE) {
      setUploading(true);
      await new Promise((r) => setTimeout(r, 800));
      const demoData = { ...DEMO_UPLOAD, filename: file.name };
      setUploadData(demoData);
      const autoMappings = {};
      demoData.headers.forEach((h) => {
        const mapped = autoMap(h);
        if (mapped) autoMappings[h] = mapped;
      });
      setMappings(autoMappings);
      setStep('preview');
      setUploading(false);
      toast.success('File parsed! Map columns below. (demo)');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await API.post('/bridge/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadData(res.data);
      const autoMappings = {};
      res.data.headers.forEach((h) => {
        const mapped = autoMap(h);
        if (mapped) autoMappings[h] = mapped;
      });
      setMappings(autoMappings);
      setStep('preview');
      toast.success('File uploaded! Map columns below.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    handleFile(file);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  /* ── Import ── */
  const handleImport = async () => {
    setStep('importing');

    if (DEMO_MODE) {
      await new Promise((r) => setTimeout(r, 1200));
      setImportResult({ total_rows: 12, cleaned_rows: 11, error_rows: 1 });
      setStep('done');
      toast.success('Import complete! (demo)');
      fetchHistory();
      return;
    }

    try {
      const res = await API.post('/bridge/import', {
        upload_id: uploadData.upload_id,
        mappings,
      });
      setImportResult(res.data);
      setStep('done');
      toast.success('Import complete!');
      fetchHistory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Import failed');
      setStep('preview');
    }
  };

  const reset = () => {
    setStep('upload');
    setUploadData(null);
    setMappings({});
    setImportResult(null);
  };

  return (
    <div className="bridge-page">
      <h1 className="page-title">Bridge — Data Import</h1>

      {/* ── STEP: Upload ── */}
      {step === 'upload' && (
        <div
          className={`bridge-dropzone ${dragging ? 'bridge-dropzone--active' : ''}`}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
        >
          {uploading ? (
            <div className="bridge-dropzone-content">
              <Loader2 size={48} className="spin text-primary" />
              <p className="bridge-dropzone-label">Uploading &amp; parsing file…</p>
            </div>
          ) : (
            <div className="bridge-dropzone-content">
              <Upload size={48} className="text-primary" />
              <p className="bridge-dropzone-label">
                Drop your Excel or CSV file here
              </p>
              <p className="bridge-dropzone-sub">or click to browse</p>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="bridge-file-input"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <div className="bridge-formats">
                <span className="bridge-format-badge">.xlsx</span>
                <span className="bridge-format-badge">.xls</span>
                <span className="bridge-format-badge">.csv</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── STEP: Preview & Mapping ── */}
      {step === 'preview' && uploadData && (
        <div className="bridge-preview">
          <div className="bridge-preview-header">
            <div>
              <h2 className="bridge-preview-title">
                <FileSpreadsheet size={20} /> File Preview
              </h2>
              <span className="bridge-row-badge">{uploadData.total_rows} rows detected</span>
            </div>
            <button className="btn btn-ghost" onClick={reset}>
              <X size={16} /> Cancel
            </button>
          </div>

          {/* Sample rows table */}
          <div className="bridge-sample-table-wrapper">
            <table className="bridge-sample-table">
              <thead>
                <tr>
                  {uploadData.headers.map((h) => <th key={h}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {uploadData.sample_rows.map((row, idx) => (
                  <tr key={idx}>
                    {uploadData.headers.map((h) => (
                      <td key={h}>{row[h] ?? ''}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Column mapping */}
          <div className="bridge-mapping">
            <h3 className="bridge-mapping-title">Column Mapping</h3>
            <div className="bridge-mapping-grid">
              {uploadData.headers.map((header) => (
                <div key={header} className="bridge-mapping-item">
                  <span className="bridge-mapping-from">{header}</span>
                  <ArrowRight size={16} className="bridge-mapping-arrow" />
                  <select
                    className="bridge-mapping-select"
                    value={mappings[header] || ''}
                    onChange={(e) =>
                      setMappings({ ...mappings, [header]: e.target.value })
                    }
                  >
                    {SYSTEM_FIELDS.map((sf) => (
                      <option key={sf.value} value={sf.value}>
                        {sf.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <button className="btn btn-primary bridge-import-btn" onClick={handleImport}>
            <Upload size={16} /> Import Data
          </button>
        </div>
      )}

      {/* ── STEP: Importing ── */}
      {step === 'importing' && (
        <div className="bridge-importing">
          <Loader2 size={48} className="spin text-primary" />
          <p>Cleaning and importing data…</p>
          <div className="bridge-progress-bar">
            <div className="bridge-progress-fill" />
          </div>
        </div>
      )}

      {/* ── STEP: Done ── */}
      {step === 'done' && importResult && (
        <div className="bridge-done">
          <CheckCircle2 size={56} className="text-success" />
          <h2>Import Complete!</h2>
          <div className="bridge-done-stats">
            <div className="bridge-done-stat">
              <span className="bridge-done-stat-value">{importResult.total_rows ?? 0}</span>
              <span className="bridge-done-stat-label">Total Rows</span>
            </div>
            <div className="bridge-done-stat">
              <span className="bridge-done-stat-value bridge-done-stat-value--success">{importResult.cleaned_rows ?? 0}</span>
              <span className="bridge-done-stat-label">Imported</span>
            </div>
            <div className="bridge-done-stat">
              <span className="bridge-done-stat-value bridge-done-stat-value--danger">{importResult.error_rows ?? 0}</span>
              <span className="bridge-done-stat-label">Errors</span>
            </div>
          </div>
          <button className="btn btn-primary" onClick={reset}>
            Upload Another File
          </button>
        </div>
      )}

      {/* ── Upload History ── */}
      {history.length > 0 && (
        <div className="bridge-history">
          <h2 className="dash-section-title">Upload History</h2>
          <div className="bridge-history-table-wrapper">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Imported</th>
                  <th>Errors</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.upload_id}>
                    <td>
                      <div className="bridge-history-file">
                        <FileSpreadsheet size={16} />
                        {h.filename}
                      </div>
                    </td>
                    <td>{new Date(h.created_at).toLocaleDateString('en-IN')}</td>
                    <td>{h.total_rows}</td>
                    <td>{h.cleaned_rows}</td>
                    <td>{h.error_rows}</td>
                    <td>
                      <span className={`status-pill status-pill--${h.status === 'completed' ? 'paid' : h.status === 'processing' ? 'pending' : 'overdue'}`}>
                        {h.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
