import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TranslationProvider } from './contexts/TranslationContext';
import LandingPage from './components/landing_page_new_js/page.jsx';
import Dashboard from './components/Dashboard';
import SetView from './components/SetView';
import ReminderPractice from './components/ReminderPractice';
import BackofficeLink from './components/BackofficeLink';
import PrivateRoute from './components/PrivateRoute';
import { peekReturnTo } from './services/returnTo';
import { RouteTransition } from './lib/pageTransition';

function AppRoutes() {
  const { currentUser } = useAuth();
  const location = useLocation();
  // The app header's logo asks for the landing page even when signed in.
  // The landing page's section links keep that state (see scrollToSection).
  const wantsLanding = location.pathname === '/' && location.state?.landing;

  return (
    <RouteTransition>
    <Routes>
      <Route 
        path="/" 
        element={currentUser && !wantsLanding ? <Navigate to={peekReturnTo()} /> : <LandingPage />} 
      />
      <Route 
        path="/dashboard" 
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        } 
      />
      <Route 
        path="/set/:setId" 
        element={
          <PrivateRoute>
            <SetView />
          </PrivateRoute>
        } 
      />
      <Route
        path="/reminders"
        element={
          <PrivateRoute>
            <ReminderPractice />
          </PrivateRoute>
        }
      />
      {/* Settings route removed - language selection now in header */}
    </Routes>
    </RouteTransition>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <TranslationProvider>
          <div className="App">
            {/* Key addition: Adding a key to AppRoutes forces a remount when routes change */}
            <AppRoutes key={window.location.pathname} />
            <BackofficeLink />
          </div>
        </TranslationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
