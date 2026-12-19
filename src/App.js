import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TranslationProvider } from './contexts/TranslationContext';
import LandingPage from './components/landing_page_new_js/page.jsx';
import Dashboard from './components/Dashboard';
import SetView from './components/SetView';
import ReminderPractice from './components/ReminderPractice';
import PrivateRoute from './components/PrivateRoute';
import { peekReturnTo } from './services/returnTo';
function AppRoutes() {
  const { currentUser } = useAuth();

  return (
    <Routes>
      <Route 
        path="/" 
        element={currentUser ? <Navigate to={peekReturnTo()} /> : <LandingPage />} 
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
          </div>
        </TranslationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
