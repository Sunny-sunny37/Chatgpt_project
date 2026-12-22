import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import Sidebar from './components/Sidebar/Sidebar';
import ChatHeader from './components/ChatHeader/ChatHeader';
import MessageList from './components/MessageList/MessageList';
import ChatInput from './components/ChatInput/ChatInput';
import SignIn from './components/SignIn/SignIn';
import Register from './components/Register/Register';
import SearchChatsModal from './components/SearchChatsModal/SearchChatsModal';
import './App.css';

//const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3888";
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3888"
).replace(/\/+$/, "");

const USER_STORAGE_KEY = 'gpt_clone_user';

const loadSavedUser = () => {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.first_name === 'string' &&
      typeof parsed.last_name === 'string'
    ) {
      return parsed;
    }
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  } catch {
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
};

function App() {
  const [currentUser, setCurrentUser] = useState(loadSavedUser);
  const [authMode, setAuthMode] = useState('register');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const activeSessionRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatSessionsError = error => {
    if (error.response?.status === 404) {
      return 'Restart backend to load recent chats.';
    }
    if (!error.response) {
      return `Cannot connect to ${API_BASE_URL}.`;
    }
    return error.response?.data?.message || 'Unable to load recent chats.';
  };

  const fetchSessions = async (user = currentUser) => {
    if (!user) return [];
    const userIdParam = user.id ? `?userId=${user.id}` : '';
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/chat/sessions${userIdParam}`,
      );
      if (response.data.success) {
        const list = response.data.data || [];
        setSessions(list);
        setSessionsError('');
        return list;
      }
    } catch (error) {
      console.error('Error fetching chat sessions:', error);
      setSessionsError(formatSessionsError(error));
    }
    return [];
  };

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    const userIdParam = currentUser.id ? `?userId=${currentUser.id}` : '';

    axios
      .get(`${API_BASE_URL}/api/chat/sessions${userIdParam}`)
      .then(async response => {
        if (!active || !response.data.success) return;
        const sessionList = response.data.data || [];
        setSessions(sessionList);
        setSessionsError('');

        if (sessionList.length > 0) {
          const latestSessionId = sessionList[0].id;
          activeSessionRef.current = latestSessionId;
          setActiveSessionId(latestSessionId);
          const convResponse = await axios.get(
            `${API_BASE_URL}/api/chat/conversion?sessionId=${latestSessionId}`,
          );
          if (active && convResponse.data.success) {
            setConversations(convResponse.data.data);
          }
        } else {
          activeSessionRef.current = null;
          setActiveSessionId(null);
          setConversations([]);
        }
      })
      .catch(error => {
        console.error('Error fetching chat sessions:', error);
        if (active) {
          setSessionsError(formatSessionsError(error));
        }
      })
      .finally(() => {
        if (active) {
          setSessionsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [conversations, isLoading]);

  const formatAuthError = (error, fallbackMessage) => {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.response?.status === 404) {
      return `Auth endpoint not found on ${API_BASE_URL}. Please restart the backend server.`;
    }
    if (!error.response) {
      return `Cannot connect to the backend at ${API_BASE_URL}. Make sure the backend server is running.`;
    }
    return error.message || fallbackMessage;
  };

  const handleSignIn = async ({ firstName, lastName, email }) => {
    setAuthLoading(true);
    setAuthError('');

    try {
      const response = await axios.post(`${API_BASE_URL}/api/users/signin`, {
        firstName,
        lastName,
        email,
      });

      if (response.data.success) {
        const user = response.data.data;
        setCurrentUser(user);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      }
    } catch (error) {
      console.error('Error signing in:', error);
      setAuthError(
        formatAuthError(error, 'Unable to sign in. Please try again.'),
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async ({ firstName, lastName, email }) => {
    setAuthLoading(true);
    setAuthError('');

    try {
      const response = await axios.post(`${API_BASE_URL}/api/users/register`, {
        firstName,
        lastName,
        email,
      });

      if (response.data.success) {
        const user = response.data.data;
        setCurrentUser(user);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      }
    } catch (error) {
      console.error('Error registering:', error);
      setAuthError(
        formatAuthError(error, 'Unable to register. Please try again.'),
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchAuthMode = mode => {
    setAuthMode(mode);
    setAuthError('');
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    activeSessionRef.current = null;
    setCurrentUser(null);
    setSessions([]);
    setActiveSessionId(null);
    setSessionsLoading(false);
    setSessionsError('');
    setIsSearchOpen(false);
    setConversations([]);
    setIsLoading(false);
    setAuthMode('signin');
    setAuthError('');
  };

  const handleSearchSessions = useCallback(
    async searchQuery => {
      if (!currentUser) return [];
      const params = new URLSearchParams();
      if (currentUser.id) params.set('userId', String(currentUser.id));
      if (searchQuery) params.set('q', searchQuery);

      const response = await axios.get(
        `${API_BASE_URL}/api/chat/sessions?${params.toString()}`,
      );
      if (response.data.success) {
        return response.data.data || [];
      }
      return [];
    },
    [currentUser],
  );

  const handleNewChat = () => {
    activeSessionRef.current = null;
    setActiveSessionId(null);
    setConversations([]);
    setIsLoading(false);
    // Refresh recent conversations so any just-saved chat appears immediately
    fetchSessions(currentUser);
  };

  const handleSelectSession = async sessionId => {
    activeSessionRef.current = sessionId;
    setActiveSessionId(sessionId);
    setIsLoading(false);

    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/chat/conversion?sessionId=${sessionId}`,
      );
      if (
        response.data.success &&
        Number(activeSessionRef.current) === Number(sessionId)
      ) {
        setConversations(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching session conversations:', error);
    }
  };

  const handleSendMessage = async (question, attachment = null) => {
    // Optimistically add user message
    const tempUserMessage = {
      id: Date.now(),
      role: 'user',
      content: question,
      attachment_name: attachment?.name || null,
      attachment_type: attachment?.type || null,
      attachment_data: attachment?.dataUrl || null,
    };
    setConversations(prev => [...prev, tempUserMessage]);
    setIsLoading(true);

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/chat/conversion`,
        {
          question,
          sessionId: activeSessionId,
          userId: currentUser?.id,
          attachment,
        },
      );
      if (response.data.success) {
        const { session, userConversation, assistantConversation } =
          response.data.data;

        if (session) {
          activeSessionRef.current = session.id;
          setActiveSessionId(session.id);
          setSessions(prev => [
            session,
            ...prev.filter(item => Number(item.id) !== Number(session.id)),
          ]);
        }

        // Replace temp message with real ones
        setConversations(prev => {
          const filtered = prev.filter(msg => msg.id !== tempUserMessage.id);
          return [...filtered, userConversation, assistantConversation];
        });
      }
    } catch (error) {
      console.error('Error posting conversation:', error);

      // Extract exact error message from backend response or explain HTTP/network failure
      let errorMessage = 'There was an error generating a response.';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.status === 413) {
        errorMessage =
          'The attached file is too large for the backend server. Restart the backend (to apply the 15 MB limit) or upload a smaller file.';
      } else if (!error.response) {
        errorMessage = `Cannot connect to the backend at ${API_BASE_URL}. Make sure the backend server is running.`;
      } else if (error.message) {
        errorMessage = error.message;
      }

      // Add error message to chat
      const errorConversation = {
        id: Date.now() + 1,
        role: 'assistant',
        content: errorMessage,
      };

      setConversations(prev => [...prev, errorConversation]);
      // Capture session in sidebar even if assistant reply failed after saving user message
      fetchSessions(currentUser);
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentUser) {
    if (authMode === 'register') {
      return (
        <Register
          onRegister={handleRegister}
          onSwitchToSignIn={() => handleSwitchAuthMode('signin')}
          isSubmitting={authLoading}
          error={authError}
        />
      );
    }

    return (
      <SignIn
        onSignIn={handleSignIn}
        onSwitchToRegister={() => handleSwitchAuthMode('register')}
        isSubmitting={authLoading}
        error={authError}
      />
    );
  }

  return (
    <div className='app'>
      <Sidebar
        currentUser={currentUser}
        onSignOut={handleSignOut}
        sessions={sessions}
        activeSessionId={activeSessionId}
        sessionsLoading={sessionsLoading}
        sessionsError={sessionsError}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onOpenSearch={() => setIsSearchOpen(true)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
      />

      <main className='chat'>
        <ChatHeader currentUser={currentUser} onSignOut={handleSignOut} />

        <MessageList
          conversations={conversations}
          isLoading={isLoading}
          messagesEndRef={messagesEndRef}
        />

        <ChatInput
          handleSendMessage={handleSendMessage}
          isLoading={isLoading}
        />
      </main>

      <SearchChatsModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onSearchSessions={handleSearchSessions}
      />
    </div>
  );
}

export default App;