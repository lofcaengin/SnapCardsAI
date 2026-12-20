import React, { useState } from 'react';
import { updateUserPremiumStatus } from '../services/adminClient';
import {
  field,
  fieldLabel,
  modalBackdrop,
  modalPanel,
  ModalHeader,
  primaryButton,
} from './ModalParts';

export default function AdminPremiumManager({ onClose }) {
  const [userId, setUserId] = useState('');
  const [isPremium, setIsPremium] = useState(true);
  const [aiCredits, setAiCredits] = useState('30');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId.trim()) return;

    setIsLoading(true);
    setResult(null);

    try {
      const credits = aiCredits.trim() ? parseInt(aiCredits, 10) : null;
      await updateUserPremiumStatus(userId.trim(), isPremium, credits);
      setResult({
        success: true,
        message: `Successfully ${isPremium ? 'granted' : 'revoked'} premium status for user ${userId.trim()}`,
      });
    } catch (error) {
      setResult({
        success: false,
        message: error.message || 'Premium update failed',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={modalBackdrop}>
      <div className={`${modalPanel} max-w-md`} role="dialog" aria-modal="true" aria-label="Premium Status Manager">
        <ModalHeader title="Premium Status Manager" onClose={onClose} />
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={fieldLabel} htmlFor="admin-user-id">User ID</label>
            <input
              id="admin-user-id"
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className={field}
              placeholder="Enter user ID"
              required
            />
          </div>

          <div>
            <label className={fieldLabel} htmlFor="admin-premium">Premium Status</label>
            <select
              id="admin-premium"
              value={isPremium.toString()}
              onChange={(e) => setIsPremium(e.target.value === 'true')}
              className={field}
            >
              <option value="true">Premium</option>
              <option value="false">Standard (Free)</option>
            </select>
          </div>

          <div>
            <label className={fieldLabel} htmlFor="admin-credits">AI Credits</label>
            <input
              id="admin-credits"
              type="number"
              value={aiCredits}
              onChange={(e) => setAiCredits(e.target.value)}
              className={field}
              placeholder="Leave empty to use defaults"
            />
            <p className="mt-1 text-[13px] leading-[18px] text-subtle">
              Default: 30 for Premium, 3 for Standard. Leave empty to use defaults.
            </p>
          </div>

          <button type="submit" disabled={isLoading || !userId.trim()} className={`${primaryButton} w-full`}>
            {isLoading ? 'Processing...' : 'Update Premium Status'}
          </button>
        </form>

        {result && (
          <p className={`mt-4 text-[15px] leading-[22px] ${result.success ? 'text-knew' : 'text-missed'}`}>
            {result.message}
          </p>
        )}
      </div>
    </div>
  );
}
