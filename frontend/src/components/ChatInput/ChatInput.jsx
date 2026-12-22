import { useState, useRef } from 'react';
import { Plus, Mic, ArrowUp, X, FileText } from 'lucide-react';
import styles from './ChatInput.module.css';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const formatFileSize = bytes => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function ChatInput({ handleSendMessage, isLoading }) {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef(null);

  const handlePickFile = () => {
    if (isLoading) return;
    setFileError('');
    fileInputRef.current?.click();
  };

  const handleFileChange = e => {
    const file = e.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFileError('File is too large. Please choose a file up to 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: reader.result,
      });
      setFileError('');
    };
    reader.onerror = () => {
      setFileError('Could not read the selected file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachment(null);
    setFileError('');
  };

  const handleSubmit = e => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !attachment) || isLoading) return;

    handleSendMessage(trimmed, attachment);
    setInput('');
    setAttachment(null);
    setFileError('');
  };

  const isImageAttachment = attachment?.type?.startsWith('image/');
  const canSubmit = Boolean(input.trim() || attachment);

  return (
    <div className={styles.container}>
      {fileError && (
        <div className={styles.fileError} role='alert'>
          {fileError}
        </div>
      )}

      {attachment && (
        <div className={styles.previewBar}>
          <div className={styles.previewChip}>
            {isImageAttachment ? (
              <img
                src={attachment.dataUrl}
                alt={attachment.name}
                className={styles.previewThumb}
              />
            ) : (
              <div className={styles.previewFileIcon}>
                <FileText size={18} />
              </div>
            )}
            <div className={styles.previewMeta}>
              <span className={styles.previewName}>{attachment.name}</span>
              <span className={styles.previewSize}>
                {formatFileSize(attachment.size)}
              </span>
            </div>
            <button
              type='button'
              className={styles.removeBtn}
              onClick={handleRemoveAttachment}
              title='Remove file'
              aria-label='Remove file'
              disabled={isLoading}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <input
          ref={fileInputRef}
          type='file'
          accept='image/png,image/jpeg,image/webp,image/heic,image/heif,.pdf,.txt,.md,.csv,.json'
          className={styles.hiddenFileInput}
          onChange={handleFileChange}
        />
        <button
          type='button'
          className={styles.iconBtn}
          onClick={handlePickFile}
          disabled={isLoading}
          title='Add image or file'
          aria-label='Add image or file'
        >
          <Plus size={20} />
        </button>
        <input
          type='text'
          className={styles.input}
          placeholder='Ask anything'
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={isLoading}
        />
        {canSubmit ? (
          <button
            type='submit'
            className={styles.submitBtn}
            disabled={isLoading}
            title='Send message'
            aria-label='Send message'
          >
            <ArrowUp size={18} />
          </button>
        ) : (
          <div className={styles.icon}>
            <Mic size={20} />
          </div>
        )}
      </form>
    </div>
  );
}
