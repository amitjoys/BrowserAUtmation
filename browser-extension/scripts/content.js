// Enhanced Content Script for Smart Web Helper
// Production-ready with advanced features

let isRecording = false;
let recordedActions = [];
let executionState = {
  running: false,
  currentStep: 0,
  variables: {},
  screenshots: []
};

// Enhanced element selector generation with multiple strategies
class SmartSelector {
  static generate(element) {
    const strategies = [
      this.byId,
      this.byDataTestId,
      this.byAriaLabel,
      this.byName,
      this.byUniqueClass,
      this.byXPath,
      this.byCssPath
    ];

    for (const strategy of strategies) {
      const selector = strategy(element);
      if (selector && this.isUniqueSelector(selector)) {
        return { selector, type: strategy.name };
      }
    }

    return { selector: this.byCssPath(element), type: 'cssPath' };
  }

  static byId(element) {
    return element.id ? `#${element.id}` : null;
  }

  static byDataTestId(element) {
    const testId = element.getAttribute('data-testid') || element.getAttribute('data-test');
    return testId ? `[data-testid="${testId}"]` : null;
  }

  static byAriaLabel(element) {
    const label = element.getAttribute('aria-label');
    return label ? `[aria-label="${label}"]` : null;
  }

  static byName(element) {
    return element.name ? `[name="${element.name}"]` : null;
  }

  static byUniqueClass(element) {
    if (!element.className || typeof element.className !== 'string') return null;
    
    const classes = element.className.split(' ').filter(c => c && !c.match(/^\d/));
    if (classes.length === 0) return null;

    // Try combinations of classes
    for (let i = classes.length; i > 0; i--) {
      const selector = `${element.tagName.toLowerCase()}.${classes.slice(0, i).join('.')}`;
      if (document.querySelectorAll(selector).length === 1) {
        return selector;
      }
    }
    return null;
  }

  static byXPath(element) {
    const getElementIdx = (el) => {
      let count = 1;
      for (let sib = el.previousSibling; sib; sib = sib.previousSibling) {
        if (sib.nodeType === 1 && sib.tagName === el.tagName) count++;
      }
      return count;
    };

    const segments = [];
    let currentElement = element;

    while (currentElement && currentElement.nodeType === 1) {
      let index = getElementIdx(currentElement);
      let tagName = currentElement.tagName.toLowerCase();
      let segment = `${tagName}[${index}]`;
      
      if (currentElement.id) {
        segment = `${tagName}[@id='${currentElement.id}']`;
        segments.unshift(segment);
        break;
      }
      
      segments.unshift(segment);
      currentElement = currentElement.parentNode;
      
      if (segments.length > 5) break;
    }

    return `//${segments.join('/')}`;
  }

  static byCssPath(element) {
    const path = [];
    let current = element;

    while (current && current.nodeType === 1) {
      let selector = current.tagName.toLowerCase();
      
      if (current.id) {
        selector += `#${current.id}`;
        path.unshift(selector);
        break;
      }

      const siblings = Array.from(current.parentElement?.children || []);
      const sameTag = siblings.filter(s => s.tagName === current.tagName);
      
      if (sameTag.length > 1) {
        const index = sameTag.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }

      path.unshift(selector);
      current = current.parentElement;
      
      if (path.length > 4) break;
    }

    return path.join(' > ');
  }

  static isUniqueSelector(selector) {
    try {
      const elements = document.querySelectorAll(selector);
      return elements.length === 1;
    } catch (e) {
      return false;
    }
  }
}

