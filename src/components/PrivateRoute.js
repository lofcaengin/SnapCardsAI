import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { clearReturnTo, rememberReturnTo } from '../services/returnTo';

export default function PrivateRoute({ children }) {
  const { currentUser } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (currentUser) clearReturnTo();
  }, [currentUser]);

  if (!currentUser) {
    rememberReturnTo(`${location.pathname}${location.search}`);
    return <Navigate to="/" />;
  }
  return children;
}
