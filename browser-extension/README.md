# Smart Web Helper - Browser Extension

AI-powered browser automation extension for Chrome, Firefox, and other Chromium-based browsers.

## Features

- 🎥 **Record Browser Actions**: Record your clicks, inputs, and navigation
- 🤖 **AI Orchestrator**: Describe automation in natural language
- ⚡ **Execute Automations**: Run saved automations with one click
- 🔒 **Secure**: Token-based authentication
- 🌐 **Multi-Site Support**: Works on any website

## Installation

### Chrome / Edge / Brave / Opera

1. Open your browser and navigate to extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Opera: `opera://extensions`

2. Enable "Developer mode" (toggle in top-right corner)

3. Click "Load unpacked"

4. Select the `browser-extension` directory

5. The extension icon should appear in your toolbar

### Firefox

1. Open Firefox and navigate to `about:debugging`

2. Click "This Firefox"

3. Click "Load Temporary Add-on"

4. Select the `manifest.json` file from the `browser-extension` directory

## Usage

### First Time Setup

1. Click the extension icon in your toolbar
2. Sign in with your Smart Web Helper account
3. If you don't have an account, click "Register" to create one

### Recording Actions

1. Click "Start Recording" in the extension popup
2. Perform actions on the webpage (clicks, typing, etc.)
3. Click "Stop Recording" when done
4. Give your recording a name
5. The recording is saved and can be converted to automation

### AI Orchestrator

1. Open the extension popup
2. In the AI Orchestrator section, describe what you want to automate
3. Click "Generate Automation"
4. The AI will create an automation from your description

### Running Automations

- Access your saved automations from the dashboard
- Execute them directly from the web interface
- View execution history and results

## API Configuration

The extension connects to: `https://browser-skill-bot.preview.emergentagent.com`

To change the API endpoint, edit `popup/popup.js` and update the `API_BASE_URL` constant.

## Development

### File Structure

```
browser-extension/
├── manifest.json          # Extension manifest
├── popup/
│   ├── popup.html        # Extension popup UI
│   ├── popup.css         # Popup styles
│   └── popup.js          # Popup logic
├── scripts/
│   ├── background.js     # Background service worker
│   ├── content.js        # Content script (injected into pages)
│   └── injected.js       # Injected script (if needed)
├── icons/                # Extension icons
└── README.md
```

### Testing

1. Make changes to the extension files
2. Go to extensions page and click "Reload" on Smart Web Helper
3. Test your changes

## Permissions

The extension requires the following permissions:

- `activeTab`: Access current tab for recording
- `storage`: Store authentication tokens
- `scripting`: Inject scripts for automation
- `tabs`: Manage tabs for navigation
- `<all_urls>`: Work on any website

## Security

- Authentication tokens are stored securely in browser storage
- API communication uses HTTPS
- Passwords are never stored in the extension

## Support

For issues or questions:
- Open an issue on GitHub
- Contact: support@smartwebhelper.com
- Visit: https://browser-skill-bot.preview.emergentagent.com

## License

MIT License - See LICENSE file for details
