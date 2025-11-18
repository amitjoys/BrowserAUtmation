// Background service worker for Smart Web Helper

chrome.runtime.onInstalled.addListener(() => {
  console.log('Smart Web Helper extension installed');
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'EXECUTE_AUTOMATION') {
    executeAutomation(message.automation, sender.tab.id);
  }
  return true;
});

async function executeAutomation(automation, tabId) {
  try {
    for (const step of automation.steps) {
      await chrome.tabs.sendMessage(tabId, {
        action: 'EXECUTE_STEP',
        step: step
      });
      
      // Wait between steps
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('Automation completed successfully');
  } catch (error) {
    console.error('Automation execution failed:', error);
  }
}

// Context menu for quick actions
chrome.contextMenus.create({
  id: 'smart-web-helper',
  title: 'Smart Web Helper',
  contexts: ['all']
});

chrome.contextMenus.create({
  id: 'record-action',
  parentId: 'smart-web-helper',
  title: 'Start Recording',
  contexts: ['all']
});

chrome.contextMenus.create({
  id: 'open-dashboard',
  parentId: 'smart-web-helper',
  title: 'Open Dashboard',
  contexts: ['all']
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'open-dashboard') {
    chrome.tabs.create({ 
      url: 'https://smart-web-helper.preview.emergentagent.com/dashboard' 
    });
  } else if (info.menuItemId === 'record-action') {
    chrome.tabs.sendMessage(tab.id, { action: 'START_RECORDING' });
  }
});
