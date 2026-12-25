import { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { CMS_PAGES_CONFIG, DEFAULT_SITE_CONTENT } from '../../config/defaultContent.config';
import { useSiteContent } from '../../hooks/useSiteContent';
import { extractApiErrorMessage } from '../../services/api.service';
import { contentService } from '../../services/content.service';
import type { CmsPageKey } from '../../types/content.types';
import { ImageUploader } from './ImageUploader';
import './ContentEditorPanel.css';

interface ContentEditorPanelProps {
  initialPageKey?: CmsPageKey;
}

export function ContentEditorPanel({ initialPageKey = 'home' }: ContentEditorPanelProps) {
  const { content, updatePageLocal } = useSiteContent();
  const [selectedKey, setSelectedKey] = useState<CmsPageKey>(initialPageKey);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [images, setImages] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedKey(initialPageKey);
  }, [initialPageKey]);

  useEffect(() => {
    setTexts({ ...content[selectedKey].texts });
    setImages({ ...content[selectedKey].images });
    setMessage('');
    setError('');
  }, [selectedKey, content]);

  const pageConfig = CMS_PAGES_CONFIG.find((cfg) => cfg.pageKey === selectedKey) ?? CMS_PAGES_CONFIG[0];

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const saved = await contentService.updatePage(selectedKey, { texts, images });
      updatePageLocal(selectedKey, saved);
      setMessage(`"${pageConfig.label}" content saved and published live.`);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save site content. Ensure you are logged in as Admin.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cms-editor">
      <div className="pill-tabs" role="tablist" aria-label="Select page to edit">
        {CMS_PAGES_CONFIG.map((cfg) => (
          <button
            key={cfg.pageKey}
            type="button"
            role="tab"
            aria-selected={selectedKey === cfg.pageKey}
            className={`pill-tab ${selectedKey === cfg.pageKey ? 'active' : ''}`}
            onClick={() => setSelectedKey(cfg.pageKey)}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      <div className="cms-editor__sticky-bar">
        <div>
          <strong>Editing: {pageConfig.label}</strong>
          <p className="form-hint">Changes update MongoDB and immediately reflect across the website.</p>
        </div>
        <button type="button" className="btn btn-green" disabled={saving} onClick={handleSave}>
          <Save size={16} />
          {saving ? 'Publishing...' : 'Save & Publish Changes'}
        </button>
      </div>

      {message && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} />
          <span>{message}</span>
        </div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="cms-editor__section">
        <h3>Editable Text & Labels</h3>
        <div className="grid-2">
          {pageConfig.textFields.map((field) => (
            <div className="form-field" key={field.key}>
              <label className="form-label" htmlFor={`cms-${selectedKey}-${field.key}`}>
                {field.label}
              </label>
              {field.multiline ? (
                <textarea
                  id={`cms-${selectedKey}-${field.key}`}
                  className="form-textarea"
                  value={texts[field.key] ?? ''}
                  onChange={(e) => setTexts((prev) => ({ ...prev, [field.key]: e.target.value }))}
                />
              ) : (
                <input
                  id={`cms-${selectedKey}-${field.key}`}
                  className="form-input"
                  type="text"
                  value={texts[field.key] ?? ''}
                  onChange={(e) => setTexts((prev) => ({ ...prev, [field.key]: e.target.value }))}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {pageConfig.imageFields.length > 0 && (
        <div className="cms-editor__section">
          <h3>Editable Images & Media</h3>
          <div className="grid-2">
            {pageConfig.imageFields.map((field) => (
              <ImageUploader
                key={field.key}
                label={field.label}
                value={images[field.key] ?? ''}
                defaultValue={DEFAULT_SITE_CONTENT[selectedKey].images[field.key] ?? ''}
                onChange={(nextUrl) => setImages((prev) => ({ ...prev, [field.key]: nextUrl }))}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
