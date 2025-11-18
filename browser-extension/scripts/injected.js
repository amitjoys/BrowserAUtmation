// Injected script for Smart Web Helper
// This script runs in the context of the web page (not isolated)
// Use for advanced DOM manipulation and accessing page variables

(function() {
  'use strict';
  
  // Create a namespace to avoid conflicts
  window.SmartWebHelper = window.SmartWebHelper || {};
  
  // Utility to safely get element properties
  window.SmartWebHelper.getElementInfo = function(element) {
    if (!element) return null;
    
    return {
      tagName: element.tagName,
      id: element.id,
      className: element.className,
      textContent: element.textContent?.substring(0, 100),
      attributes: Array.from(element.attributes).reduce((acc, attr) => {
        acc[attr.name] = attr.value;
        return acc;
      }, {}),
      boundingRect: element.getBoundingClientRect(),
      isVisible: isElementVisible(element)
    };
  };
  
  // Check if element is visible
  function isElementVisible(element) {
    if (!element) return false;
    
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           element.offsetWidth > 0 &&
           element.offsetHeight > 0;
  }
  
  // Wait for element to appear
  window.SmartWebHelper.waitForElement = function(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }
      
      const observer = new MutationObserver((mutations, obs) => {
        const element = document.querySelector(selector);
        if (element) {
          obs.disconnect();
          resolve(element);
        }
      });
      
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
      
      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Timeout waiting for element: ${selector}`));
      }, timeout);
    });
  };
  
  // Smart click that handles various scenarios
  window.SmartWebHelper.smartClick = function(element) {
    if (!element) return false;
    
    // Try different click methods
    try {
      element.click();
      return true;
    } catch (e) {
      try {
        element.dispatchEvent(new MouseEvent('click', {
          view: window,
          bubbles: true,
          cancelable: true
        }));
        return true;
      } catch (e2) {
        console.error('Click failed:', e2);
        return false;
      }
    }
  };
  
  // Get all interactive elements on the page
  window.SmartWebHelper.getInteractiveElements = function() {
    const selector = 'button, a, input, select, textarea, [role="button"], [onclick]';
    return Array.from(document.querySelectorAll(selector))
      .filter(el => isElementVisible(el))
      .map(el => ({
        selector: generateSelector(el),
        type: el.tagName.toLowerCase(),
        text: el.textContent?.trim().substring(0, 50),
        attributes: {
          id: el.id,
          class: el.className,
          role: el.getAttribute('role'),
          type: el.type
        }
      }));
  };
  
  // Generate a unique selector for an element
  function generateSelector(element) {
    if (element.id) return `#${element.id}`;
    
    let path = [];
    while (element.parentElement) {
      let selector = element.tagName.toLowerCase();
      
      if (element.className && typeof element.className === 'string') {
        const classes = element.className.split(' ')
          .filter(c => c && !c.match(/^\d/))
          .slice(0, 2)
          .join('.');
        if (classes) selector += `.${classes}`;
      }
      
      const siblings = Array.from(element.parentElement.children);
      const index = siblings.indexOf(element);
      if (siblings.length > 1) {
        selector += `:nth-child(${index + 1})`;
      }
      
      path.unshift(selector);
      
      if (path.length >= 3) break;
      element = element.parentElement;
    }
    
    return path.join(' > ');
  }
  
  // Signal that the script is loaded
  window.SmartWebHelper.ready = true;
  console.log('Smart Web Helper injected script loaded');
  
})();
