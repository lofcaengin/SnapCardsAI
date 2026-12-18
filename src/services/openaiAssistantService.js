import OpenAI from 'openai';

// Create a fresh instance of the OpenAI client
const createOpenAIClient = () => {
  return new OpenAI({
    apiKey: process.env.REACT_APP_OPENAI_API_KEY,
    dangerouslyAllowBrowser: true
  });
};

// Built on the first real request so browser test mode never opens a client.
let openaiClient;
function client() {
  if (!openaiClient) openaiClient = createOpenAIClient();
  return openaiClient;
}

const ASSISTANT_ID = 'asst_pxLVoUCoCbPCEapaHB9r0XbQ';

/**
 * Creates a new OpenAI thread
 * @returns {Promise<string>} - The thread ID
 */
export const createThread = async () => {
  const threadResponse = await client().beta.threads.create();
  
  if (!threadResponse?.id) {
    throw new Error('Failed to create thread: No thread ID returned');
  }
  
  return String(threadResponse.id);
};

/**
 * Executes OpenAI assistant run and waits for completion
 * @param {string} threadId - The thread ID
 * @param {string} prompt - The prompt to send
 * @returns {Promise<string>} - The assistant's response text
 */
export const executeAssistantRun = async (threadId, prompt) => {
  // Add message to thread
  await client().beta.threads.messages.create(threadId, {
    role: 'user',
    content: prompt
  });

  // Define additional instructions to ensure proper handling of articles and verbs
  const additionalInstructions = `
    ⚠️ CRITICAL INSTRUCTIONS FOR LANGUAGE TRANSLATION - FOLLOW EXACTLY ⚠️
    
    1. FOR NOUNS - MANDATORY REQUIREMENTS:
       • MUST ALWAYS include the appropriate article (der/die/das in German, le/la in French, etc.)
       • Articles are REQUIRED in BOTH the "word" and "base_form" fields
       • EXAMPLE: "Tisch" → word: "der Tisch", base_form: "der Tisch"
    
    2. FOR VERBS - MANDATORY REQUIREMENTS:
       • MUST identify if the word is a verb in ANY form (infinitive, conjugated, participle, etc.)
       • MUST provide the infinitive/base form in both languages
       • MUST specify the exact verb form (infinitive, past participle, present tense, etc.)
       • EXAMPLE: "skaliert" → base_form: "skalieren", english_translation: "to scale"
    
    3. ‼️ FOR SEPARABLE VERBS - ABSOLUTELY CRITICAL:
       • MUST reconstruct the COMPLETE separable verb even when parts are separated in the sentence
       • MUST return the FULL verb as the base_form, NEVER just the stem
       • EXAMPLES:
         - In "Wir stimmen dem Vorschlag ZU" → base_form MUST be "zustimmen" (NOT "stimmen")
         - In "Wir HÖREN dir ZU" → base_form MUST be "zuhören" (NOT "hören")
         - In "Er RUFT seinen Freund AN" → base_form MUST be "anrufen" (NOT "rufen")
         - In "Sie DECKT das Thema AB" → base_form MUST be "abdecken" (NOT "decken")
       • SCAN the ENTIRE sentence for separated verb prefixes (ab-, an-, auf-, aus-, bei-, ein-, mit-, nach-, vor-, zu-, etc.)
    
    4. FORMAT REQUIREMENTS:
       • MUST follow the EXACT JSON format specified in the prompt
       • MUST include ALL fields exactly as shown
       • MUST NOT add any text outside the JSON structure
    
    EXAMPLE FOR SEPARABLE VERBS:
    {
      "word": "stimmen",
      "base_form": "zustimmen" <-- MUST BE FULL VERB, not just "stimmen",
      "english_translation": "to agree",
      "part_of_speech": "verb",
      "verb_form": "present tense",
      "is_separable_verb": true,
      "separable_prefix": "zu",
      "example_sentence_native": "Wir stimmen dem Vorschlag zu.",
      "example_sentence_english": "We agree with the proposal."
    }
    
    EXAMPLE FOR NOUNS:
    {
      "word": "der Tisch",
      "base_form": "der Tisch",
      "english_translation": "table",
      "part_of_speech": "noun",
      "verb_form": "",
      "is_separable_verb": false,
      "separable_prefix": "",
      "example_sentence_native": "Der Tisch ist aus Holz.",
      "example_sentence_english": "The table is made of wood."
    }
    
    FAILURE TO FOLLOW THESE INSTRUCTIONS WILL RESULT IN REJECTION OF YOUR RESPONSE.
    THIS IS CRITICAL FOR LANGUAGE LEARNERS.
  `;

  // Start the run with additional instructions
  const runResponse = await client().beta.threads.runs.create(threadId, {
    assistant_id: ASSISTANT_ID,
    instructions: additionalInstructions
  });

  if (!runResponse?.id) {
    throw new Error('Failed to start run: No run ID returned');
  }

  const runId = String(runResponse.id);

  // Poll for completion
  let runStatus;
  do {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    runStatus = await client().beta.threads.runs.retrieve(runId, { 
      thread_id: threadId 
    });
    
    if (runStatus.status === 'failed' || runStatus.status === 'cancelled') {
      throw new Error(`Run failed with status: ${runStatus.status}`);
    }
  } while (runStatus.status !== 'completed');

  // Retrieve messages
  const messagesResponse = await client().beta.threads.messages.list(threadId);
  
  if (!messagesResponse.data?.length) {
    throw new Error('No messages found in thread after completion');
  }

  const lastMessage = messagesResponse.data[0];
  
  if (!lastMessage.content?.length || lastMessage.content[0].type !== 'text') {
    throw new Error('Invalid message content structure');
  }

  return lastMessage.content[0].text.value;
};

/**
 * Executes a complete OpenAI assistant workflow: create thread, send prompt, get response
 * @param {string} prompt - The prompt to send
 * @returns {Promise<string>} - The assistant's response text
 */
export const executeAssistantWorkflow = async (prompt) => {
  const threadId = await createThread();
  return await executeAssistantRun(threadId, prompt);
};
