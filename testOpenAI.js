import OpenAI from 'openai';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Use environment variable for API key
const apiKey = process.env.REACT_APP_OPENAI_API_KEY;

// Check if API key is available
if (!apiKey) {
  console.error('API key is missing! Please set REACT_APP_OPENAI_API_KEY in your .env file');
  process.exit(1);
}

// Log the OpenAI SDK version
console.log('OpenAI SDK version:', OpenAI.VERSION || 'unknown');

const openai = new OpenAI({ 
  apiKey: apiKey, 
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
console.log("RAW FUNCTION BODY (messages.create):", openai.beta.threads.messages.create.toString());

const ASSISTANT_ID = 'asst_pxLVoUCoCbPCEapaHB9r0XbQ';

async function test() {
  try {
    console.log('Creating thread...');
    const thread = await openai.beta.threads.create();
    console.log('Thread created:', thread.id);

    console.log('Adding message to thread...');
    await openai.beta.threads.messages.create({
      thread_id: thread.id,
      role: 'user',
      content: 'Hello, just testing.'
    });
    console.log('Message added successfully');
    
    console.log('Starting run...');
    const run = await openai.beta.threads.runs.create({
      thread_id: thread.id,
      assistant_id: ASSISTANT_ID
    });
    console.log('Run created:', run.id);
    
    console.log('Test completed successfully!');
  } catch (error) {
    console.error('Test failed with error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack
    });
  }
}

test();
