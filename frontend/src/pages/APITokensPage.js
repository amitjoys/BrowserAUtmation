import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { toast } from "sonner";
import { Key, Plus, Trash2, Copy, Eye, EyeOff } from "lucide-react";
import Navbar from "../components/Navbar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function APITokensPage({ user, setUser }) {
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newTokenData, setNewTokenData] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: ""
  });

  useEffect(() => {
    loadTokens();
  }, []);

  const loadTokens = async () => {
    try {
      const response = await axios.get(`${API}/tokens`);
      setTokens(response.data);
    } catch (error) {
      toast.error('Failed to load tokens');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.post(`${API}/tokens`, formData);
      setNewTokenData(response.data);
      toast.success('API token created!');
      setFormData({ name: "", description: "" });
      loadTokens();
    } catch (error) {
      toast.error('Failed to create token');
    }
  };

  const handleRevoke = async (tokenId) => {
    if (!window.confirm('Are you sure you want to revoke this token? This action cannot be undone.')) return;
    
    try {
      await axios.delete(`${API}/tokens/${tokenId}`);
      toast.success('Token revoked');
      loadTokens();
    } catch (error) {
      toast.error('Failed to revoke token');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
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
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="api-tokens-page">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-800 mb-2">API Tokens</h1>
            <p className="text-slate-600">Manage API tokens for programmatic access</p>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="create-token-button" className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700">
                <Plus className="h-4 w-4 mr-2" />
                Create Token
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create API Token</DialogTitle>
                <DialogDescription>
                  Generate a new token for API access. Keep it secure!
                </DialogDescription>
              </DialogHeader>
              
              {newTokenData ? (
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-lg">
                    <Label className="text-emerald-800 font-medium">Your New Token</Label>
                    <div className="mt-2 p-3 bg-white rounded border border-emerald-300 font-mono text-sm break-all">
                      {newTokenData.token}
                    </div>
                    <Button
                      onClick={() => copyToClipboard(newTokenData.token)}
                      size="sm"
                      className="mt-2 w-full"
                    >
                      <Copy className="h-3 w-3 mr-2" />
                      Copy Token
                    </Button>
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded text-sm text-amber-800">
                    <strong>Important:</strong> This is the only time you'll see this token. Store it securely!
                  </div>
                  <Button
                    onClick={() => {
                      setNewTokenData(null);
                      setCreateDialogOpen(false);
                    }}
                    className="w-full"
                  >
                    Done
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleCreate} className="space-y-4" data-testid="create-token-form">
                  <div className="space-y-2">
                    <Label htmlFor="token-name">Token Name</Label>
                    <Input
                      id="token-name"
                      data-testid="token-name-input"
                      placeholder="Production API Token"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="token-description">Description (Optional)</Label>
                    <Textarea
                      id="token-description"
                      data-testid="token-description-input"
                      placeholder="Token for production server integration"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <Button type="submit" data-testid="token-create-submit" className="w-full">
                    Generate Token
                  </Button>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </div>

        {/* Info Card */}
        <Card className="mb-6 border-0 shadow-lg bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Key className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-slate-800 mb-1">API Access</h3>
                <p className="text-sm text-slate-600">
                  Use these tokens to authenticate API requests. Include the token in the Authorization header: 
                  <code className="ml-1 px-2 py-1 bg-white rounded text-xs">Bearer YOUR_TOKEN</code>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tokens List */}
        {tokens.length === 0 ? (
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="text-center py-16">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Key className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-800 mb-2">No API tokens yet</h3>
              <p className="text-slate-600 mb-6">
                Create your first API token to start making programmatic requests
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4" data-testid="tokens-list">
            {tokens.map((token) => (
              <Card 
                key={token.token_id}
                data-testid={`token-card-${token.token_id}`}
                className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300"
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-slate-800">{token.name}</h3>
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">
                          Active
                        </span>
                      </div>
                      {token.description && (
                        <p className="text-sm text-slate-600 mb-3">{token.description}</p>
                      )}
                      <div className="flex items-center space-x-2 mb-2">
                        <code className="text-xs bg-slate-100 px-3 py-1 rounded font-mono text-slate-700">
                          {token.token_preview}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(token.token_preview)}
                          data-testid={`copy-token-${token.token_id}`}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex items-center space-x-4 text-xs text-slate-500">
                        <span>Created: {new Date(token.created_at).toLocaleDateString()}</span>
                        {token.last_used && (
                          <span>Last used: {new Date(token.last_used).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRevoke(token.token_id)}
                      data-testid={`revoke-token-${token.token_id}`}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 ml-4"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
