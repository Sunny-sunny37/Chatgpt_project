import { ChevronDown, LogOut } from 'lucide-react';
import styles from './ChatHeader.module.css';

const getInitials = (firstName = '', lastName = '') => {
  const first = String(firstName || '').trim().charAt(0);
  const last = String(lastName || '').trim().charAt(0);
  return `${first}${last}`.toUpperCase() || 'U';
};

export default function ChatHeader({ currentUser, onSignOut }) {
  const fullName = currentUser
    ? `${currentUser.first_name} ${currentUser.last_name}`
    : 'Guest';

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <span>ChatGPT</span>
        <ChevronDown size={16} />
      </div>
      <div className={styles.right}>
        <span className={styles.userName}>{fullName}</span>
        <div className={styles.avatar}>
          {currentUser
            ? getInitials(currentUser.first_name, currentUser.last_name)
            : 'USER'}
        </div>
        {currentUser && (
          <button
            type='button'
            className={styles.signOutBtn}
            onClick={onSignOut}
          >
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </header>
  );
}
