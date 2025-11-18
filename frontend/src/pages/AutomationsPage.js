import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";
import { Plus, Play, Trash2, Eye, Edit } from "lucide-react";
import Navbar from "../components/Navbar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AutomationsPage({ user, setUser }) {
  const [automations, setAutomations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedAutomation, setSelectedAutomation] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    target_url: "",
    steps: []
  });

  useEffect(() => {
    loadAutomations();
  }, []);

  const loadAutomations = async () => {
    try {
      const response = await axios.get(`${API}/automations`);
      setAutomations(response.data);
    } catch (error) {
      toast.error('Failed to load automations');
    } finally {
      setLoading(false);
    }
  };

  const handleExecute = async (automationId) => {
    try {
      await axios.post(`${API}/automations/execute`, {
        automation_id: automationId,
        variables: {}
      });
      toast.success('Automation queued for execution');
      loadAutomations();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to execute automation');
    }
  };

  const handleDelete = async (automationId) => {
    if (!window.confirm('Are you sure you want to delete this automation?')) return;
    
    try {
      await axios.delete(`${API}/automations/${automationId}`);
      toast.success('Automation deleted');
      loadAutomations();
    } catch (error) {
      toast.error('Failed to delete automation');
    }
  };

  const handleView = async (automationId) => {
    try {
      const response = await axios.get(`${API}/automations/${automationId}`);
      setSelectedAutomation(response.data);
      setViewDialogOpen(true);
    } catch (error) {
      toast.error('Failed to load automation details');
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
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="automations-page">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-800 mb-2">Automations</h1>
            <p className="text-slate-600">Manage your browser automation workflows</p>
          </div>
        </div>

        {automations.length === 0 ? (
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Plus className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">No automations yet</h3>
                  <p className="text-slate-600 mb-6">
                    Create your first automation using the AI Orchestrator or by converting a recording
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="automations-grid">
            {automations.map((automation) => (
              <Card 
                key={automation.automation_id}
                data-testid={`automation-card-${automation.automation_id}`}
                className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300"
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-1">{automation.name}</CardTitle>
                      <CardDescription className="text-sm line-clamp-2">
                        {automation.description || 'No description'}
                      </CardDescription>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      automation.is_active 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {automation.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">URL:</span>
                      <span className="text-slate-800 truncate ml-2 max-w-[180px]" title={automation.target_url}>
                        {automation.target_url}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Steps:</span>
                      <span className="text-slate-800">{automation.steps.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Executions:</span>
                      <span className="text-slate-800">{automation.execution_count}</span>
                    </div>
                    
                    <div className="flex space-x-2 pt-2">
                      <Button
                        data-testid={`execute-automation-${automation.automation_id}`}
                        size="sm"
                        onClick={() => handleExecute(automation.automation_id)}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      >
                        <Play className="h-3 w-3 mr-1" />
                        Run
                      </Button>
                      <Button
                        data-testid={`view-automation-${automation.automation_id}`}
                        size="sm"
                        variant="outline"
                        onClick={() => handleView(automation.automation_id)}
                      >
                        <Eye className="h-3 w-3" />
                      </Button>
                      <Button
                        data-testid={`delete-automation-${automation.automation_id}`}
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(automation.automation_id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedAutomation?.name}</DialogTitle>
            <DialogDescription>{selectedAutomation?.description}</DialogDescription>
          </DialogHeader>
          {selectedAutomation && (
            <div className="space-y-4">
              <div>
                <Label>Target URL</Label>
                <p className="text-sm text-slate-600 break-all">{selectedAutomation.target_url}</p>
              </div>
              <div>
                <Label>Steps ({selectedAutomation.steps.length})</Label>
                <div className="mt-2 space-y-2">
                  {selectedAutomation.steps.map((step, index) => (
                    <div key={index} className="p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-1 rounded">
                          Step {index + 1}
                        </span>
                        <span className="text-xs font-medium text-slate-700">{step.action}</span>
                      </div>
                      {step.description && (
                        <p className="text-sm text-slate-600 mt-1">{step.description}</p>
                      )}
                      {step.selector && (
                        <p className="text-xs text-slate-500 mt-1 font-mono">{step.selector}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Execution Count</Label>
                  <p className="text-sm text-slate-600">{selectedAutomation.execution_count}</p>
                </div>
                <div>
                  <Label>Created</Label>
                  <p className="text-sm text-slate-600">
                    {new Date(selectedAutomation.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
