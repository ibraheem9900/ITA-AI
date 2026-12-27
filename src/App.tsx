import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './theme/ThemeProvider';
import Auth from './components/Auth';
import AuthCallback from './components/AuthCallback';
import ChatPage from './components/ChatPage';
import ProfilePage from './components/ProfilePage';
import ItaLogo from './components/ItaLogo';
import { ToastProvider } from './components/ToastProvider';

// Detect if the current URL contains an OAuth callback hash
function isOAuthCallback() {
  return window.location.hash.includes('access_token') || window.location.hash.includes('error=');
}

function AppContent() {
  const { user, loading } = useAuth();

  // Loading screen during auth boot / OAuth callback processing
  if (loading) {
    const isCallback = isOAuthCallback();
    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-app text-primary">
        <div className="pointer-events-none absolute inset-0 holo-dots" />
        <div className="pointer-events-none absolute inset-0 hero-glow" />

        <div className="relative z-10 flex animate-fade-in flex-col items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-subtle/25 bg-surface/70 text-accent shadow-soft backdrop-blur-xl">
            <ItaLogo className="h-9 w-9" />
          </div>

          <div className="flex gap-1.5">
            <span className="h-2 w-2 animate-bounce rounded-full bg-accent" style={{ animationDelay: '0ms' }} />
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-accent-2"
              style={{ animationDelay: '150ms' }}
            />
            <span className="h-2 w-2 animate-bounce rounded-full bg-accent" style={{ animationDelay: '300ms' }} />
          </div>

          <p className="text-sm font-medium text-secondary">
            {isCallback ? 'Completing sign in…' : 'Loading ITA AI…'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* OAuth callback route — always rendered, no auth gate */}
      <Route path="/auth/callback" element={<AuthCallback />} />

      {/* Profile / Account page */}
      <Route path="/account" element={user ? <ProfilePage /> : <Navigate to="/" replace />} />

      {/* All other routes */}
      <Route path="*" element={user ? <ChatPage /> : <Navigate to="/" replace />} />
      <Route path="/" element={user ? <ChatPage /> : <Auth />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
