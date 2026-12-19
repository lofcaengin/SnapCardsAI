const { runGenerate, runTranslate } = require('../../netlify/functions/assistant');
const { handle } = require('../../netlify/functions/openai');
const { applyGenerate } = require('../../netlify/functions/usageLimits');

const originalFetch = global.fetch;

function cards(count) {
  return Array.from({ length: count }, (_, index) => ({
    word: `wort ${index}`,
    english_translation: `word ${index}`,
    example_sentence_native: 'Satz.',
    example_sentence_english: 'Sentence.',
  }));
}

function completion(content, finishReason = 'stop') {
  return {
    ok: true,
    json: async () => ({
      choices: [{ finish_reason: finishReason, message: { content } }],
    }),
  };
}

function freeStore() {
  const data = {
    users: {
      'user-1': {
        aiCredits: 3,
        textCredits: 3,
        isPremium: false,
        lastCreditReset: new Date('2026-05-20T00:00:00.000Z'),
      },
    },
    sets: { 'set-1': { userId: 'user-1' } },
    usage: {},
  };
  const now = new Date('2026-06-01T00:00:00.000Z');
  return {
    data,
    async reserveGenerate(uid, input) {
      const decision = applyGenerate(
        { user: data.users[uid], usage: data.usage[input.setId] || {} },
        { prompt: input.prompt, now }
      );
      if (decision.writeUser) data.users[uid] = decision.user;
      if (decision.writeUsage) data.usage[input.setId] = decision.usage;
      if (!decision.ok) return { ok: false, status: decision.status, error: decision.error, limitType: decision.limitType };
      return { ok: true, refund: decision.refund };
    },
    async refundGenerate(uid, setId, refund) {
      data.users[uid] = { ...data.users[uid], aiCredits: refund.aiCredits };
      data.usage[setId] = { ...(data.usage[setId] || {}), used: refund.used };
    },
  };
}

function generateDeps(store) {
  return {
    verifyIdToken: async (token) => {
      if (token !== 'good-token') throw new Error('bad token');
      return 'user-1';
    },
    reserveGenerate: store.reserveGenerate,
    refundGenerate: store.refundGenerate,
    reserveTranslate: async () => { throw new Error('unused'); },
    generate: runGenerate,
  };
}

function generateEvent() {
  return {
    httpMethod: 'POST',
    headers: { Authorization: 'Bearer good-token' },
    body: JSON.stringify({
      operation: 'generate',
      prompt: 'kitchen',
      targetLanguage: 'German',
      setId: 'set-1',
    }),
  };
}

beforeEach(() => {
  process.env.DEEPSEEK_API_KEY = 'deepseek-test-key';
  delete process.env.OPENAI_API_KEY;
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe('DeepSeek provider', () => {
  test('generation calls DeepSeek JSON mode and unwraps 20 cards', async () => {
    global.fetch.mockResolvedValue(completion(JSON.stringify({ cards: cards(20) })));
    const result = await runGenerate('kitchen utensils', 'German');
    expect(result).toHaveLength(20);
    expect(result[0]).toMatchObject({ word: 'wort 0', english_translation: 'word 0' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.deepseek.com/chat/completions');
    expect(options.headers.Authorization).toBe('Bearer deepseek-test-key');
    const body = JSON.parse(options.body);
    expect(body.model).toBe('deepseek-flash');
    expect(body.thinking).toEqual({ type: 'disabled' });
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.messages[1].content).toContain('kitchen utensils');
    expect(body.messages[1].content).toContain('"cards"');
    expect(String(url)).not.toContain('openai.com');
  });

  test('translation calls DeepSeek and keeps the current fields', async () => {
    const translation = {
      word: 'der Tisch',
      base_form: 'der Tisch',
      english_translation: 'table',
      part_of_speech: 'noun',
      verb_form: '',
      is_separable_verb: false,
      separable_prefix: '',
      example_sentence_native: 'Der Tisch ist neu.',
      example_sentence_english: 'The table is new.',
    };
    global.fetch.mockResolvedValue(completion(JSON.stringify(translation)));
    const result = await runTranslate('Tisch', 'Der Tisch ist neu.', 'German', 'English');
    expect(result).toEqual(translation);
    const body = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(body.model).toBe('deepseek-flash');
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.messages[1].content).toContain('"Tisch"');
    expect(body.messages[1].content).toContain('example_sentence_english');
  });

  test('blank, malformed, and truncated output refund the generation credit', async () => {
    const cases = [
      completion('   '),
      completion('{'),
      completion(JSON.stringify({ cards: cards(20) }), 'length'),
    ];
    for (const response of cases) {
      global.fetch.mockReset();
      global.fetch.mockResolvedValue(response);
      const store = freeStore();
      const result = await handle(generateEvent(), generateDeps(store));
      expect(result.statusCode).toBe(502);
      expect(store.data.users['user-1'].aiCredits).toBe(3);
      expect(store.data.usage['set-1'].used).toBe(false);
    }
  }, 20000);

  test('a missing DeepSeek key fails without calling OpenAI and refunds', async () => {
    delete process.env.DEEPSEEK_API_KEY;
    process.env.OPENAI_API_KEY = 'openai-must-not-be-used';
    const store = freeStore();
    const result = await handle(generateEvent(), generateDeps(store));
    expect(result.statusCode).toBe(502);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(store.data.users['user-1'].aiCredits).toBe(3);
    expect(store.data.usage['set-1'].used).toBe(false);
  });
});
