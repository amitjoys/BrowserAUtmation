# Smart Web Helper - Production-Ready Browser Automation Platform

A comprehensive, AI-powered browser automation platform with intelligent orchestration, recording capabilities, and multi-browser extension support.

## 🚀 Key Features

- **AI Orchestrator**: Natural language to automation using Groq LLM + Exa.ai
- **Action Recording**: Record and replay browser interactions
- **Multi-Browser Extension**: Chrome, Firefox, Edge compatible
- **JWT Authentication**: Secure user management
- **Super Admin Panel**: Platform management and analytics
- **API Tokens**: MCP server and programmatic access
- **Production Ready**: SOLID principles, scalable to 10,000+ users

## 📦 Quick Start

### Admin Login
- Email: `admin@smartwebhelper.com`
- Password: `admin123`

### API Keys (Already Configured)
- Groq API: ✅ Configured
- Exa.ai: ✅ Configured

### Access Points
- Web App: `https://browser-skill-bot.preview.emergentagent.com`
- API Docs: `https://browser-skill-bot.preview.emergentagent.com/api/docs`
- Browser Extension: `/app/browser-extension`

## 🏗️ Architecture

- **Backend**: FastAPI + MongoDB + Groq + Exa.ai
- **Frontend**: React 19 + Tailwind + Shadcn/UI
- **Extension**: Manifest V3 with content scripts

## 📖 Documentation

See `/app/README.md` for complete documentation including:
- API endpoints
- Usage examples
- Database schema
- Security practices
- Scalability features

## 🔗 Quick Links

- Extension README: `/app/browser-extension/README.md`
- Super Admin Init: `python /app/backend/init_admin.py`
