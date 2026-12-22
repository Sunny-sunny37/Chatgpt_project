import { User, Bot, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import styles from './ChatMessage.module.css';

export default function ChatMessage({
  role,
  content,
  attachmentName,
  attachmentType,
  attachmentData,
}) {
  const isImageAttachment =
    attachmentData && String(attachmentType || '').startsWith('image/');

  return (
    <div className={`${styles.message} ${styles[role]}`}>
      <div className={`${styles.avatar} ${styles[role]}`}>
        {role === 'user' ? (
          <User size={18} color='white' />
        ) : (
          <Bot size={18} color='white' />
        )}
      </div>
      <div className={styles.content}>
        {role === 'user' ? (
          <div className={styles.userBody}>
            {isImageAttachment && (
              <a
                href={attachmentData}
                target='_blank'
                rel='noreferrer'
                className={styles.imageLink}
              >
                <img
                  src={attachmentData}
                  alt={attachmentName || 'Uploaded image'}
                  className={styles.attachedImage}
                />
              </a>
            )}
            {!isImageAttachment && attachmentName && (
              <div className={styles.attachedFile}>
                <FileText size={16} />
                <span className={styles.attachedFileName}>{attachmentName}</span>
              </div>
            )}
            {content && <span>{content}</span>}
          </div>
        ) : (
          <div className={styles.markdownBody}>
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
