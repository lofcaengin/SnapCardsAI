import { useState } from 'react';

/**
 * Custom hook to manage practice mode functionality.
 * Scheduled ratings are saved as they happen. Completing the session only refreshes the review counts.
 */
export function usePracticeMode(userId, setId) {
  void userId;
  void setId;
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [practiceResults, setPracticeResults] = useState(null);
  const [masteryRefreshTrigger, setMasteryRefreshTrigger] = useState(0);
  const [practiceOptions, setPracticeOptions] = useState({
    shuffleCards: false,
    swapLanguages: false,
    practiceAll: false,
    focusCardId: null
  });

  const startPracticeMode = (options = {}) => {
    setPracticeResults(null);
    setPracticeOptions({
      shuffleCards: Boolean(options.shuffleCards),
      swapLanguages: Boolean(options.swapLanguages),
      practiceAll: Boolean(options.practiceAll),
      focusCardId: options.focusCardId || null
    });
    setIsPracticeMode(true);
  };

  const handlePracticeComplete = async (results) => {
    setPracticeResults(results);
    setIsPracticeMode(false);
    if (results?.cardResults?.length > 0) {
      setMasteryRefreshTrigger((prev) => prev + 1);
    }
  };

  return {
    isPracticeMode,
    practiceResults,
    masteryRefreshTrigger,
    practiceOptions,
    startPracticeMode,
    handlePracticeComplete
  };
}
