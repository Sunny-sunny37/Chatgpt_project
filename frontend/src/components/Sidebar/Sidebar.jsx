import {
  MessageSquare,
  Search,
  Image as ImageIcon,
  LayoutGrid,
  Microscope,
  Code2,
  FolderKanban,
  PanelLeftClose,
  PanelLeftOpen,
  SquarePen,
  LogOut,
} from 'lucide-react';
import styles from './Sidebar.module.css';

const getInitials = (firstName = '', lastName = '') => {
  const first = String(firstName || '').trim().charAt(0);
  const last = String(lastName || '').trim().charAt(0);
  return `${first}${last}`.toUpperCase() || '?';
};

export default function Sidebar({
  currentUser,
  onSignOut,
  sessions = [],
  activeSessionId = null,
  sessionsLoading = false,
  sessionsError = '',
  onNewChat,
  onSelectSession,
  onOpenSearch,
  isCollapsed = false,
  onToggleCollapse,
}) {
  return (
    <aside
      className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''}`}
    >
      <div className={styles.header}>
        <button
          type='button'
          className={styles.iconBtn}
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </button>
        {!isCollapsed && (
          <button
            type='button'
            className={styles.iconBtn}
            onClick={onNewChat}
            title='New chat'
            aria-label='New chat'
          >
            <SquarePen size={19} />
          </button>
        )}
      </div>

      <nav className={styles.nav}>
        <button
          type='button'
          className={`${styles.item} ${styles.navButton} ${
            activeSessionId === null ? styles.activeNavItem : ''
          }`}
          onClick={onNewChat}
          title='New chat'
          aria-label='New chat'
        >
          <MessageSquare size={18} />
          {!isCollapsed && <span>New chat</span>}
        </button>
        <button
          type='button'
          className={`${styles.item} ${styles.navButton}`}
          onClick={onOpenSearch}
          title='Search chats'
          aria-label='Search chats'
        >
          <Search size={18} />
          {!isCollapsed && <span>Search chats</span>}
        </button>
        <a href='#' className={styles.item} title='Images'>
          <ImageIcon size={18} />
          {!isCollapsed && <span>Images</span>}
        </a>
        <a href='#' className={styles.item} title='Apps'>
          <LayoutGrid size={18} />
          {!isCollapsed && <span>Apps</span>}
        </a>
        <a href='#' className={styles.item} title='Deep research'>
          <Microscope size={18} />
          {!isCollapsed && <span>Deep research</span>}
        </a>
        <a href='#' className={styles.item} title='Codex'>
          <Code2 size={18} />
          {!isCollapsed && <span>Codex</span>}
        </a>
        <a href='#' className={styles.item} title='Projects'>
          <FolderKanban size={18} />
          {!isCollapsed && <span>Projects</span>}
        </a>
      </nav>

      {!isCollapsed && (
        <div className={styles.recentsSection}>
          <div className={styles.recentsTitle}>Recent</div>
          <div className={styles.recentsList}>
            {sessionsLoading ? (
              <div className={styles.emptyRecents}>Loading chats...</div>
            ) : sessionsError ? (
              <div className={styles.emptyRecents}>{sessionsError}</div>
            ) : sessions.length === 0 ? (
              <div className={styles.emptyRecents}>No recent conversations</div>
            ) : (
              sessions.map(session => {
                const isActive =
                  Number(activeSessionId) === Number(session.id);
                return (
                  <button
                    key={session.id}
                    type='button'
                    className={`${styles.recentItem} ${
                      isActive ? styles.activeRecentItem : ''
                    }`}
                    onClick={() => onSelectSession(session.id)}
                    title={session.title}
                  >
                    <MessageSquare size={14} className={styles.recentIcon} />
                    <span className={styles.recentTitle}>{session.title}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {currentUser && (
        <div className={styles.footer}>
          <div
            className={styles.user}
            title={`${currentUser.first_name} ${currentUser.last_name}`}
          >
            <div className={styles.avatar}>
              {getInitials(currentUser.first_name, currentUser.last_name)}
            </div>
            {!isCollapsed && (
              <div className={styles.userInfo}>
                <span className={styles.userName}>
                  {currentUser.first_name} {currentUser.last_name}
                </span>
                <span className={styles.userPlan}>Member</span>
              </div>
            )}
          </div>
          <button
            type='button'
            className={styles.signOutBtn}
            onClick={onSignOut}
            title='Sign out'
            aria-label='Sign out'
          >
            <LogOut size={16} />
            {!isCollapsed && <span>Sign out</span>}
          </button>
        </div>
      )}
    </aside>
  );
}
