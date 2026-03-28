require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { chat, extractFacts } = require('./ai');
const { getMemory, addFact, addToHistory, getHistory, clearHistory, clearMemory } = require('./memory');

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });
console.log('🤖 AURA Bot is running...');

bot.onText(/\/start/, async (msg) => {
  const firstName = msg.from.first_name || 'there';
  const memory = await getMemory(msg.from.id);
  const isReturning = memory.facts.length > 0 || memory.history.length > 0;
  const greeting = isReturning
    ? `Welcome back! 👋 Good to see you again. What's on your mind?`
    : `Hey ${firstName}! 👋 I'm *AURA*, your personal AI assistant.\n\nI'll remember things about you over time to be more helpful. What can I do for you? 🚀`;
  await bot.sendMessage(msg.chat.id, greeting, { parse_mode: 'Markdown' });
});

bot.onText(/\/help/, async (msg) => {
  await bot.sendMessage(msg.chat.id, `*AURA Commands* 🤖\n\n/start - Start AURA\n/memory - See what I remember\n/forget - Clear my memory\n/clear - Clear chat history\n/help - Show this message`, { parse_mode: 'Markdown' });
});

bot.onText(/\/memory/, async (msg) => {
  const memory = await getMemory(msg.from.id);
  if (memory.facts.length === 0) return bot.sendMessage(msg.chat.id, "I don't know much about you yet! Keep chatting and I'll start remembering 🧠");
  await bot.sendMessage(msg.chat.id, `*What I remember:* 🧠\n\n${memory.facts.map((f, i) => `${i+1}. ${f}`).join('\n')}`, { parse_mode: 'Markdown' });
});

bot.onText(/\/forget/, async (msg) => {
  await clearMemory(msg.from.id);
  await bot.sendMessage(msg.chat.id, "Done! Fresh start 🧹");
});

bot.onText(/\/clear/, async (msg) => {
  await clearHistory(msg.from.id);
  await bot.sendMessage(msg.chat.id, "Conversation cleared! 💬");
});

bot.on('message', async (msg) => {
  if (msg.text && msg.text.startsWith('/')) return;
  if (!msg.text && !msg.voice) return;

  if (msg.voice) {
    await bot.sendMessage(msg.chat.id, '🎤 Voice received! Voice support coming soon — please type for now 😊');
    return;
  }

  await bot.sendChatAction(msg.chat.id, 'typing');

  try {
    const memory = await getMemory(msg.from.id);
    const history = await getHistory(msg.from.id);
    const reply = await chat(history, msg.text, memory.facts);

    await addToHistory(msg.from.id, 'user', msg.text);
    await addToHistory(msg.from.id, 'assistant', reply);

    extractFacts(msg.text, reply).then(async (facts) => {
      for (const fact of facts) await addFact(msg.from.id, fact);
    }).catch(() => {});

    await bot.sendMessage(msg.chat.id, reply, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Error:', error.message);
    await bot.sendMessage(msg.chat.id, "Sorry, something went wrong 😅 Try again!");
  }
});

bot.on('polling_error', (error) => console.error('Polling error:', error.message));
