const { handler } = require('../../netlify/functions/difficultWordReminders');

test('the scheduled reminder stays off unless DIFFICULT_WORD_SCHEDULE is on', async () => {
  const previous = process.env.DIFFICULT_WORD_SCHEDULE;
  delete process.env.DIFFICULT_WORD_SCHEDULE;
  const response = await handler({ headers: { 'x-nf-event': 'schedule' }, body: '{"next_run":"soon"}' });
  if (previous === undefined) delete process.env.DIFFICULT_WORD_SCHEDULE;
  else process.env.DIFFICULT_WORD_SCHEDULE = previous;
  expect(response.statusCode).toBe(200);
  expect(JSON.parse(response.body)).toEqual({ ran: false, reason: 'schedule-off' });
});
