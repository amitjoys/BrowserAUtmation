// Content script for Smart Web Helper

let isRecording = false;
let recordedActions = [];

// Listen for messages from popup/background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'START_RECORDING') {
    startRecording();
  } else if (message.action === 'STOP_RECORDING') {
    stopRecording();
  } else if (message.action === 'EXECUTE_STEP') {
    executeStep(message.step);
  }
  return true;
});

function startRecording() {
  isRecording = true;
  recordedActions = [];
  
  // Show recording indicator
  showRecordingIndicator();
  
  // Attach event listeners
  document.addEventListener('click', recordClick, true);
  document.addEventListener('input', recordInput, true);
  document.addEventListener('change', recordChange, true);
  
  console.log('Recording started');
}

function stopRecording() {
  isRecording = false;
  
  // Remove event listeners
  document.removeEventListener('click', recordClick, true);
  document.removeEventListener('input', recordInput, true);
  document.removeEventListener('change', recordChange, true);
  
  // Hide recording indicator
  hideRecordingIndicator();
  
  console.log('Recording stopped', recordedActions);
}

function recordClick(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const selector = getElementSelector(element);
  
  const action = {
    action: 'click',
    selector: selector,
    description: `Click on ${element.tagName.toLowerCase()}${element.textContent ? ': ' + element.textContent.substring(0, 30) : ''}`,
    timestamp: Date.now(),
    value: null
  };
  
  recordedActions.push(action);
  chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action });
}

function recordInput(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const selector = getElementSelector(element);
  
  // Debounce input events
  clearTimeout(element._inputTimeout);
  element._inputTimeout = setTimeout(() => {
    const action = {
      action: 'type',
      selector: selector,
      description: `Type into ${element.getAttribute('placeholder') || element.name || 'input'}`,
      timestamp: Date.now(),
      value: element.value
    };
    
    recordedActions.push(action);
    chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action });
  }, 500);
}

function recordChange(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const selector = getElementSelector(element);
  
  const action = {
    action: 'change',
    selector: selector,
    description: `Change ${element.tagName.toLowerCase()}`,
    timestamp: Date.now(),
    value: element.value
  };
  
  recordedActions.push(action);
  chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action });
}

function getElementSelector(element) {
  // Try to get a reliable selector
  if (element.id) {
    return `#${element.id}`;
  }
  
  if (element.getAttribute('data-testid')) {
    return `[data-testid="${element.getAttribute('data-testid')}"]`;
  }
  
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.split(' ').filter(c => c && !c.match(/^\d/));
    if (classes.length > 0) {
      return `${element.tagName.toLowerCase()}.${classes.join('.')}`;
    }
  }
  
  // Fallback to nth-child selector
  const parent = element.parentElement;
  if (parent) {
    const siblings = Array.from(parent.children);
    const index = siblings.indexOf(element) + 1;
    return `${getElementSelector(parent)} > ${element.tagName.toLowerCase()}:nth-child(${index})`;
  }
  
  return element.tagName.toLowerCase();
}

async function executeStep(step) {
  try {
    const element = document.querySelector(step.selector);
    
    if (!element) {
      console.error('Element not found:', step.selector);
      return;
    }
    
    switch (step.action) {
      case 'click':
        element.click();
        break;
      case 'type':
        element.value = step.value || '';
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        break;
      case 'change':
        element.value = step.value || '';
        element.dispatchEvent(new Event('change', { bubbles: true }));
        break;
      case 'scroll':
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
      case 'wait':
        await new Promise(resolve => setTimeout(resolve, step.value || 1000));
        break;
      case 'navigate':
        if (step.value) {
          window.location.href = step.value;
        }
        break;
      default:
        console.warn('Unknown action:', step.action);
    }
    
    console.log('Step executed:', step);
  } catch (error) {
    console.error('Step execution failed:', error);
  }
}

function showRecordingIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'swh-recording-indicator';
  indicator.innerHTML = `
    <style>
      #swh-recording-indicator {
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #ef4444 0%, #f87171 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        z-index: 999999;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 8px;
        animation: swh-pulse 2s infinite;
      }
      
      @keyframes swh-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
      }
      
      #swh-recording-indicator::before {
        content: '';
        width: 10px;
        height: 10px;
        background: white;
        border-radius: 50%;
        animation: swh-blink 1s infinite;
      }
      
      @keyframes swh-blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
      }
    </style>
    <span>Recording...</span>
  `;
  document.body.appendChild(indicator);
}

function hideRecordingIndicator() {
  const indicator = document.getElementById('swh-recording-indicator');
  if (indicator) {
    indicator.remove();
  }
}
