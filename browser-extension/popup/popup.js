// Enhanced Popup Script for Smart Web Helper
// Production-ready with export/import, stats, and advanced features

const API_BASE_URL = 'https://browser-skill-bot.preview.emergentagent.com/api';

let isRecording = false;
let recordedActions = [];
let token = null;
let user = null;
let stats = {
  totalExecutions: 0,
  successfulExecutions: 0,
  failedExecutions: 0
};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadAuth();
  await loadStats();
  setupEventListeners();
  setupMessageListeners();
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

async function loadStats() {
  const result = await chrome.storage.local.get(['stats']);
  if (result.stats) {
    stats = result.stats;
    updateStatsDisplay();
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
  updateStatsDisplay();
}

function updateStatsDisplay() {
  const totalEl = document.getElementById('stat-total');
  const successEl = document.getElementById('stat-success');
  const failedEl = document.getElementById('stat-failed');
  
  if (totalEl) totalEl.textContent = stats.totalExecutions || 0;
  if (successEl) successEl.textContent = stats.successfulExecutions || 0;
  if (failedEl) failedEl.textContent = stats.failedExecutions || 0;
}

function setupEventListeners() {
  // Auth
  document.getElementById('login-btn')?.addEventListener('click', handleLogin);
  document.getElementById('register-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: API_BASE_URL.replace('/api', '/register') });
  });
  
  // Recording
  document.getElementById('start-recording-btn')?.addEventListener('click', startRecording);
  document.getElementById('stop-recording-btn')?.addEventListener('click', stopRecording);
  
  // AI Orchestrator
  document.getElementById('ai-generate-btn')?.addEventListener('click', generateAIAutomation);
  
  // Export/Import
  document.getElementById('export-recording-btn')?.addEventListener('click', exportRecording);
  document.getElementById('import-automation-btn')?.addEventListener('click', () => {
    document.getElementById('import-file-input').click();
  });
  document.getElementById('import-file-input')?.addEventListener('change', handleImportFile);
  
  // Quick Actions
  document.getElementById('open-dashboard-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: API_BASE_URL.replace('/api', '/dashboard') });
  });
  document.getElementById('open-automations-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: API_BASE_URL.replace('/api', '/automations') });
  });
  
  // Settings
  document.getElementById('settings-btn')?.addEventListener('click', () => {
    chrome.tabs.create({ url: API_BASE_URL.replace('/api', '/settings') });
  });
  
  // Logout
  document.getElementById('logout-btn')?.addEventListener('click', handleLogout);
}

function setupMessageListeners() {
  // Listen for messages from content script via background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('Popup received message:', message);
    
    if (message.action === 'ACTION_RECORDED' && message.data) {
      recordedActions.push(message.data);
      updateActionCount();
      console.log('Action recorded:', recordedActions.length);
    } else if (message.action === 'RECORDING_STOPPED') {
      // Update recorded actions from content script
      if (message.recordedActions && Array.isArray(message.recordedActions)) {
        recordedActions = message.recordedActions;
        updateActionCount();
        console.log('Recording stopped with actions:', recordedActions.length);
      }
    } else if (message.action === 'AUTOMATION_COMPLETED') {
      handleAutomationCompleted(message);
    }
    
    sendResponse({ received: true });
    return true;
  });
}

async function handleLogin() {
  const email = document.getElementById('auth-email').value;
  const password = document.getElementById('auth-password').value;
  
  if (!email || !password) {
    showToast('Please enter email and password', 'error');
    return;
  }
  
  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.textContent = 'Signing in...';
  
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    if (!response.ok) {
      const error = await response.json();
      showToast(error.detail || 'Login failed', 'error');
      return;
    }
    
    const data = await response.json();
    token = data.access_token;
    user = data.user;
    
    await chrome.storage.local.set({ token, user });
    showMainSection();
    showToast('Signed in successfully!', 'success');
  } catch (error) {
    showToast('Login failed: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign In';
  }
}

function handleLogout() {
  token = null;
  user = null;
  chrome.storage.local.remove(['token', 'user']);
  showAuthSection();
  showToast('Signed out successfully', 'success');
}

async function startRecording() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab) {
    showToast('No active tab found', 'error');
    return;
  }
  
  isRecording = true;
  recordedActions = [];
  
  const startBtn = document.getElementById('start-recording-btn');
  const stopBtn = document.getElementById('stop-recording-btn');
  const counterEl = document.getElementById('action-counter');
  const exportBtn = document.getElementById('export-recording-btn');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  
  if (startBtn) startBtn.classList.add('hidden');
  if (stopBtn) stopBtn.classList.remove('hidden');
  if (counterEl) counterEl.classList.remove('hidden');
  if (exportBtn) exportBtn.classList.add('hidden');
  if (statusDot) statusDot.classList.add('recording');
  if (statusText) statusText.textContent = 'Recording...';
  
  updateActionCount();
  
  // Send message to content script
  try {
    await chrome.tabs.sendMessage(tab.id, { action: 'START_RECORDING' });
    showToast('Recording started! Interact with the page.', 'success');
  } catch (error) {
    console.error('Failed to start recording:', error);
    showToast('Failed to start recording. Try refreshing the page.', 'error');
    // Reset UI on error
    if (startBtn) startBtn.classList.remove('hidden');
    if (stopBtn) stopBtn.classList.add('hidden');
    isRecording = false;
  }
}

