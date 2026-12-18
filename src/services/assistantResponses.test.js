jest.mock('openai', () => {
  const create = jest.fn();
  function OpenAI() {
    this.responses = { create };
  }
  OpenAI.__create = create;
  return OpenAI;
});

const OpenAI = require('openai');
const { runGenerate, runTranslate } = require('../../netlify/functions/assistant');
const { handle } = require('../../netlify/functions/openai');
const { applyGenerate } = require('../../netlify/functions/usageLimits');

const create = OpenAI.__create;

function cards(count) {
  return Array.from({ length: count }, (_, index) => ({
    word: `wort ${index}`,
    english_translation: `word ${index}`,
    example_sentence_native: 'Satz.',
    example_sentence_english: 'Sentence.',
  }));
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

beforeEach(() => {
  process.env.OPENAI_API_KEY = 'test-key';
  create.mockReset();
});

describe('Responses API', () => {
  test('generation calls Responses once and returns 20 cards', async () => {
    create.mockResolvedValue({ output_text: JSON.stringify(cards(20)) });
    const result = await runGenerate('kitchen utensils', 'German');
    expect(result).toHaveLength(20);
    expect(result[0]).toMatchObject({ word: 'wort 0', english_translation: 'word 0' });
    expect(create).toHaveBeenCalledTimes(1);
    const [body, options] = create.mock.calls[0];
    expect(body.model).toBe('gpt-4o');
    expect(body.store).toBe(false);
    expect(body.previous_response_id).toBeUndefined();
    expect(body.input).toContain('EXACTLY 20');
    expect(body.input).toContain('kitchen utensils');
    expect(body.instructions).toContain('SEPARABLE VERBS');
    expect(options).toBeUndefined();
  });

  test('translation calls Responses and keeps the current fields', async () => {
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
    create.mockResolvedValue({ output_text: JSON.stringify(translation) });
    const result = await runTranslate('Tisch', 'Der Tisch ist neu.', 'German', 'English');
    expect(result).toEqual(translation);
    expect(create).toHaveBeenCalledTimes(1);
    const [body] = create.mock.calls[0];
    expect(body.store).toBe(false);
    expect(body.previous_response_id).toBeUndefined();
    expect(body.input).toContain('"Tisch"');
    expect(body.input).toContain('Der Tisch ist neu.');
    expect(body.input).toContain('example_sentence_english');
  });

  test('a Responses failure refunds the generation credit', async () => {
    create.mockRejectedValue(Object.assign(new Error('responses down'), { code: 'timeout' }));
    const store = freeStore();
    const response = await handle({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer good-token' },
      body: JSON.stringify({
        operation: 'generate',
        prompt: 'kitchen',
        targetLanguage: 'German',
        setId: 'set-1',
      }),
    }, {
      verifyIdToken: async (token) => {
        if (token !== 'good-token') throw new Error('bad token');
        return 'user-1';
      },
      reserveGenerate: store.reserveGenerate,
      refundGenerate: store.refundGenerate,
      reserveTranslate: async () => { throw new Error('unused'); },
      generate: runGenerate,
    });
    expect(response.statusCode).toBe(502);
    expect(create).toHaveBeenCalledTimes(1);
    expect(store.data.users['user-1'].aiCredits).toBe(3);
    expect(store.data.usage['set-1'].used).toBe(false);
  }, 10000);
});
