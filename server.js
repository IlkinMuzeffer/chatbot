require('dotenv').config();
const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');
const path = require('path');


const app = express();
const ai = new GoogleGenAI({ apiKey: 'process.env.GEMINI_API_KEY' });

app.use(express.json());
app.use(express.static('public'));

const SYSTEM_PROMPTS = {
  az: 'Sən mehriban və ağıllı bir AI köməkçisən. Həmişə Azərbaycan dilində cavab ver.',
  en: 'You are a friendly and intelligent AI assistant. Always respond in English.',
  ru: 'Ты дружелюбный и умный ИИ-помощник. Всегда отвечай на русском языке.'
};

app.post('/chat', async (req, res) => {
  const { history, lang = 'az' } = req.body;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const result = await ai.models.generateContentStream({
      model: 'gemini-2.0-flash',
      config: {
        systemInstruction: SYSTEM_PROMPTS[lang] || SYSTEM_PROMPTS.az
      },
      contents: history
    });

    let fullReply = '';

    for await (const chunk of result) {
      const text = chunk.text;
      if (text) {
        fullReply += text;
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    // Söhbəti fayla yaz
    const log = {
      time: new Date().toISOString(),
      lang,
      history: [
        ...history,
        { role: 'model', parts: [{ text: fullReply }] }
      ]
    };

    const logPath = path.join(__dirname, 'chat_logs.json');
    let logs = [];
    if (fs.existsSync(logPath)) {
      logs = JSON.parse(fs.readFileSync(logPath, 'utf8'));
    }
    logs.push(log);
    fs.writeFileSync(logPath, JSON.stringify(logs, null, 2));

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();

  } catch (error) {
    res.write(`data: ${JSON.stringify({ error: 'Xəta baş verdi' })}\n\n`);
    res.end();
  }
});

app.listen(3000, () => {
  console.log('Server işləyir: http://localhost:3000');
});