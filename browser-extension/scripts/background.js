// Enhanced Background Service Worker for Smart Web Helper
// Production-ready with analytics, error handling, and advanced features

const API_BASE_URL = 'https://syncai-browser.preview.emergentagent.com/api';

let executionStats = {
  totalExecutions: 0,
  successfulExecutions: 0,
  failedExecutions: 0,
  lastExecution: null
};

// Extension installation/update handler
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Smart Web Helper extension installed/updated');
  
  if (details.reason === 'install') {
    // First time installation
    chrome.tabs.create({ 
      url: 'https://syncai-browser.preview.emergentagent.com/extension' 
    });
  }
  
  // Initialize storage
  chrome.storage.local.get(['stats'], (result) => {
    if (!result.stats) {
      chrome.storage.local.set({ 
        stats: executionStats,
        settings: {
          enableAnalytics: true,
          enableNotifications: true,
          defaultTimeout: 10000,
          defaultRetries: 3
        }
      });
    }
  });
  
  // Setup context menus
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'smart-web-helper',
      title: 'Smart Web Helper',
      contexts: ['all']
    });

    chrome.contextMenus.create({
      id: 'start-recording',
      parentId: 'smart-web-helper',
      title: 'Start Recording',
      contexts: ['all']
    });

    chrome.contextMenus.create({
      id: 'extract-data',
      parentId: 'smart-web-helper',
      title: 'Extract Page Data',
      contexts: ['all']
    });

    chrome.contextMenus.create({
      id: 'open-dashboard',
      parentId: 'smart-web-helper',
      title: 'Open Dashboard',
      contexts: ['all']
    });
  });
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message.action);
  
  switch (message.action) {
    case 'EXECUTE_AUTOMATION':
      executeAutomationInTab(message.automation, sender.tab?.id || message.tabId)
        .then(result => sendResponse({ success: true, result }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    
    case 'ACTION_RECORDED':
      // Forward to popup if open
      forwardToPopup(message);
      break;
    
    case 'AUTOMATION_COMPLETED':
      handleAutomationCompleted(message);
      sendResponse({ success: true });
      break;
    
    case 'DATA_EXTRACTED':
      handleDataExtracted(message);
      sendResponse({ success: true });
      break;
    
    case 'GET_STATS':
      chrome.storage.local.get(['stats'], (result) => {
        sendResponse({ success: true, stats: result.stats || executionStats });
      });
      return true;
    
    case 'EXPORT_AUTOMATION':
      exportAutomation(message.automation)
        .then(data => sendResponse({ success: true, data }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
    
    case 'IMPORT_AUTOMATION':
      importAutomation(message.data)
        .then(automation => sendResponse({ success: true, automation }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
  }
  
  return true;
});

// Execute automation in a specific tab
async function executeAutomationInTab(automation, tabId) {
  try {
    // Navigate to the automation's URL if specified
    if (automation.startUrl) {
      await chrome.tabs.update(tabId, { url: automation.startUrl });
      await waitForPageLoad(tabId);
    }
    
    // Send automation to content script
    const result = await chrome.tabs.sendMessage(tabId, {
      action: 'EXECUTE_AUTOMATION',
      automation: automation
    });
    
    executionStats.totalExecutions++;
    executionStats.lastExecution = Date.now();
    
    return result;
  } catch (error) {
    console.error('Automation execution failed:', error);
    throw error;
  }
}

function waitForPageLoad(tabId, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    
    const checkComplete = () => {
      chrome.tabs.get(tabId, (tab) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        
        if (tab.status === 'complete') {
          resolve();
        } else if (Date.now() - startTime > timeout) {
          reject(new Error('Page load timeout'));
        } else {
          setTimeout(checkComplete, 100);
        }
      });
    };
    
    checkComplete();
  });
}

function handleAutomationCompleted(message) {
  if (message.success) {
    executionStats.successfulExecutions++;
    showNotification('Automation Completed', 'Your automation finished successfully!', 'success');
  } else {
    executionStats.failedExecutions++;
    showNotification('Automation Failed', message.error || 'Unknown error occurred', 'error');
  }
  
  // Save stats
  chrome.storage.local.set({ stats: executionStats });
  
  // Send to analytics (if enabled)
  sendAnalytics('automation_completed', {
    success: message.success,
    steps: message.state?.currentStep || 0,
    errors: message.state?.errors?.length || 0
  });
}

function handleDataExtracted(message) {
  console.log('Data extracted:', message);
  
  // Store extracted data temporarily
  chrome.storage.local.get(['extractedData'], (result) => {
    const data = result.extractedData || [];
    data.push({
      variable: message.variable,
      value: message.value,
      timestamp: Date.now()
    });
    
    // Keep only last 100 extractions
    if (data.length > 100) data.shift();
    
    chrome.storage.local.set({ extractedData: data });
  });
}

function showNotification(title, message, type = 'info') {
  chrome.storage.local.get(['settings'], (result) => {
    if (result.settings?.enableNotifications !== false) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: '../icons/icon128.png',
        title: title,
        message: message,
        priority: type === 'error' ? 2 : 1
      });
    }
  });
}

