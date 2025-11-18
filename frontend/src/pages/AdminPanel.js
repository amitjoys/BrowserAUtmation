import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { toast } from "sonner";
import { Shield, Users, Bot, Activity, Trash2 } from "lucide-react";
import Navbar from "../components/Navbar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AdminPanel({ user, setUser }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [automations, setAutomations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.is_admin) {
      toast.error('Admin access required');
      window.location.href = '/dashboard';
      return;
    }
    loadAdminData();
  }, [user]);

  const loadAdminData = async () => {
    try {
      const [statsRes, usersRes, automationsRes] = await Promise.all([
        axios.get(`${API}/admin/stats`),
        axios.get(`${API}/admin/users?limit=50`),
        axios.get(`${API}/admin/automations?limit=50`)
      ]);

      setStats(statsRes.data);
      setUsers(usersRes.data);
      setAutomations(automationsRes.data);
    } catch (error) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure? This will delete all user data.')) return;
    
    try {
      await axios.delete(`${API}/admin/users/${userId}`);
      toast.success('User deleted');
      loadAdminData();
    } catch (error) {
      toast.error('Failed to delete user');
    }
  };

  const handleDeleteAutomation = async (automationId) => {
    if (!window.confirm('Are you sure you want to delete this automation?')) return;
    
    try {
      await axios.delete(`${API}/admin/automations/${automationId}`);
      toast.success('Automation deleted');
      loadAdminData();
    } catch (error) {
      toast.error('Failed to delete automation');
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
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="admin-panel">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-amber-600 to-orange-600 rounded-lg">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              Admin Panel
            </h1>
          </div>
          <p className="text-slate-600">Platform management and analytics</p>
        </div>

        {/* Stats Overview */}
        {stats && (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm" data-testid="admin-stat-users">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Total Users</CardTitle>
                <Users className="h-5 w-5 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-800">{stats.total_users}</div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm" data-testid="admin-stat-automations">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Automations</CardTitle>
                <Bot className="h-5 w-5 text-indigo-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-800">{stats.total_automations}</div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm" data-testid="admin-stat-executions">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Executions</CardTitle>
                <Activity className="h-5 w-5 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-800">{stats.total_executions}</div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm" data-testid="admin-stat-active">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">Active Today</CardTitle>
                <Activity className="h-5 w-5 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-800">{stats.active_users_today}</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Management Tabs */}
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
          <CardContent className="pt-6">
            <Tabs defaultValue="users" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="users" data-testid="admin-tab-users">Users</TabsTrigger>
                <TabsTrigger value="automations" data-testid="admin-tab-automations">Automations</TabsTrigger>
              </TabsList>

              <TabsContent value="users" className="mt-6">
                <div className="space-y-3" data-testid="admin-users-list">
                  {users.length === 0 ? (
                    <p className="text-center py-8 text-slate-500">No users found</p>
                  ) : (
                    users.map((u) => (
                      <div
                        key={u.user_id}
                        data-testid={`admin-user-${u.user_id}`}
                        className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                      >
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h4 className="font-medium text-slate-800">{u.full_name}</h4>
                            {u.is_admin && (
                              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
                                Admin
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-600">{u.email}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            Joined: {new Date(u.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        {!u.is_admin && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteUser(u.user_id)}
                            data-testid={`delete-user-${u.user_id}`}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="automations" className="mt-6">
                <div className="space-y-3" data-testid="admin-automations-list">
                  {automations.length === 0 ? (
                    <p className="text-center py-8 text-slate-500">No automations found</p>
                  ) : (
                    automations.map((auto) => (
                      <div
                        key={auto.automation_id}
                        data-testid={`admin-automation-${auto.automation_id}`}
                        className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                      >
                        <div className="flex-1">
                          <h4 className="font-medium text-slate-800">{auto.name}</h4>
                          <p className="text-sm text-slate-600 line-clamp-1">{auto.description}</p>
                          <div className="flex items-center space-x-4 text-xs text-slate-500 mt-1">
                            <span>Steps: {auto.steps.length}</span>
                            <span>Executions: {auto.execution_count}</span>
                            <span>Created: {new Date(auto.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteAutomation(auto.automation_id)}
                          data-testid={`delete-automation-${auto.automation_id}`}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
