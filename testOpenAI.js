import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.DEEPSEEK_API_KEY;
if (!apiKey) {
  console.error('API key is missing! Please set DEEPSEEK_API_KEY in your environment');
  process.exit(1);
}

async function test() {
  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'deepseek-flash',
        messages: [{ role: 'user', content: 'Reply with the JSON object {"ok":true}.' }],
        thinking: { type: 'disabled' },
        response_format: { type: 'json_object' },
      }),
    });
    const payload = await response.json();
    console.log(payload.choices?.[0]?.message?.content);
    console.log('Test completed successfully!');
  } catch (error) {
    console.error('Test failed with error:', error);
  }
}

test();
