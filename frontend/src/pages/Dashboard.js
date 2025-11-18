import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import { Bot, Activity, FileCode, Sparkles, LogOut, Settings, Key, Shield } from "lucide-react";
import Navbar from "../components/Navbar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ user, setUser }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    automations: 0,
    recordings: 0,
    executions: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [automationsRes, recordingsRes, executionsRes] = await Promise.all([
        axios.get(`${API}/automations?limit=5`),
        axios.get(`${API}/recordings?limit=5`),
        axios.get(`${API}/automations/executions/history?limit=10`)
      ]);

      setStats({
        automations: automationsRes.data.length,
        recordings: recordingsRes.data.length,
        executions: executionsRes.data.length
      });

      setRecentActivity(executionsRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <Navbar user={user} setUser={setUser} />
        <div className="flex items-center justify-center h-[calc(100vh-80px)]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Navbar user={user} setUser={setUser} />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="dashboard">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-4xl font-bold text-slate-800 mb-2">
            Welcome back, {user?.full_name}!
          </h1>
          <p className="text-slate-600">Here's what's happening with your automations</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300" data-testid="stats-automations">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Automations</CardTitle>
              <Bot className="h-5 w-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-800">{stats.automations}</div>
              <p className="text-xs text-slate-500 mt-1">Active automations</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300" data-testid="stats-recordings">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Recordings</CardTitle>
              <FileCode className="h-5 w-5 text-indigo-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-800">{stats.recordings}</div>
              <p className="text-xs text-slate-500 mt-1">Saved recordings</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300" data-testid="stats-executions">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Executions</CardTitle>
              <Activity className="h-5 w-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-800">{stats.executions}</div>
              <p className="text-xs text-slate-500 mt-1">Total executions</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Button
            data-testid="quick-action-orchestrator"
            onClick={() => navigate('/orchestrator')}
            className="h-24 bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 flex flex-col items-center justify-center space-y-2"
          >
            <Sparkles className="h-6 w-6" />
            <span>AI Orchestrator</span>
          </Button>

          <Button
            data-testid="quick-action-automations"
            onClick={() => navigate('/automations')}
            className="h-24 bg-gradient-to-br from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 flex flex-col items-center justify-center space-y-2"
          >
            <Bot className="h-6 w-6" />
            <span>Automations</span>
          </Button>

          <Button
            data-testid="quick-action-recordings"
            onClick={() => navigate('/recordings')}
            className="h-24 bg-gradient-to-br from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 flex flex-col items-center justify-center space-y-2"
          >
            <FileCode className="h-6 w-6" />
            <span>Recordings</span>
          </Button>

          <Button
            data-testid="quick-action-extension"
            onClick={() => navigate('/extension')}
            className="h-24 bg-gradient-to-br from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 flex flex-col items-center justify-center space-y-2"
          >
            <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
              <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
            </svg>
            <span>Extension</span>
          </Button>
        </div>

        {/* Additional Quick Action Row */}
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          <Button
            data-testid="quick-action-tokens"
            onClick={() => navigate('/tokens')}
            className="h-20 bg-gradient-to-br from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 flex items-center justify-center space-x-3"
          >
            <Key className="h-5 w-5" />
            <span>API Tokens</span>
          </Button>

          <a
            href="/downloads/browser-extension.zip"
            download
            className="h-20 bg-gradient-to-br from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 flex items-center justify-center space-x-3 rounded-lg text-white font-medium transition-all duration-300"
            data-testid="download-extension-shortcut"
          >
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd"/>
            </svg>
            <span>Download Extension</span>
          </a>
        </div>

        {/* Recent Activity */}
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5 text-blue-600" />
              <span>Recent Activity</span>
            </CardTitle>
            <CardDescription>Your latest automation executions</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Activity className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p>No executions yet</p>
                <p className="text-sm">Start by creating an automation or using the AI Orchestrator</p>
              </div>
            ) : (
              <div className="space-y-3" data-testid="recent-activity-list">
                {recentActivity.map((activity) => (
                  <div
                    key={activity.execution_id}
                    data-testid={`activity-${activity.execution_id}`}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-2 h-2 rounded-full ${
                        activity.status === 'completed' ? 'bg-emerald-500' :
                        activity.status === 'failed' ? 'bg-red-500' :
                        'bg-amber-500'
                      }`}></div>
                      <div>
                        <p className="font-medium text-sm text-slate-700">
                          Execution {activity.execution_id.substring(0, 8)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(activity.started_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                      activity.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                      activity.status === 'failed' ? 'bg-red-100 text-red-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {activity.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Admin Access */}
        {user?.is_admin && (
          <div className="mt-8">
            <Card className="border-2 border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-amber-900">
                  <Shield className="h-5 w-5" />
                  <span>Admin Access</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  data-testid="admin-panel-button"
                  onClick={() => navigate('/admin')}
                  className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700"
                >
                  Open Admin Panel
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