function forwardToPopup(message) {
  // Try to send to popup if it's open
  chrome.runtime.sendMessage(message).catch(() => {
    // Popup not open, ignore
  });
}

async function sendAnalytics(event, data) {
  chrome.storage.local.get(['settings', 'token'], async (result) => {
    if (result.settings?.enableAnalytics !== false && result.token) {
      try {
        await fetch(`${API_BASE_URL}/analytics`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${result.token}`
          },
          body: JSON.stringify({
            event,
            data,
            timestamp: Date.now(),
            browser: navigator.userAgent
          })
        });
      } catch (e) {
        // Silent fail for analytics
        console.log('Analytics failed:', e);
      }
    }
  });
}

// Export automation to JSON
async function exportAutomation(automation) {
  const exportData = {
    name: automation.name,
    description: automation.description,
    steps: automation.steps,
    startUrl: automation.startUrl,
    version: '1.0',
    exportedAt: new Date().toISOString(),
    exportedBy: 'Smart Web Helper'
  };
  
  return JSON.stringify(exportData, null, 2);
}

// Import automation from JSON
async function importAutomation(jsonData) {
  try {
    const automation = JSON.parse(jsonData);
    
    // Validate automation structure
    if (!automation.name || !automation.steps || !Array.isArray(automation.steps)) {
      throw new Error('Invalid automation format');
    }
    
    return automation;
  } catch (e) {
    throw new Error('Failed to parse automation: ' + e.message);
  }
}

// Context menu setup - must be in onInstalled for Manifest V3
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'smart-web-helper',
      title: 'Smart Web Helper',
      contexts: ['all']
    });

    chrome.contextMenus.create({
      id: 'start-recording',
      parentId: 'smart-web-helper',
      title: 'Start Recording',
      contexts: ['all']
    });

    chrome.contextMenus.create({
      id: 'extract-data',
      parentId: 'smart-web-helper',
      title: 'Extract Page Data',
      contexts: ['all']
    });

    chrome.contextMenus.create({
      id: 'open-dashboard',
      parentId: 'smart-web-helper',
      title: 'Open Dashboard',
      contexts: ['all']
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  switch (info.menuItemId) {
    case 'start-recording':
      chrome.tabs.sendMessage(tab.id, { action: 'START_RECORDING' });
      break;
    
    case 'extract-data':
      chrome.tabs.sendMessage(tab.id, { action: 'GET_PAGE_INFO' }, (response) => {
        if (response && response.success) {
          console.log('Page info:', response.info);
          showNotification('Data Extracted', `Found ${response.info.interactiveElements.length} interactive elements`);
        }
      });
      break;
    
    case 'open-dashboard':
      chrome.tabs.create({ 
        url: 'https://syncai-browser.preview.emergentagent.com/dashboard' 
      });
      break;
  }
});

// Keyboard shortcuts
chrome.commands.onCommand.addListener((command) => {
  switch (command) {
    case 'start-recording':
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'START_RECORDING' });
        }
      });
      break;
    
    case 'stop-recording':
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'STOP_RECORDING' });
        }
      });
      break;
  }
});

// Periodic cleanup of old data
setInterval(() => {
  chrome.storage.local.get(['extractedData'], (result) => {
    if (result.extractedData && result.extractedData.length > 0) {
      // Remove data older than 7 days
      const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      const filtered = result.extractedData.filter(item => item.timestamp > weekAgo);
      chrome.storage.local.set({ extractedData: filtered });
    }
  });
}, 24 * 60 * 60 * 1000); // Run daily

console.log('🚀 Smart Web Helper background service worker loaded (Enhanced)');