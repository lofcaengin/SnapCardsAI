// CommonJS version of the test file
const { OpenAI } = require('openai');

// Hardcode a test API key (replace with your own for testing)
const API_KEY = 'YOUR_API_KEY_HERE'; // Replace this with an actual key for testing

// Create the OpenAI client directly with the API key
const openai = new OpenAI({ 
  apiKey: API_KEY,
  dangerouslyAllowBrowser: true 
});

// Log the structure of the OpenAI client to debug
console.log('OpenAI client structure:', {
  hasThreads: !!openai.beta?.threads,
  hasThreadsCreate: typeof openai.beta?.threads?.create,
  hasMessagesCreate: typeof openai.beta?.threads?.messages?.create,
  hasRunsCreate: typeof openai.beta?.threads?.runs?.create
});

// Log the raw function body
if (openai.beta?.threads?.messages?.create) {
  console.log("RAW FUNCTION BODY (messages.create):", openai.beta.threads.messages.create.toString());
}

async function test() {
  try {
    console.log('Creating thread...');
    const thread = await openai.beta.threads.create();
    console.log('Thread created:', thread.id);

    console.log('Adding message to thread...');
    // This is the critical part - using the correct parameter structure
    await openai.beta.threads.messages.create({
      thread_id: thread.id,
      role: 'user',
      content: 'Hello, just testing.'
    });
    console.log('Message added successfully');
    
    console.log('Test completed successfully!');
  } catch (error) {
    console.error('Test failed with error:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
  }
}

// Run the test
test();