// Smart element finder with multiple strategies
class SmartElementFinder {
  static async find(selectorInfo, options = {}) {
    const { timeout = 10000, retries = 3, waitVisible = true } = options;
    
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const element = await this.waitForElement(selectorInfo.selector, timeout);
        
        if (waitVisible) {
          await this.waitForVisible(element, timeout);
        }
        
        return element;
      } catch (e) {
        if (attempt === retries - 1) throw e;
        await this.sleep(1000 * (attempt + 1)); // Exponential backoff
      }
    }
  }

  static waitForElement(selector, timeout) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector);
        if (element) {
          observer.disconnect();
          resolve(element);
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true
      });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Element not found: ${selector}`));
      }, timeout);
    });
  }

  static waitForVisible(element, timeout) {
    return new Promise((resolve, reject) => {
      if (this.isVisible(element)) {
        resolve(element);
        return;
      }

      const observer = new MutationObserver(() => {
        if (this.isVisible(element)) {
          observer.disconnect();
          resolve(element);
        }
      });

      observer.observe(element, {
        attributes: true,
        attributeFilter: ['style', 'class']
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error('Element not visible'));
      }, timeout);
    });
  }

  static isVisible(element) {
    if (!element) return false;
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           element.offsetWidth > 0 &&
           element.offsetHeight > 0;
  }

  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Screenshot utility
class ScreenshotCapture {
  static async capture(description = '') {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      
      // Note: Full page screenshot requires browser API
      return {
        timestamp: Date.now(),
        description,
        width: window.innerWidth,
        height: window.innerHeight,
        url: window.location.href
      };
    } catch (e) {
      console.error('Screenshot failed:', e);
      return null;
    }
  }
}

// Listen for messages from popup/background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'START_RECORDING') {
    startRecording();
    sendResponse({ success: true });
  } else if (message.action === 'STOP_RECORDING') {
    stopRecording();
    sendResponse({ success: true });
  } else if (message.action === 'EXECUTE_AUTOMATION') {
    executeAutomation(message.automation);
    sendResponse({ success: true });
  } else if (message.action === 'EXTRACT_DATA') {
    const data = extractData(message.selectors);
    sendResponse({ success: true, data });
  } else if (message.action === 'GET_PAGE_INFO') {
    sendResponse({
      success: true,
      info: {
        url: window.location.href,
        title: document.title,
        interactiveElements: getInteractiveElements()
      }
    });
  }
  return true;
});

function startRecording() {
  isRecording = true;
  recordedActions = [];
  
  showRecordingIndicator();
  
  // Attach event listeners with capture phase
  document.addEventListener('click', recordClick, true);
  document.addEventListener('input', recordInput, true);
  document.addEventListener('change', recordChange, true);
  document.addEventListener('submit', recordSubmit, true);
  document.addEventListener('keydown', recordKeyPress, true);
  
  console.log('🎥 Recording started');
}

function stopRecording() {
  isRecording = false;
  
  document.removeEventListener('click', recordClick, true);
  document.removeEventListener('input', recordInput, true);
  document.removeEventListener('change', recordChange, true);
  document.removeEventListener('submit', recordSubmit, true);
  document.removeEventListener('keydown', recordKeyPress, true);
  
  hideRecordingIndicator();
  
  console.log('⏹️ Recording stopped. Actions:', recordedActions.length);
  
  // Send recorded actions to background/popup
  chrome.runtime.sendMessage({ 
    action: 'RECORDING_STOPPED', 
    recordedActions: recordedActions,
    actionCount: recordedActions.length
  }).catch(err => {
    console.log('Failed to send recording data:', err);
  });
}

function recordClick(event) {
  if (!isRecording) return;
  
  const element = event.target;
  
  // Ignore clicks on the recording indicator
  if (element.closest('#swh-recording-indicator')) {
    return;
  }
  
  const selectorInfo = SmartSelector.generate(element);
  
  const action = {
    type: 'click',
    selector: selectorInfo.selector,
    selectorType: selectorInfo.type,
    element: {
      tagName: element.tagName,
      text: element.textContent?.substring(0, 50).trim(),
      href: element.href,
      type: element.type
    },
    timestamp: Date.now(),
    url: window.location.href
  };
  
  recordedActions.push(action);
  
  // Send to background script
  chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action }).catch(err => {
    console.log('Failed to send action to background:', err);
  });
  
  console.log('Click recorded:', action);
}

function recordInput(event) {
  if (!isRecording) return;
  
  const element = event.target;
  const selectorInfo = SmartSelector.generate(element);
  
  clearTimeout(element._inputTimeout);
  element._inputTimeout = setTimeout(() => {
    const action = {
      type: 'type',
      selector: selectorInfo.selector,
      selectorType: selectorInfo.type,
      value: element.value,
      element: {
        tagName: element.tagName,
        placeholder: element.placeholder,
        name: element.name,
        type: element.type
      },
      timestamp: Date.now(),
      url: window.location.href
    };
    
    recordedActions.push(action);
    chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action }).catch(err => {
      console.log('Failed to send action to background:', err);
    });
    console.log('Input recorded:', action);
  }, 500);
}

function recordChange(event) {
  if (!isRecording) return;
  
  const element = event.target;
  if (element.type === 'file') return; // Handle file uploads separately
  
  const selectorInfo = SmartSelector.generate(element);
  
  const action = {
    type: 'change',
    selector: selectorInfo.selector,
    selectorType: selectorInfo.type,
    value: element.value,
    element: {
      tagName: element.tagName,
      type: element.type,
      name: element.name
    },
    timestamp: Date.now(),
    url: window.location.href
  };
  
  recordedActions.push(action);
  chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action }).catch(err => {
    console.log('Failed to send action to background:', err);
  });
  console.log('Change recorded:', action);
}

function recordSubmit(event) {
  if (!isRecording) return;
  
  const form = event.target;
  const selectorInfo = SmartSelector.generate(form);
  
  const action = {
    type: 'submit',
    selector: selectorInfo.selector,
    selectorType: selectorInfo.type,
    timestamp: Date.now(),
    url: window.location.href
  };
  
  recordedActions.push(action);
  chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action });
}

function recordKeyPress(event) {
  if (!isRecording) return;
  
  // Record only special keys (Enter, Tab, Escape)
  if (!['Enter', 'Tab', 'Escape'].includes(event.key)) return;
  
  const action = {
    type: 'keypress',
    key: event.key,
    timestamp: Date.now(),
    url: window.location.href
  };
  
  recordedActions.push(action);
  chrome.runtime.sendMessage({ action: 'ACTION_RECORDED', data: action });
}

// Enhanced automation execution with error handling and retries
async function executeAutomation(automation) {
  executionState = {
    running: true,
    currentStep: 0,
    variables: {},
    screenshots: [],
    errors: []
  };
  
  showExecutionIndicator();
  
  try {
    for (let i = 0; i < automation.steps.length; i++) {
      executionState.currentStep = i;
      const step = automation.steps[i];
      
      updateExecutionIndicator(`Step ${i + 1}/${automation.steps.length}`);
      
      try {
        await executeStep(step);
        await SmartElementFinder.sleep(step.delay || 500);
      } catch (error) {
        executionState.errors.push({
          step: i,
          error: error.message,
          timestamp: Date.now()
        });
        
        // Take error screenshot
        const screenshot = await ScreenshotCapture.capture(`Error at step ${i + 1}`);
        if (screenshot) executionState.screenshots.push(screenshot);
        
        // Decide whether to continue or stop
        if (step.continueOnError !== true) {
          throw error;
        }
      }
    }
    
    chrome.runtime.sendMessage({
      action: 'AUTOMATION_COMPLETED',
      success: true,
      state: executionState
    });
    
  } catch (error) {
    chrome.runtime.sendMessage({
      action: 'AUTOMATION_COMPLETED',
      success: false,
      error: error.message,
      state: executionState
    });
  } finally {
    executionState.running = false;
    hideExecutionIndicator();
  }
}

async function executeStep(step) {
  console.log('Executing step:', step);
  
  switch (step.type) {
    case 'click':
      await executeClick(step);
      break;
    case 'type':
      await executeType(step);
      break;
    case 'change':
      await executeChange(step);
      break;
    case 'wait':
      await SmartElementFinder.sleep(step.duration || 1000);
      break;
    case 'scroll':
      await executeScroll(step);
      break;
    case 'navigate':
      window.location.href = step.url;
      break;
    case 'extract':
      await executeExtract(step);
      break;
    case 'screenshot':
      const screenshot = await ScreenshotCapture.capture(step.description);
      if (screenshot) executionState.screenshots.push(screenshot);
      break;
    case 'conditional':
      await executeConditional(step);
      break;
    default:
      console.warn('Unknown step type:', step.type);
  }
}

async function executeClick(step) {
  const element = await SmartElementFinder.find(
    { selector: step.selector },
    { timeout: step.timeout || 10000, waitVisible: true }
  );
  
  // Scroll element into view
  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  await SmartElementFinder.sleep(300);
  
  // Try multiple click methods
  try {
    element.click();
  } catch (e) {
    element.dispatchEvent(new MouseEvent('click', {
      view: window,
      bubbles: true,
      cancelable: true
    }));
  }
}

async function executeType(step) {
  const element = await SmartElementFinder.find(
    { selector: step.selector },
    { timeout: step.timeout || 10000, waitVisible: true }
  );
  
  element.focus();
  
  // Clear existing value if specified
  if (step.clearFirst) {
    element.value = '';
  }
  
  // Type with optional variable substitution
  let value = step.value;
  if (step.useVariable && executionState.variables[step.variable]) {
    value = executionState.variables[step.variable];
  }
  
  element.value = value;
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

async function executeChange(step) {
  const element = await SmartElementFinder.find(
    { selector: step.selector },
    { timeout: step.timeout || 10000, waitVisible: true }
  );
  
  element.value = step.value;
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

async function executeScroll(step) {
  if (step.selector) {
    const element = await SmartElementFinder.find(
      { selector: step.selector },
      { timeout: step.timeout || 10000 }
    );
    element.scrollIntoView({ behavior: 'smooth', block: step.position || 'center' });
  } else {
    window.scrollBy({
      top: step.y || 0,
      left: step.x || 0,
      behavior: 'smooth'
    });
  }
}

async function executeExtract(step) {
  const element = await SmartElementFinder.find(
    { selector: step.selector },
    { timeout: step.timeout || 10000 }
  );
  
  let extractedValue;
  switch (step.extract) {
    case 'text':
      extractedValue = element.textContent.trim();
      break;
    case 'value':
      extractedValue = element.value;
      break;
    case 'href':
      extractedValue = element.href;
      break;
    case 'attribute':
      extractedValue = element.getAttribute(step.attribute);
      break;
    default:
      extractedValue = element.textContent.trim();
  }
  
  if (step.saveAs) {
    executionState.variables[step.saveAs] = extractedValue;
  }
  
  chrome.runtime.sendMessage({
    action: 'DATA_EXTRACTED',
    variable: step.saveAs,
    value: extractedValue
  });
}

async function executeConditional(step) {
  let condition = false;
  
  switch (step.condition) {
    case 'elementExists':
      try {
        await SmartElementFinder.find(
          { selector: step.selector },
          { timeout: step.timeout || 3000, retries: 1 }
        );
        condition = true;
      } catch (e) {
        condition = false;
      }
      break;
    case 'elementVisible':
      try {
        const el = await SmartElementFinder.find(
          { selector: step.selector },
          { timeout: step.timeout || 3000, waitVisible: true, retries: 1 }
        );
        condition = SmartElementFinder.isVisible(el);
      } catch (e) {
        condition = false;
      }
      break;
    case 'variableEquals':
      condition = executionState.variables[step.variable] === step.value;
      break;
  }
  
  // Execute steps based on condition
  if (condition && step.thenSteps) {
    for (const thenStep of step.thenSteps) {
      await executeStep(thenStep);
    }
  } else if (!condition && step.elseSteps) {
    for (const elseStep of step.elseSteps) {
      await executeStep(elseStep);
    }
  }
}

function extractData(selectors) {
  const results = {};
  
  for (const [key, selector] of Object.entries(selectors)) {
    try {
      const elements = document.querySelectorAll(selector);
      if (elements.length === 1) {
        results[key] = elements[0].textContent.trim();
      } else if (elements.length > 1) {
        results[key] = Array.from(elements).map(el => el.textContent.trim());
      }
    } catch (e) {
      console.error(`Failed to extract ${key}:`, e);
    }
  }
  
  return results;
}

function getInteractiveElements() {
  const selector = 'a, button, input, select, textarea, [role="button"], [onclick], [tabindex]';
  const elements = document.querySelectorAll(selector);
  
  return Array.from(elements)
    .filter(el => SmartElementFinder.isVisible(el))
    .slice(0, 50) // Limit to first 50
    .map(el => ({
      selector: SmartSelector.generate(el).selector,
      type: el.tagName.toLowerCase(),
      text: el.textContent?.trim().substring(0, 50),
      attributes: {
        id: el.id,
        class: el.className,
        name: el.name,
        type: el.type,
        href: el.href
      }
    }));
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
        background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(239, 68, 68, 0.4);
        z-index: 2147483647;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: swh-pulse 2s infinite;
        user-select: none;
        pointer-events: auto;
      }
      
      @keyframes swh-pulse {
        0%, 100% { transform: scale(1); box-shadow: 0 8px 24px rgba(239, 68, 68, 0.4); }
        50% { transform: scale(1.02); box-shadow: 0 12px 32px rgba(239, 68, 68, 0.5); }
      }
      
      #swh-recording-indicator::before {
        content: '';
        width: 12px;
        height: 12px;
        background: white;
        border-radius: 50%;
        animation: swh-blink 1s infinite;
      }
      
      @keyframes swh-blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
      }
    </style>
    <span>Recording... <span id="swh-action-count">0</span> actions</span>
  `;
  document.body.appendChild(indicator);
}

