import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import AdminPremiumManager from './AdminPremiumManager';

/**
 * Backoffice link component that only appears for admin users
 */
const BackofficeLink = () => {
  const { currentUser } = useAuth();
  const [showAdmin, setShowAdmin] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);
  
  // Admin user ID
  const ADMIN_USER_ID = "foeOfqLP9FgBUZp27RxeWM429xf1";
  
  useEffect(() => {
    // Check if current user is admin
    if (currentUser && currentUser.uid === ADMIN_USER_ID) {
      setIsAdminUser(true);
    } else {
      setIsAdminUser(false);
      setShowAdmin(false); // Hide admin panel if user is not admin
    }
  }, [currentUser]);
  
  // If not admin user, don't render anything
  if (!isAdminUser) {
    return null;
  }
  
  return (
    <>
      {/* Backoffice link in header */}
      <div className="fixed top-4 right-4 z-50">
        <button 
          onClick={() => setShowAdmin(!showAdmin)}
          className="bg-purple-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-purple-700 transition-colors flex items-center space-x-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>Backoffice</span>
        </button>
      </div>
      
      {/* Admin panel */}
      {showAdmin && <AdminPremiumManager />}
    </>
  );
};

export default BackofficeLink;
