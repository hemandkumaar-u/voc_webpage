import { useRef, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api.service';
import { contentService } from '../../services/content.service';
import { DynamicImage } from '../common/DynamicImage';
import './ImageUploader.css';

interface ImageUploaderProps {
  label: string;
  value: string;
  defaultValue: string;
  onChange: (nextUrl: string) => void;
}

export function ImageUploader({ label, value, defaultValue, onChange }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setUploading(true);
    setError('');
    try {
      const url = await contentService.uploadImage(file);
      onChange(url);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Image upload failed'));
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="image-uploader">
      <div className="image-uploader__label">{label}</div>
      <DynamicImage src={value || defaultValue} alt={label} className="image-uploader__preview" />
      <input
        className="form-input"
        type="text"
        value={value}
        placeholder="Paste image URL or upload below"
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="image-uploader__actions">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={14} />
          {uploading ? 'Uploading...' : 'Upload New Image'}
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onChange(defaultValue)}
        >
          <RotateCcw size={14} />
          Reset to Default
        </button>
      </div>
      {error && <div className="form-error">{error}</div>}
    </div>
  );
}