function hideRecordingIndicator() {
  const indicator = document.getElementById('swh-recording-indicator');
  if (indicator) indicator.remove();
}

function showExecutionIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'swh-execution-indicator';
  indicator.innerHTML = `
    <style>
      #swh-execution-indicator {
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(59, 130, 246, 0.4);
        z-index: 2147483647;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 10px;
        user-select: none;
      }
      
      #swh-execution-indicator .spinner {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: white;
        border-radius: 50%;
        animation: swh-spin 1s linear infinite;
      }
      
      @keyframes swh-spin {
        to { transform: rotate(360deg); }
      }
    </style>
    <div class="spinner"></div>
    <span id="swh-execution-status">Executing...</span>
  `;
  document.body.appendChild(indicator);
}

function updateExecutionIndicator(status) {
  const statusEl = document.getElementById('swh-execution-status');
  if (statusEl) statusEl.textContent = status;
}

function hideExecutionIndicator() {
  const indicator = document.getElementById('swh-execution-indicator');
  if (indicator) indicator.remove();
}

// Update action count during recording
setInterval(() => {
  if (isRecording) {
    const countEl = document.getElementById('swh-action-count');
    if (countEl) countEl.textContent = recordedActions.length;
  }
}, 100);

console.log('🚀 Smart Web Helper content script loaded (Enhanced)');