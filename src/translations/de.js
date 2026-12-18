// German translations - Replace with actual translations
import en from './en';

// For now, use English as fallback with premium translations explicitly defined
const de = { ...en };

// Add premium translations explicitly to fix the translation issue
de.premium = {
  title: "Upgrade auf Premium",
  description: "Erhalten Sie mehr Funktionen und höhere Limits mit der Premium-Mitgliedschaft",
  monthlyPrice: "€5/Monat",
  features: {
    wordSelection: "Wählen Sie bis zu 100 Wörter aus dem Text",
    aiCredits: "15 KI-Generierungsguthaben pro Monat",
    promptLength: "Längere KI-Prompts (bis zu 50 Wörter)",
    multipleGenerations: "Mehrere KI-Generierungen pro Set",
    prioritySupport: "Vorrangiger Support"
  },
  buyCredits: "Zusätzliche Credits kaufen",
  creditPrice: "€1 = 1 KI-Credit",
  subscribe: "Jetzt abonnieren",
  limitReached: {
    title: "Limit erreicht",
    wordSelection: "Sie haben das maximale Wortauswahllimit (30 Wörter) für kostenlose Konten erreicht.",
    aiCredits: "Sie haben alle Ihre KI-Generierungsguthaben aufgebraucht.",
    promptLength: "Ihr Prompt überschreitet die maximale Länge (20 Wörter) für kostenlose Konten.",
    setUsage: "Kostenlose Konten können die KI-Generierung nur einmal pro Set verwenden."
  },
  upgradeButton: "Auf Premium upgraden",
  buyCreditsButton: "Mehr Credits kaufen",
  notNow: "Nicht jetzt",
  thankYou: "Vielen Dank für Ihr Interesse an Premium!",
  demoMessage: "Dies ist eine Demo. In der Vollversion würde dies die Zahlung verarbeiten."
};

export default de;