async function stopRecording() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  isRecording = false;
  
  const startBtn = document.getElementById('start-recording-btn');
  const stopBtn = document.getElementById('stop-recording-btn');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  const exportBtn = document.getElementById('export-recording-btn');
  
  if (startBtn) startBtn.classList.remove('hidden');
  if (stopBtn) stopBtn.classList.add('hidden');
  if (statusDot) statusDot.classList.remove('recording');
  if (statusText) statusText.textContent = 'Ready';
  
  if (recordedActions.length > 0 && exportBtn) {
    exportBtn.classList.remove('hidden');
  }
  
  // Send message to content script
  if (tab) {
    try {
      await chrome.tabs.sendMessage(tab.id, { action: 'STOP_RECORDING' });
    } catch (error) {
      console.log('Content script not responding:', error);
    }
  }
  
  if (recordedActions.length === 0) {
    showToast('No actions recorded. Try clicking or typing on the page.', 'warning');
    return;
  }
  
  showToast(`Recording stopped. ${recordedActions.length} actions captured.`, 'success');
  
  // Ask to save after a short delay
  setTimeout(async () => {
    const save = confirm(`Recorded ${recordedActions.length} actions. Save this recording?`);
    if (save) {
      await saveRecording(tab);
    }
  }, 300);
}

function updateActionCount() {
  const countEl = document.getElementById('action-count');
  if (countEl) {
    countEl.textContent = recordedActions.length;
  }
}

async function saveRecording(tab) {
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
          timestamp: new Date().toISOString(),
          actionCount: recordedActions.length
        }
      })
    });
    
    if (response.ok) {
      showToast('Recording saved successfully!', 'success');
      recordedActions = [];
      document.getElementById('action-counter').classList.add('hidden');
      document.getElementById('export-recording-btn').classList.add('hidden');
    } else {
      const error = await response.json();
      showToast('Failed to save: ' + (error.detail || 'Unknown error'), 'error');
    }
  } catch (error) {
    showToast('Error: ' + error.message, 'error');
  }
}

async function generateAIAutomation() {
  const instruction = document.getElementById('ai-instruction').value;
  
  if (!instruction.trim()) {
    showToast('Please describe what you want to automate', 'warning');
    return;
  }
  
  const btn = document.getElementById('ai-generate-btn');
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<svg width=\"16\" height=\"16\" class=\"spin\" fill=\"currentColor\" viewBox=\"0 0 16 16\"><circle cx=\"8\" cy=\"8\" r=\"6\" stroke=\"currentColor\" fill=\"none\" stroke-width=\"2\"/></svg> Generating...';
  
  try {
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
      showToast('Automation created successfully!', 'success');
      document.getElementById('ai-instruction').value = '';
      
      // Ask if user wants to run it
      setTimeout(() => {
        const runNow = confirm('Automation created! Would you like to run it now?');
        if (runNow) {
          chrome.tabs.create({ url: API_BASE_URL.replace('/api', '/automations') });
        }
      }, 500);
    } else {
      const error = await response.json();
      showToast('Failed: ' + (error.detail || 'Unknown error'), 'error');
    }
  } catch (error) {
    showToast('Error: ' + error.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}

async function exportRecording() {
  if (recordedActions.length === 0) {
    showToast('No actions to export', 'warning');
    return;
  }
  
  const exportData = {
    name: 'Exported Recording',
    description: 'Exported from Smart Web Helper',
    steps: recordedActions.map(action => ({
      type: action.type,
      selector: action.selector,
      selectorType: action.selectorType,
      value: action.value,
      element: action.element
    })),
    version: '1.0',
    exportedAt: new Date().toISOString()
  };
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `automation-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  
  showToast('Recording exported successfully!', 'success');
}

async function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  try {
    const text = await file.text();
    const automation = JSON.parse(text);
    
    // Validate structure
    if (!automation.steps || !Array.isArray(automation.steps)) {
      throw new Error('Invalid automation format');
    }
    
    // Save to backend
    const response = await fetch(`${API_BASE_URL}/automations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: automation.name || 'Imported Automation',
        description: automation.description || 'Imported from file',
        steps: automation.steps,
        metadata: {
          imported: true,
          originalVersion: automation.version,
          importedAt: new Date().toISOString()
        }
      })
    });
    
    if (response.ok) {
      showToast('Automation imported successfully!', 'success');
      event.target.value = ''; // Reset file input
    } else {
      throw new Error('Failed to save imported automation');
    }
  } catch (error) {
    showToast('Import failed: ' + error.message, 'error');
  }
}

function handleAutomationCompleted(message) {
  if (message.success) {
    showToast('Automation completed successfully!', 'success');
    stats.successfulExecutions++;
  } else {
    showToast('Automation failed: ' + message.error, 'error');
    stats.failedExecutions++;
  }
  
  stats.totalExecutions++;
  chrome.storage.local.set({ stats });
  updateStatsDisplay();
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  
  toast.textContent = message;
  toast.className = 'toast show';
  
  // Add color based on type
  if (type === 'success') {
    toast.style.background = '#10b981';
  } else if (type === 'error') {
    toast.style.background = '#ef4444';
  } else if (type === 'warning') {
    toast.style.background = '#f59e0b';
  } else {
    toast.style.background = '#1e293b';
  }
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

console.log('🚀 Smart Web Helper popup loaded (Enhanced)');
