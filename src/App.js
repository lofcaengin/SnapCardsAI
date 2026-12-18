import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TranslationProvider } from './contexts/TranslationContext';
import LandingPage from './components/landing_page_new_js/page.jsx';
import Dashboard from './components/Dashboard';
import SetView from './components/SetView';
import PrivateRoute from './components/PrivateRoute';
import BackofficeLink from './components/BackofficeLink';

function AppRoutes() {
  const { currentUser } = useAuth();

  return (
    <Routes>
      <Route 
        path="/" 
        element={currentUser ? <Navigate to="/dashboard" /> : <LandingPage />} 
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
      {/* Settings route removed - language selection now in header */}
    </Routes>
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
            {/* Backoffice link - only visible to admin users */}
            <BackofficeLink />
          </div>
        </TranslationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
