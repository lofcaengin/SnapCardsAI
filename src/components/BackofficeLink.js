import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ADMIN_USER_ID } from '../services/adminClient';
import AdminPremiumManager from './AdminPremiumManager';

export default function BackofficeLink() {
  const { currentUser } = useAuth();
  const [showAdmin, setShowAdmin] = useState(false);
  const isAdminUser = currentUser?.uid === ADMIN_USER_ID;

  useEffect(() => {
    if (!isAdminUser) setShowAdmin(false);
  }, [isAdminUser]);

  if (!isAdminUser) return null;

  return (
    <>
      <div className="fixed end-4 top-20 z-40">
        <button
          type="button"
          onClick={() => setShowAdmin((open) => !open)}
          className="min-h-11 rounded-control bg-accent px-4 text-[15px] font-semibold text-on-accent active:bg-accent-pressed"
        >
          Backoffice
        </button>
      </div>
      {showAdmin && <AdminPremiumManager onClose={() => setShowAdmin(false)} />}
    </>
  );
}
