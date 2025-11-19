# Smart Web Helper - Troubleshooting Guide

## Fixed Issues in Latest Version ✅

### 1. ✅ Service Worker Registration Error (Code 15)
**Issue**: Extension failed to load with "Service worker registration failed. Status code: 15"

**Fix Applied**: 
- Moved `contextMenus.create()` calls inside `chrome.runtime.onInstalled` listener
- Fixed duplicate onInstalled listeners
- All context menus now initialize properly on extension install

### 2. ✅ Context Menu Error
**Issue**: "Uncaught TypeError: Cannot read properties of undefined (reading 'create')"

**Fix Applied**:
- Context menus now created in proper lifecycle event
- Added error handling for menu creation
- Removed duplicate menu creation attempts

### 3. ✅ Recording Button Not Showing
**Issue**: Stop recording button not appearing after clicking start

**Fix Applied**:
- Enhanced button state management with null checks
- Proper show/hide logic for start/stop buttons
- Added error handling for content script communication

### 4. ✅ Recordings Not Saving
**Issue**: Recorded actions not being captured or saved

**Fix Applied**:
- Fixed message passing between content script and popup
- Added console logging for debugging
- Enhanced error handling with user feedback
- Improved action recording with proper event listeners

## How to Install the Fixed Version

### Step 1: Remove Old Extension
1. Go to `chrome://extensions`
2. Find "Smart Web Helper"
3. Click "Remove"
4. Confirm removal

### Step 2: Download Latest Version
1. Visit: https://browser-skill-bot.preview.emergentagent.com/extension
2. Click "Download Extension"
3. Extract the ZIP file to a permanent location
   - ⚠️ **Important**: Don't use Downloads folder - use a permanent location like `Documents/ChromeExtensions/`

### Step 3: Install Fresh Copy
1. Go to `chrome://extensions`
2. Enable "Developer mode" (top-right toggle)
3. Click "Load unpacked"
4. Select the extracted `browser-extension` folder
5. Extension should load without errors

### Step 4: Verify Installation
You should see:
- ✅ Extension icon in toolbar
- ✅ No errors in extension details
- ✅ Green checkmark on extension card

## Testing Recording Feature

### Test Steps:
1. **Open Extension**: Click the extension icon in your toolbar
2. **Sign In**: Use your credentials (or admin@smartwebhelper.com / admin123 for testing)
3. **Navigate**: Go to any website (e.g., google.com)
4. **Start Recording**: Click "Start Recording" button
   - Should see: Button changes to "Stop Recording"
   - Should see: Red recording indicator appears on page
   - Should see: Action counter appears showing "0 actions"
5. **Perform Actions**: 
   - Click on elements
   - Type in input fields
   - Submit forms
   - You should see the action counter increment
6. **Stop Recording**: Click "Stop Recording" button
   - Should see: Prompt asking to save recording
   - Should see: Toast notification with action count
7. **Save**: Enter a name and save
   - Should see: "Recording saved successfully!" message

## Common Issues & Solutions

### Issue: "No active tab found"
**Solution**: Make sure you're on a regular webpage (not chrome:// URLs or extension pages)

### Issue: "Failed to start recording. Try refreshing the page."
**Solutions**:
1. Refresh the webpage you want to record on
2. Close and reopen the extension popup
3. Try on a different website first to test

### Issue: Actions not being counted
**Solutions**:
1. Check if the red recording indicator is visible on the page
2. Open browser console (F12) and check for errors
3. Make sure you're clicking/typing on the actual page content, not browser UI
4. Try refreshing the page and starting recording again

### Issue: "Content script not responding"
**Solutions**:
1. The page needs to be refreshed after installing the extension
2. Some websites block extensions - try a different site
3. Check if the website has a Content Security Policy (CSP) that blocks scripts

### Issue: Recording saves but shows 0 actions
**Solutions**:
1. Actions might not have been captured - check the console for errors
2. Make sure to wait a moment between starting recording and performing actions
3. The content script might not have loaded - refresh the page

