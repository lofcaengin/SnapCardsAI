import sampleData from '../sample_data.json';

// Function to get 25 random words from sample data for a specific user
export function getRandomWordsForUser(userId) {
  console.log("Getting random words for user:", userId);
  console.log("Sample data available:", sampleData ? sampleData.length : 'None');
  
  if (!sampleData || !Array.isArray(sampleData) || sampleData.length === 0) {
    console.error("Sample data is missing or empty!");
    // Return some default data if sample data is missing
    return [
      {
        word: "arbeit",
        english_translation: "work, job",
        example_sentence_native: "Ich gehe zur Arbeit.",
        example_sentence_english: "I am going to work.",
        frequency_index: 1
      },
      {
        word: "büro",
        english_translation: "office",
        example_sentence_native: "Ich arbeite im Büro.",
        example_sentence_english: "I work in the office.",
        frequency_index: 2
      }
    ];
  }
  
  // Use userId as seed for consistent random selection
  const seed = hashCode(userId);
  console.log("Generated seed:", seed);
  const shuffled = shuffleArray([...sampleData], seed);
  console.log("Shuffled array length:", shuffled.length);
  const result = shuffled.slice(0, 25);
  console.log("Selected 25 words");
  return result;
}

// Simple hash function to generate seed from string
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

// Seeded random shuffle using Fisher-Yates algorithm
function shuffleArray(array, seed) {
  let currentIndex = array.length;
  let randomIndex;
  
  // Create a simple seeded random number generator
  const random = seededRandom(seed);
  
  while (currentIndex !== 0) {
    randomIndex = Math.floor(random() * currentIndex);
    currentIndex--;
    
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  
  return array;
}

// Simple seeded random number generator
function seededRandom(seed) {
  let x = Math.sin(seed) * 10000;
  return function() {
    x = Math.sin(x) * 10000;
    return x - Math.floor(x);
  };
}

// Get all sample data
export function getAllSampleData() {
  return sampleData;
}

// Search words by text
export function searchWords(query) {
  const lowercaseQuery = query.toLowerCase();
  return sampleData.filter(word => 
    word.word.toLowerCase().includes(lowercaseQuery) ||
    word.english_translation.toLowerCase().includes(lowercaseQuery)
  );
}
