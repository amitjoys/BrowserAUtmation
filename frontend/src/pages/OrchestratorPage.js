import { useState } from "react";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Checkbox } from "../components/ui/checkbox";
import { toast } from "sonner";
import { Sparkles, Zap, Loader2 } from "lucide-react";
import Navbar from "../components/Navbar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function OrchestratorPage({ user, setUser }) {
  const [loading, setLoading] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [formData, setFormData] = useState({
    instruction: "",
    url: "",
    saveAsAutomation: false,
    automationName: ""
  });

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setGeneratedPlan(null);

    try {
      const response = await axios.post(`${API}/orchestrator/plan`, {
        instruction: formData.instruction,
        url: formData.url,
        context: {}
      });
      
      setGeneratedPlan(response.data);
      toast.success('Action plan generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate plan');
    } finally {
      setLoading(false);
    }
  };

  const handleExecute = async () => {
    if (!generatedPlan) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/orchestrator/execute-nl`, {
        instruction: formData.instruction,
        url: formData.url,
        save_as_automation: formData.saveAsAutomation,
        automation_name: formData.automationName || undefined
      });
      
      toast.success('Automation queued for execution!');
      if (response.data.automation_id) {
        toast.success('Saved as automation!');
      }
      
      // Reset form
      setFormData({
        instruction: "",
        url: "",
        saveAsAutomation: false,
        automationName: ""
      });
      setGeneratedPlan(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to execute');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Navbar user={user} setUser={setUser} />
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="orchestrator-page">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              AI Orchestrator
            </h1>
          </div>
          <p className="text-slate-600">Describe what you want to automate in plain English</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Create Automation</CardTitle>
              <CardDescription>Tell me what you want to automate</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerate} className="space-y-4" data-testid="orchestrator-form">
                <div className="space-y-2">
                  <Label htmlFor="url">Target Website URL</Label>
                  <Input
                    id="url"
                    data-testid="orchestrator-url"
                    type="url"
                    placeholder="https://example.com"
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="instruction">Instruction</Label>
                  <Textarea
                    id="instruction"
                    data-testid="orchestrator-instruction"
                    placeholder="Example: Go to LinkedIn, search for 'Software Engineer', and send connection requests to the first 10 profiles"
                    rows={5}
                    value={formData.instruction}
                    onChange={(e) => setFormData({ ...formData, instruction: e.target.value })}
                    required
                    className="resize-none"
                  />
                  <p className="text-xs text-slate-500">
                    Be specific about what actions you want to perform
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="save"
                    data-testid="orchestrator-save-checkbox"
                    checked={formData.saveAsAutomation}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, saveAsAutomation: checked })
                    }
                  />
                  <Label htmlFor="save" className="cursor-pointer">
                    Save as reusable automation
                  </Label>
                </div>

                {formData.saveAsAutomation && (
                  <div className="space-y-2">
                    <Label htmlFor="name">Automation Name</Label>
                    <Input
                      id="name"
                      data-testid="orchestrator-automation-name"
                      placeholder="My LinkedIn Automation"
                      value={formData.automationName}
                      onChange={(e) => setFormData({ ...formData, automationName: e.target.value })}
                    />
                  </div>
                )}

                <Button
                  type="submit"
                  data-testid="orchestrator-generate"
                  className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate Action Plan
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Generated Plan */}
          <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Generated Plan</CardTitle>
              <CardDescription>AI-generated action steps</CardDescription>
            </CardHeader>
            <CardContent>
              {!generatedPlan ? (
                <div className="text-center py-12 text-slate-500">
                  <Zap className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p>Your action plan will appear here</p>
                  <p className="text-sm">Fill the form and click "Generate Action Plan"</p>
                </div>
              ) : (
                <div className="space-y-4" data-testid="generated-plan">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-emerald-700">
                        Confidence: {(generatedPlan.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-base">Steps ({generatedPlan.steps.length})</Label>
                    {generatedPlan.steps.map((step, index) => (
                      <div 
                        key={index}
                        data-testid={`plan-step-${index}`}
                        className="p-3 bg-slate-50 rounded-lg border border-slate-200"
                      >
                        <div className="flex items-start space-x-3">
                          <span className="flex-shrink-0 w-6 h-6 bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                            {index + 1}
                          </span>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                {step.action}
                              </span>
                            </div>
                            {step.description && (
                              <p className="text-sm text-slate-700 mt-1">{step.description}</p>
                            )}
                            {step.selector && (
                              <p className="text-xs text-slate-500 mt-1 font-mono break-all">
                                {step.selector}
                              </p>
                            )}
                            {step.value && (
                              <p className="text-xs text-slate-600 mt-1">Value: {step.value}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button
                    data-testid="orchestrator-execute"
                    onClick={handleExecute}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Executing...
                      </>
                    ) : (
                      <>
                        <Zap className="mr-2 h-4 w-4" />
                        Execute Automation
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Info Section */}
        <Card className="mt-6 border-0 shadow-lg bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardHeader>
            <CardTitle className="text-lg">How it works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="font-medium text-slate-800 mb-1">1. Describe</div>
                <p className="text-slate-600">Tell the AI what you want to automate in plain English</p>
              </div>
              <div>
                <div className="font-medium text-slate-800 mb-1">2. Review</div>
                <p className="text-slate-600">The AI generates a step-by-step action plan for you to review</p>
              </div>
              <div>
                <div className="font-medium text-slate-800 mb-1">3. Execute</div>
                <p className="text-slate-600">Execute the automation or save it for later use</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
