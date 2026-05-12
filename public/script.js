const messagesEl = document.getElementById('messages');
const inputEl = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const langSelect = document.getElementById('lang-select');

const history = [];

function addMessage(role, text, isTyping = false) {
  const wrapper = document.createElement('div');
  wrapper.className = 'msg-wrapper ' + (role === 'user' ? 'user' : 'bot');

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar ' + (role === 'user' ? 'user' : '');
  avatar.textContent = role === 'user' ? '👤' : '🤖';

  const content = document.createElement('div');
  content.className = 'msg-content';

  const msg = document.createElement('div');
  msg.className = 'msg ' + (role === 'user' ? 'user' : 'bot');

  if (isTyping) {
    msg.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
  } else {
    msg.textContent = text;
  }

  const time = document.createElement('div');
  time.className = 'timestamp';
  const now = new Date();
  time.textContent = now.getHours().toString().padStart(2,'0') + ':' + now.getMinutes().toString().padStart(2,'0');

  content.appendChild(msg);
  content.appendChild(time);
  wrapper.appendChild(avatar);
  wrapper.appendChild(content);
  messagesEl.appendChild(wrapper);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return msg;
}

async function sendMessage() {
  const text = inputEl.value.trim();
  if (!text) return;

  inputEl.value = '';
  sendBtn.disabled = true;

  addMessage('user', text);
  history.push({ role: 'user', parts: [{ text }] });

  const typingMsg = addMessage('bot', '', true);
  let fullReply = '';

  try {
    const response = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history, lang: langSelect.value })
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const lines = decoder.decode(value).split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = JSON.parse(line.slice(6));

        if (data.error) {
          typingMsg.textContent = data.error;
          break;
        }
        if (data.done) break;
        if (data.text) {
          fullReply += data.text;
          typingMsg.innerHTML = '';
          typingMsg.textContent = fullReply;
          messagesEl.scrollTop = messagesEl.scrollHeight;
        }
      }
    }

    history.push({ role: 'model', parts: [{ text: fullReply }] });

  } catch (error) {
    typingMsg.innerHTML = '';
    typingMsg.textContent = 'Xəta baş verdi.';
  }

  sendBtn.disabled = false;
  inputEl.focus();
}

sendBtn.addEventListener('click', sendMessage);
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});