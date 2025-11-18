import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { LogOut, Bot, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export default function Navbar({ user, setUser }) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    toast.success('Logged out successfully');
    navigate('/');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', testId: 'nav-dashboard' },
    { label: 'Automations', path: '/automations', testId: 'nav-automations' },
    { label: 'Recordings', path: '/recordings', testId: 'nav-recordings' },
    { label: 'AI Orchestrator', path: '/orchestrator', testId: 'nav-orchestrator' },
    { label: 'Extension', path: '/extension', testId: 'nav-extension' },
    { label: 'API Tokens', path: '/tokens', testId: 'nav-tokens' },
  ];

  if (user?.is_admin) {
    navItems.push({ label: 'Admin', path: '/admin', testId: 'nav-admin' });
  }

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-2 cursor-pointer" onClick={() => navigate('/dashboard')} data-testid="navbar-logo">
            <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Smart Web Helper
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => (
              <Button
                key={item.path}
                data-testid={item.testId}
                variant="ghost"
                onClick={() => navigate(item.path)}
                className="text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              >
                {item.label}
              </Button>
            ))}
          </div>

          {/* User Menu */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="text-sm text-slate-600" data-testid="navbar-user-email">
              {user?.email}
            </div>
            <Button
              data-testid="navbar-logout"
              variant="outline"
              onClick={handleLogout}
              className="border-slate-300 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="mobile-menu-toggle"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white" data-testid="mobile-menu">
          <div className="px-4 py-3 space-y-2">
            {navItems.map((item) => (
              <Button
                key={item.path}
                data-testid={`${item.testId}-mobile`}
                variant="ghost"
                onClick={() => {
                  navigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className="w-full justify-start text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              >
                {item.label}
              </Button>
            ))}
            <div className="pt-2 border-t border-slate-200">
              <div className="text-sm text-slate-600 mb-2 px-3">{user?.email}</div>
              <Button
                data-testid="navbar-logout-mobile"
                variant="outline"
                onClick={handleLogout}
                className="w-full justify-start border-slate-300"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
