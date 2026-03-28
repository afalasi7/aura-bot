const fs = require('fs-extra');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');

async function getMemory(userId) {
  const filePath = path.join(DATA_DIR, `memory_${userId}.json`);
  try {
    return await fs.readJson(filePath);
  } catch {
    return { userId, facts: [], history: [], createdAt: new Date().toISOString() };
  }
}

async function saveMemory(userId, memory) {
  const filePath = path.join(DATA_DIR, `memory_${userId}.json`);
  await fs.ensureDir(DATA_DIR);
  await fs.writeJson(filePath, memory, { spaces: 2 });
}

async function addFact(userId, fact) {
  const memory = await getMemory(userId);
  if (!memory.facts.includes(fact)) memory.facts.push(fact);
  await saveMemory(userId, memory);
}

async function addToHistory(userId, role, content) {
  const memory = await getMemory(userId);
  memory.history.push({ role, content, timestamp: new Date().toISOString() });
  if (memory.history.length > 30) memory.history = memory.history.slice(-30);
  await saveMemory(userId, memory);
}

async function getHistory(userId) {
  const memory = await getMemory(userId);
  return memory.history.slice(-10).map(m => ({ role: m.role, content: m.content }));
}

async function clearHistory(userId) {
  const memory = await getMemory(userId);
  memory.history = [];
  await saveMemory(userId, memory);
}

async function clearMemory(userId) {
  await fs.remove(path.join(DATA_DIR, `memory_${userId}.json`));
}

module.exports = { getMemory, saveMemory, addFact, addToHistory, getHistory, clearHistory, clearMemory };
