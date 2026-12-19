import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getUserSets, createSet, deleteSet, createDefaultSet } from '../services/firebaseService';
import { getUserAICredits } from '../services/userService';
import SetCard from './SetCard';
import CreateSetModal from './CreateSetModal';
import PremiumModal from './PremiumModal';
import LanguageSelector from './LanguageSelector';
import { useTranslation } from '../contexts/TranslationContext';
import { currentPushEndpoint, disableReminders, enableReminders, isInstalledPwa } from '../services/pushClient';

export default function Dashboard() {
  const { currentUser, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [isCreatingDefaultSet, setIsCreatingDefaultSet] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [remindersOn, setRemindersOn] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderError, setReminderError] = useState('');
  const installedPwa = isInstalledPwa();

  // Track if we've already created a default set for this user
  // Use localStorage to persist this information across navigation
  const [defaultSetCreated, setDefaultSetCreated] = useState(() => {
    // Check if we've already created a default set for this user
    const storedValue = localStorage.getItem(`defaultSetCreated_${currentUser?.uid}`);
    return storedValue === 'true';
  });
  
  // Define loadUserSets with useCallback to prevent recreation on every render
  const loadUserSets = useCallback(async () => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      console.log("Loading user sets for:", currentUser.uid);
      const userSets = await getUserSets(currentUser.uid);
      console.log("User sets loaded:", userSets);
      
      // Check if user has any Sample Set already
      const hasSampleSet = userSets.some(set => set.name === 'Sample Set' || set.name === 'B2-Beruf Set');
      
      if (userSets.length > 0) {
        // User already has sets, just update state
        console.log("User has existing sets:", userSets.length);
        setSets(userSets);
        
        // If user has any sets, mark that default set is created to prevent recreation
        if (hasSampleSet) {
          console.log("User already has Sample Set");
          setDefaultSetCreated(true);
          localStorage.setItem(`defaultSetCreated_${currentUser.uid}`, 'true');
        }
      } else if (!defaultSetCreated && !isCreatingDefaultSet) {
        // No sets found and we haven't created a default set yet
        console.log("No sets found, creating default set");
        try {
          setIsCreatingDefaultSet(true); // Set flag to prevent duplicate creation
          const defaultSet = await createDefaultSet(currentUser.uid);
          console.log("Default set created:", defaultSet);
          setSets([defaultSet]);
          // Mark that we've created the default set and persist to localStorage
          setDefaultSetCreated(true);
          localStorage.setItem(`defaultSetCreated_${currentUser.uid}`, 'true');
        } catch (error) {
          console.error("Error creating default set:", error);
        } finally {
          setIsCreatingDefaultSet(false); // Reset flag regardless of outcome
        }
      } else {
        // Either we're in the process of creating a set or we've already created one
        console.log("Skipping default set creation");
        setSets(userSets);
      }
    } catch (error) {
      console.error('Error loading sets:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, defaultSetCreated, isCreatingDefaultSet]);

  // Use the stable loadUserSets function in useEffect
  useEffect(() => {
    if (!installedPwa) return undefined;
    let cancelled = false;
    currentPushEndpoint()
      .then((endpoint) => {
        if (!cancelled) setRemindersOn(Boolean(endpoint));
      })
      .catch(() => {
        if (!cancelled) setRemindersOn(false);
      });
    return () => {
      cancelled = true;
    };
  }, [installedPwa]);

  useEffect(() => {
    if (currentUser) {
      loadUserSets();
      
      // Load user's premium status
      const loadPremiumStatus = async () => {
        try {
          const credits = await getUserAICredits(currentUser.uid);
          setIsPremium(credits.isPremium);
        } catch (error) {
          console.error('Error loading premium status:', error);
          setIsPremium(false);
        }
      };
      
      loadPremiumStatus();
    }
  }, [currentUser, loadUserSets]);

  async function handleCreateSet(setData) {
    try {
      const newSet = await createSet(currentUser.uid, setData);
      setSets([...sets, newSet]);
      setShowCreateModal(false);
      
      // Redirect user to the newly created set
      navigate(`/set/${newSet.id}`);
    } catch (error) {
      console.error(t('sets.errorCreatingSet', { defaultValue: 'Error creating set:' }), error);
    }
  }

  async function handleDeleteSet(setId) {
    if (window.confirm(t('sets.confirmDeleteWithWarning', { defaultValue: 'Are you sure you want to delete this set? This action cannot be undone.' }))) {
      try {
        await deleteSet(setId);
        setSets(sets.filter(set => set.id !== setId));
      } catch (error) {
        console.error(t('sets.errorDeletingSet', { defaultValue: 'Error deleting set:' }), error);
      }
    }
  }

  function handleSetClick(setId) {
    navigate(`/set/${setId}`);
  }

  async function handleReminders() {
    setReminderBusy(true);
    setReminderError('');
    try {
      if (remindersOn) {
        await disableReminders();
        setRemindersOn(false);
      } else {
        await enableReminders();
        setRemindersOn(true);
      }
    } catch (error) {
      setReminderError(error.message || t('dashboard.reminderFailed', { defaultValue: 'Could not update reminders.' }));
    } finally {
      setReminderBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Failed to log out:', error);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto"></div>
          <p className="mt-4 text-muted">{t('dashboard.loadingSets', { defaultValue: 'Loading your flashcard sets...' })}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page">
      <header>
        <div className="mx-auto flex max-w-[720px] items-center justify-between px-4 py-4 md:px-8">
          <h1 className="text-[20px] font-semibold leading-[26px] text-ink">{t('app.name')}</h1>
          <div className="flex items-center space-x-4">
            {/* Premium Button with Crown Icon - Only show if user is not premium */}
            {!isPremium && (
              <button
                onClick={() => setShowPremiumModal(true)}
                className="flex min-h-11 items-center gap-1 rounded-control border border-line bg-card px-3 text-ink"
                title={t('premium.buttonText', { defaultValue: 'Premium' })}
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L10 6.477 6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                <span className="hidden md:inline">{t('premium.buttonText', { defaultValue: 'Premium' })}</span>
              </button>
            )}
            
            {/* Language Selector Component */}
            <LanguageSelector />
            <div className="flex items-center">
              {isPremium && (
                <svg className="w-5 h-5 text-yellow-500 mr-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L10 6.477 6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
              )}
              <span className="hidden text-[13px] text-subtle md:inline">{t('app.welcome', { email: currentUser.email })}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex min-h-11 items-center justify-center rounded-control border border-line bg-card px-3 text-ink"
              title={t('auth.signOut')}
            >
              <span className="hidden md:inline">{t('auth.signOut')}</span>
              <svg className="w-5 h-5 md:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[720px] px-4 py-6 md:px-8">
        {installedPwa ? (
          <div className="mb-4 rounded-card border border-line bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[15px] font-semibold leading-[22px] text-ink">
                  {t('dashboard.reminders', { defaultValue: 'Difficult-word reminders' })}
                </div>
                <p className="mt-1 text-[13px] leading-[18px] text-muted">
                  {t('dashboard.remindersDetail', { defaultValue: 'Rare reminders for cards you keep missing.' })}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReminders}
                disabled={reminderBusy}
                className="min-h-11 rounded-full border border-line bg-card px-4 text-[13px] font-semibold text-ink"
              >
                {remindersOn
                  ? t('dashboard.disableReminders', { defaultValue: 'Turn off' })
                  : t('dashboard.enableReminders', { defaultValue: 'Turn on' })}
              </button>
            </div>
            {reminderError ? <p className="mt-2 text-[13px] leading-[18px] text-missed">{reminderError}</p> : null}
          </div>
        ) : null}

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[20px] font-semibold leading-[26px] text-ink">{t('sets.mySets')}</h2>
            <p className="mt-1 text-[15px] leading-[22px] text-muted">{t('sets.description', { defaultValue: 'Organize and study your vocabulary with custom flashcard sets' })}</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="min-h-12 rounded-full bg-accent px-6 font-semibold text-on-accent active:bg-accent-pressed"
            title={t('sets.createSet')}
          >
            {t('sets.createSet')}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {sets.map((set) => (
            <SetCard
              key={set.id}
              set={set}
              onClick={handleSetClick}
              onDelete={handleDeleteSet}
            />
          ))}
        </div>

        {sets.length === 0 && (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="mb-2 text-[20px] font-semibold leading-[26px] text-ink">{t('dashboard.noSetsYet', { defaultValue: 'No flashcard sets yet' })}</h3>
            <p className="mb-4 text-[15px] leading-[22px] text-muted">{t('dashboard.createFirstSetPrompt', { defaultValue: 'Create your first set to start learning!' })}</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="min-h-12 rounded-full bg-accent px-6 font-semibold text-on-accent"
            >
              {t('dashboard.createFirstSet', { defaultValue: 'Create Your First Set' })}
            </button>
          </div>
        )}
      </main>

      {/* Create Set Modal */}
      {showCreateModal && (
        <CreateSetModal
          onClose={() => setShowCreateModal(false)}
          onCreateSet={handleCreateSet}
        />
      )}
      
      {/* Premium Modal */}
      {showPremiumModal && (
        <PremiumModal
          onClose={() => setShowPremiumModal(false)}
          limitType={null}
        />
      )}
    </div>
  );
}
