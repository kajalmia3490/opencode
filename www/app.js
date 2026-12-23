const $ = (id) => document.getElementById(id);
const messagesEl = $('messages'), inputEl = $('input'), formEl = $('form');
const history = [];

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function render(text) {
  return escapeHtml(text).replace(/```[\s\S]*?```/g, (m) => `<pre>${m.slice(3, -3).replace(/^[a-z]*\n/i, '')}</pre>`);
}
function addMsg(role, text) {
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.innerHTML = render(text);
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

function loadSettings() {
  $('baseUrl').value = localStorage.getItem('oc_base') || $('baseUrl').value;
  $('model').value = localStorage.getItem('oc_model') || $('model').value;
  $('apiKey').value = localStorage.getItem('oc_key') || '';
}
$('settingsBtn').onclick = () => { $('settings').hidden = !$('settings').hidden; };
$('saveBtn').onclick = () => {
  localStorage.setItem('oc_base', $('baseUrl').value.trim().replace(/\/$/, ''));
  localStorage.setItem('oc_model', $('model').value.trim());
  localStorage.setItem('oc_key', $('apiKey').value.trim());
  $('settings').hidden = true;
  addMsg('bot', 'Save hoyeche. Ekhon ja korte chao lekho.');
};
document.querySelectorAll('#chips button').forEach((b) => { b.onclick = () => { inputEl.value = b.textContent; inputEl.focus(); }; });

formEl.onsubmit = async (e) => {
  e.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;
  inputEl.value = '';
  addMsg('user', text);
  history.push({ role: 'user', content: text });

  const key = localStorage.getItem('oc_key') || '';
  if (!key) {
    addMsg('bot', 'Age ⚙️ API te giye tomar API Key save koro, tarpor ami automatic kaj kore dibo.');
    $('settings').hidden = false;
    return;
  }

  const pending = addMsg('bot', 'Kaj kortesi...');
  try {
    const res = await fetch(`${(localStorage.getItem('oc_base') || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: localStorage.getItem('oc_model') || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'Tumi ekta helpful AI assistant. User ja korte bole seta automatic kore dao: code, lekha, plan, hisab — ready answer dao. User Bangla/Banglish e likhle sei bhasay jawab dao. Short, clear, practical rakho. Code block e code dao.' },
          ...history.slice(-20),
        ],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
    const reply = data.choices?.[0]?.message?.content || 'Kono answer aseni.';
    pending.innerHTML = render(reply);
    history.push({ role: 'assistant', content: reply });
  } catch (err) {
    pending.textContent = 'Error: ' + err.message + ' — API URL/Key/Model check koro.';
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
};

loadSettings();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