## Debugging Tips

### Enable Developer Console
1. Right-click on extension icon → "Inspect popup"
2. This opens DevTools for the popup
3. Check Console tab for errors

### Check Background Service Worker
1. Go to `chrome://extensions`
2. Find Smart Web Helper
3. Click "service worker" link
4. Check console for background script errors

### Check Content Script on Page
1. Open a webpage
2. Press F12 to open DevTools
3. Go to Console tab
4. Look for messages starting with "🚀 Smart Web Helper" or "🎥 Recording"

### Expected Console Messages

**When extension loads:**
```
🚀 Smart Web Helper content script loaded (Enhanced)
```

**When recording starts:**
```
🎥 Recording started
```

**When actions are recorded:**
```
Click recorded: {type: 'click', selector: '...', ...}
Input recorded: {type: 'type', selector: '...', ...}
```

## Getting Help

### Extension Not Loading At All?
1. Check for syntax errors:
   - Go to `chrome://extensions`
   - Look for error messages in the extension card
   - Click "Errors" button if present

2. Check manifest.json:
   - Make sure all referenced files exist
   - Verify icons are present in icons/ folder

3. Verify file structure:
   ```
   browser-extension/
   ├── manifest.json
   ├── icons/
   │   ├── icon16.png
   │   ├── icon48.png
   │   └── icon128.png
   ├── popup/
   │   ├── popup.html
   │   ├── popup.js
   │   └── popup.css
   └── scripts/
       ├── background.js
       ├── content.js
       └── injected.js
   ```

### Still Having Issues?

**Collect Debug Info:**
1. Extension version (check manifest.json version field)
2. Browser version (chrome://version)
3. Error messages from all consoles (popup, background, page)
4. Steps to reproduce the issue
5. Screenshots of the problem

**Contact Support:**
- Email: support@smartwebhelper.com
- Include debug info above
- Describe what you were trying to do

## Performance Tips

### For Best Recording Results:
1. **Wait for page load**: Let pages fully load before starting recording
2. **One action at a time**: Perform actions slowly and deliberately
3. **Avoid rapid clicks**: Wait a moment between actions
4. **Use stable websites**: Some dynamic sites may have issues
5. **Test on simple pages first**: Start with simple forms, then move to complex sites

### Websites Known to Work Well:
- ✅ Google (search, forms)
- ✅ GitHub
- ✅ LinkedIn
- ✅ Twitter
- ✅ Most static websites
- ✅ Form-based websites

### Websites That May Have Issues:
- ⚠️ Sites with heavy JavaScript frameworks (may require page refresh)
- ⚠️ Sites with strict CSP policies
- ⚠️ Single Page Apps (SPAs) with virtual scrolling
- ⚠️ Sites that heavily use Shadow DOM

## Advanced Troubleshooting

### Clear Extension Data
If nothing else works:
1. Go to `chrome://extensions`
2. Find Smart Web Helper
3. Click "Details"
4. Scroll down to "Site access"
5. Click "Clear data" or "Reset permissions"
6. Reload the extension

### Reinstall from Scratch
1. Export any important automations first (if accessible)
2. Remove extension completely
3. Clear browser cache
4. Restart browser
5. Download fresh copy
6. Install to a NEW folder location
7. Test on a simple website

## Version Info

**Current Version**: 1.0.0 (Enhanced)
**Last Updated**: 2024-11-18
**Manifest**: V3
**Minimum Chrome Version**: 88+

## Changelog

### Version 1.0.0 (Enhanced) - 2024-11-18
- ✅ Fixed service worker registration error
- ✅ Fixed context menu creation
- ✅ Enhanced recording button state management
- ✅ Improved message passing between scripts
- ✅ Added comprehensive error handling
- ✅ Added console logging for debugging
- ✅ Enhanced user feedback with toast notifications
- ✅ Improved action recording reliability

---

**Need immediate help?** Check the browser console for real-time error messages and logs.
