// Template for translations - Copy this file and translate the values
// Replace "xx" with your language code (e.g., de, es, fr)

// IMPORTANT: To create a new language file:
// 1. Copy this entire file
// 2. Rename it to your language code (e.g., fr.js, de.js)
// 3. Import the English translations: import en from './en';
// 4. Start with English as base: const xx = { ...en };
// 5. Then override with your translations

const xx = {
  // Language names
  languages: {
    german: "German",
    spanish: "Spanish",
    french: "French",
    italian: "Italian",
    portuguese: "Portuguese",
    russian: "Russian",
    chinese: "Chinese",
    japanese: "Japanese",
    korean: "Korean",
    arabic: "Arabic",
    dutch: "Dutch",
    swedish: "Swedish",
    norwegian: "Norwegian",
    danish: "Danish",
    finnish: "Finnish",
    english: "English",
    turkish: "Turkish",
    ukrainian: "Ukrainian"
  },

  // General UI
  app: {
    name: "Flash Cards", // App name - you might want to keep this in English
    tagline: "Learn languages effectively with AI-powered flashcards",
    loading: "Loading...",
    error: "An error occurred",
    save: "Save",
    saving: "Saving...",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    close: "Close",
    back: "Back",
    next: "Next",
    submit: "Submit",
    search: "Search",
    noResults: "No results found",
    welcome: "Welcome, {email}",
    logout: "Log Out",
    selectLanguage: "Select Language",
    noCardsAvailable: "No cards available for practice",
  },
  
  // Authentication
  auth: {
    signIn: "Sign In",
    signUp: "Sign Up",
    signOut: "Sign Out",
    email: "Email",
    password: "Password",
    forgotPassword: "Forgot Password?",
    resetPassword: "Reset Password",
    createAccount: "Create Account",
    alreadyHaveAccount: "Already have an account?",
    dontHaveAccount: "Don't have an account?",
  },
  
  // Navigation
  nav: {
    home: "Home",
    sets: "My Sets",
    practice: "Practice",
    settings: "Settings",
    about: "About",
    help: "Help",
  },
  
  // Dashboard
  dashboard: {
    recentSets: "Recent Sets",
    stats: "Your Stats",
    progress: "Learning Progress",
    wordsLearned: "Words Learned",
    cardsReviewed: "Cards Reviewed",
    streakDays: "Streak Days",
    title: "Dashboard",
    loadingSets: "Loading your flashcard sets...",
    noSetsYet: "No flashcard sets yet",
    createFirstSetPrompt: "Create your first set to start learning!",
    createFirstSet: "Create Your First Set",
  },
  
  // Sets
  sets: {
    mySets: "My Sets",
    description: "Organize and study your vocabulary with custom flashcard sets",
    createSet: "Create Set",
    editSet: "Edit Set",
    deleteSet: "Delete Set",
    setName: "Set Name",
    setNamePlaceholder: "Enter set name",
    language: "Language",
    cardCount: "cards",
    lastPracticed: "Last Practiced",
    created: "Created",
    updated: "Updated",
    progress: "Progress",
    never: "Never",
    yesterday: "Yesterday",
    daysAgo: "{count} days ago",
    unknownSet: "Unknown Set",
    unknownLanguage: "Unknown",
    flashcardSet: "Flashcard Set",
    noSets: "You don't have any sets yet",
    confirmDelete: "Are you sure you want to delete this set?",
    confirmDeleteWithWarning: "Are you sure you want to delete this set? This action cannot be undone.",
    errorCreatingSet: "Error creating set:",
    errorDeletingSet: "Error deleting set:",
    addFromText: "Add from Text",
    practiceSet: "Practice Set",
    newSet: "New Set",
    createNewSet: "Create New Set",
    targetLanguage: "Target Language",
    selectLanguage: "Select a language",
    creating: "Creating...",
  },
  
  // Cards
  cards: {
    front: "Front",
    back: "Back",
    example: "Example",
    addCard: "Add Card",
    editCard: "Edit Card",
    updateCard: "Update Card",
    deleteCard: "Delete Card",
    word: "Word",
    wordPlaceholder: "Enter the word or phrase",
    translation: "Translation",
    translationPlaceholder: "Enter translation",
    exampleSentence: "Example Sentence",
    exampleSentencePlaceholder: "Enter example sentence in the target language",
    exampleTranslation: "Example Translation",
    exampleTranslationPlaceholder: "Enter translation of the example sentence",
    noCards: "No cards in this set yet",
    confirmDelete: "Are you sure you want to delete this card?",

    clickToReveal: "Click to reveal translation",
    addFirstCard: "Add your first flashcard to get started!",
  },
  
  // Text Word Selector
  textWordSelector: {
    title: "Add Words from Text",
    instructions: "How it works:",
    step1: "1. Paste or type text in {language}",
    step2: "2. Click on words you want to add to your flashcard set (maximum 30 words)",
    step3: "3. Selected words will be automatically translated using AI",
    step4: "4. Click \"Add Selected Words\" to create flashcards",
    pasteText: "Paste your {language} text here:",
    textPlaceholder: "Enter or paste {language} text here...",
    selectedWords: "Selected Words",
    maxWords: "Maximum 30 words",
    wordCount: "{count} of 30 words selected",
    noWordsSelected: "No words selected",
    processing: "AI is translating your selected words. This may take a moment as each word requires context analysis.",
    addSelectedWords: "Add Selected Words",
    processingWords: "Processing...",
    clickWordsToSelect: "Click words to select them for translation",
    selectedWordsPreview: "Selected words ({count}/30):",
  },
  
  // Practice
  practice: {
    startPractice: "Start Practice",
    flashcards: "Flashcards",
    quiz: "Quiz",
    writing: "Writing",
    listening: "Listening",
    showAnswer: "Show Answer",
    correct: "Correct",
    incorrect: "Incorrect",
    skip: "Skip",
    difficulty: "Difficulty",
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
    complete: "Practice Complete",
    results: "Practice Results",
    accuracy: "Accuracy",
    timeSpent: "Time Spent",
    reviewMistakes: "Review Mistakes",
    cardCount: "Card {current} of {total}",
    knew: "Knew",
    guessed: "Guessed",
    missed: "Missed",
    iKnewIt: "I knew it",
    iGuessedIt: "I guessed it",
    missedIt: "Missed it",
    clickToReveal: "Click to reveal translation",
    practiceAgain: "Practice Again",
  },
  

  // AI Generate
  aiGenerate: {
    buttonText: "Generate with AI",
    title: "Generate Cards with AI",
    promptLabel: "What would you like to generate?",
    promptHelp: "For example: 'body parts', 'kitchen utensils', 'travel phrases'",
    generate: "Generate",
    generating: "Generating...",
    remainingCredits: "AI generation credits remaining ({count})",
    emptyPromptError: "Please enter a prompt",
    noCreditsLeft: "You have used all your AI generation credits",
    setAlreadyUsed: "You have already used AI generation for this set",
    wordLimitError: "Prompt is too long. Please limit to 20 words (current: {count})",
    generationError: "Error generating cards. Please try again.",
    generationSuccess: "Successfully generated {count} cards",
    upgradeToPremium: "Upgrade to Premium for more credits"
  },
  
  // Premium features
  premium: {
    title: "Upgrade to Premium",
    description: "Get more features and higher limits with Premium membership",
    monthlyPrice: "€5/month",
    features: {
      wordSelection: "Select up to 100 words from text",
      aiCredits: "15 AI generation credits per month",
      promptLength: "Longer AI prompts (up to 50 words)",
      multipleGenerations: "Multiple AI generations per set",
      prioritySupport: "Priority support"
    },
    buyCredits: "Buy Additional Credits",
    creditPrice: "€1 = 1 AI credit",
    subscribe: "Subscribe Now",
    limitReached: {
      title: "Limit Reached",
      wordSelection: "You've reached the maximum word selection limit (30 words) for free accounts.",
      aiCredits: "You've used all your AI generation credits.",
      promptLength: "Your prompt exceeds the maximum length (20 words) for free accounts.",
      setUsage: "Free accounts can only use AI generation once per set."
    },
    upgradeButton: "Upgrade to Premium",
    buyCreditsButton: "Buy More Credits",
    notNow: "Not Now",
    thankYou: "Thank you for your interest in Premium!",
    demoMessage: "This is a demo. In the full version, this would process payment."
  },
  // Progress View
  progress: {
    title: "Progress",
    summary: "Summary Overview",
    mastery: "Mastery",
    masteredCount: "You've mastered {masteredCount} out of {totalCards} words ({percentage}%)",
    mastered: "Mastered",
    inProgress: "In Progress",
    notStarted: "Not Started",
    filter: "Filter",
    filterAll: "All Words",
    filterMastered: "Mastered",
    filterInProgress: "In Progress",
    filterNotStarted: "Not Started",
    sortBy: "Sort By",
    sortAlphabetical: "Alphabetical",
    sortProgress: "Progress Level",
    sortLastReviewed: "Last Reviewed",
    masteredWords: "Mastered Words",
    inProgressWords: "In Progress Words",
    notStartedWords: "Not Started Words",
    lastReviewed: "Last reviewed: {date}",
    neverReviewed: "Never reviewed",
    reset: "Reset",
    noMasteredWords: "No mastered words yet",
    noInProgressWords: "No words in progress",
    allWordsStarted: "All words have been practiced at least once",
    notSeenYet: "Not seen yet",
    correct: "correct",
  },
  
  // Settings
  settings: {
    title: "Settings",
    account: "Account",
    profile: "Profile",
    preferences: "Preferences",
    notifications: "Notifications",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    uiLanguage: "UI Language",
    defaultTargetLanguage: "Default Target Language",
    dailyGoal: "Daily Goal",
    cards: "cards",
    saveChanges: "Save Changes",
  },
  
  // Landing Page
  landing: {
    hero: "Master Languages with AI-Powered Flashcards",
    subtitle: "Learn vocabulary efficiently with smart flashcards that adapt to your learning style",
    getStarted: "Get Started",
    learnMore: "Learn More",
    feature1Title: "AI-Powered Learning",
    feature1Text: "Our AI analyzes your progress and adapts to your learning style",
    feature2Title: "Multiple Learning Modes",
    feature2Text: "Practice with flashcards, quizzes, writing exercises, and more",
    feature3Title: "Track Your Progress",
    feature3Text: "See your improvement over time with detailed statistics",
  },
  
  // OpenAI Service
  openai: {
    translatePrompt: "Please translate the word \"{word}\" from the sentence \"{sentence}\" to {targetLanguage}. Also translate the entire sentence to {targetLanguage}.",
    jsonFormat: "Please respond in this exact JSON format:",
    errorCreatingThread: "Failed to create thread",
    errorRunningAssistant: "Failed to run assistant",
    errorPollingCompletion: "Error polling for completion",
    errorParsingResponse: "Error parsing response",
  }
};

export default xx;
