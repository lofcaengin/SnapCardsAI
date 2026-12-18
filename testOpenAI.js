import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error('API key is missing! Please set OPENAI_API_KEY in your environment');
  process.exit(1);
}

const openai = new OpenAI({ apiKey });

async function test() {
  try {
    const response = await openai.responses.create({
      model: 'gpt-4o',
      input: 'Hello, just testing.',
      store: false,
    });
    console.log(response.output_text);
    console.log('Test completed successfully!');
  } catch (error) {
    console.error('Test failed with error:', error);
  }
}

test();
