const API_BASE_URL = 'https://browser-skill-bot.preview.emergentagent.com/api';

let isRecording = false;
let recordedActions = [];
let token = null;
let user = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadAuth();
  setupEventListeners();
});

async function loadAuth() {
  const result = await chrome.storage.local.get(['token', 'user']);
  
  if (result.token && result.user) {
    token = result.token;
    user = result.user;
    showMainSection();
  } else {
    showAuthSection();
  }
}

function showAuthSection() {
  document.getElementById('auth-section').classList.remove('hidden');
  document.getElementById('main-section').classList.add('hidden');
}

function showMainSection() {
  document.getElementById('auth-section').classList.add('hidden');
  document.getElementById('main-section').classList.remove('hidden');
  document.getElementById('user-email').textContent = user?.email || '';
}

function setupEventListeners() {
  // Auth
  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('register-link').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: API_BASE_URL.replace('/api', '') });
  });
  
  // Recording
  document.getElementById('start-recording-btn').addEventListener('click', startRecording);
  document.getElementById('stop-recording-btn').addEventListener('click', stopRecording);
  
  // AI Orchestrator
  document.getElementById('ai-generate-btn').addEventListener('click', generateAIAutomation);
  
  // Quick Actions
  document.getElementById('open-dashboard-btn').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: API_BASE_URL.replace('/api', '/dashboard') });
  });
  document.getElementById('open-automations-btn').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: API_BASE_URL.replace('/api', '/automations') });
  });
  
  // Logout
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
}

async function handleLogin() {
  const email = document.getElementById('auth-email').value;
  const password = document.getElementById('auth-password').value;
  
  if (!email || !password) {
    alert('Please enter email and password');
    return;
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    if (!response.ok) {
      const error = await response.json();
      alert(error.detail || 'Login failed');
      return;
    }
    
    const data = await response.json();
    token = data.access_token;
    user = data.user;
    
    await chrome.storage.local.set({ token, user });
    showMainSection();
  } catch (error) {
    alert('Login failed: ' + error.message);
  }
}

function handleLogout() {
  token = null;
  user = null;
  chrome.storage.local.remove(['token', 'user']);
  showAuthSection();
}

async function startRecording() {
  isRecording = true;
  recordedActions = [];
  
  document.getElementById('start-recording-btn').classList.add('hidden');
  document.getElementById('stop-recording-btn').classList.remove('hidden');
  document.getElementById('action-counter').classList.remove('hidden');
  document.getElementById('status-dot').classList.add('recording');
  document.getElementById('status-text').textContent = 'Recording...';
  document.getElementById('action-count').textContent = '0';
  
  // Get active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Send message to content script to start recording
  chrome.tabs.sendMessage(tab.id, { action: 'START_RECORDING' });
  
  // Listen for recorded actions
  chrome.runtime.onMessage.addListener(handleRecordedAction);
}

function handleRecordedAction(message, sender, sendResponse) {
  if (message.action === 'ACTION_RECORDED' && isRecording) {
    recordedActions.push(message.data);
    document.getElementById('action-count').textContent = recordedActions.length;
  }
}

async function stopRecording() {
  isRecording = false;
  
  document.getElementById('start-recording-btn').classList.remove('hidden');
  document.getElementById('stop-recording-btn').classList.add('hidden');
  document.getElementById('status-dot').classList.remove('recording');
  document.getElementById('status-text').textContent = 'Ready';
  
  // Get active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Send message to content script to stop recording
  chrome.tabs.sendMessage(tab.id, { action: 'STOP_RECORDING' });
  
  if (recordedActions.length === 0) {
    alert('No actions recorded');
    return;
  }
  
  // Save recording
  const name = prompt('Name this recording:', `Recording ${new Date().toLocaleString()}`);
  if (!name) return;
  
  try {
    const response = await fetch(`${API_BASE_URL}/recordings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: name,
        url: tab.url,
        actions: recordedActions,
        metadata: {
          browser: navigator.userAgent,
          timestamp: new Date().toISOString()
        }
      })
    });
    
    if (response.ok) {
      alert('Recording saved successfully!');
      recordedActions = [];
      document.getElementById('action-counter').classList.add('hidden');
    } else {
      alert('Failed to save recording');
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

async function generateAIAutomation() {
  const instruction = document.getElementById('ai-instruction').value;
  
  if (!instruction.trim()) {
    alert('Please describe what you want to automate');
    return;
  }
  
  const btn = document.getElementById('ai-generate-btn');
  btn.disabled = true;
  btn.innerHTML = '<svg width="16" height="16" class="spin" fill="currentColor" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" stroke="currentColor" fill="none" stroke-width="2"/></svg> Generating...';
  
  try {
    // Get active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const response = await fetch(`${API_BASE_URL}/orchestrator/execute-nl`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        instruction: instruction,
        url: tab.url,
        save_as_automation: true,
        automation_name: `AI: ${instruction.substring(0, 50)}`
      })
    });
    
    if (response.ok) {
      alert('Automation created successfully! Check your dashboard.');
      document.getElementById('ai-instruction').value = '';
    } else {
      const error = await response.json();
      alert('Failed: ' + (error.detail || 'Unknown error'));
    }
  } catch (error) {
    alert('Error: ' + error.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 1l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z"/></svg> Generate Automation';
  }
}
