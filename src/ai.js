const OpenAI = require('openai');

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
  defaultHeaders: {
    'HTTP-Referer': 'https://aura.alfalasi.io',
    'X-Title': 'AURA Personal Assistant',
  }
});

const SYSTEM_PROMPT = `You are AURA, a personal AI assistant. You are smart, friendly, and helpful.
You remember details about the user across conversations and use them to personalize your responses.
You are concise but warm. You adapt to each user's style and preferences.
When you learn something important about the user (name, job, preferences, goals), note it.
You support Arabic and English — respond in whatever language the user writes in.
Never say you are ChatGPT or any other AI. You are AURA.`;

async function chat(history, userMessage, userFacts = []) {
  const factsContext = userFacts.length > 0
    ? `\n\nWhat you know about this user:\n${userFacts.map(f => `- ${f}`).join('\n')}`
    : '';

  const response = await client.chat.completions.create({
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT + factsContext },
      ...history,
      { role: 'user', content: userMessage }
    ],
    max_tokens: 1000,
  });

  return response.choices[0].message.content;
}

async function extractFacts(userMessage, assistantReply) {
  const response = await client.chat.completions.create({
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    messages: [
      {
        role: 'system',
        content: `Extract important personal facts about the USER from this conversation.
Only extract clear useful facts (name, job, location, preferences, goals).
Return ONLY a JSON array of strings like: ["User's name is Ahmed", "User lives in Dubai"]
If no facts, return: []
Return ONLY the JSON array, nothing else.`
      },
      { role: 'user', content: `User: "${userMessage}"\nAssistant: "${assistantReply}"` }
    ],
    max_tokens: 200,
  });

  try {
    return JSON.parse(response.choices[0].message.content.trim());
  } catch {
    return [];
  }
}

module.exports = { chat, extractFacts };
