import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import { FileCode, Trash2, Eye, RefreshCw } from "lucide-react";
import Navbar from "../components/Navbar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function RecordingsPage({ user, setUser }) {
  const [recordings, setRecordings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedRecording, setSelectedRecording] = useState(null);

  useEffect(() => {
    loadRecordings();
  }, []);

  const loadRecordings = async () => {
    try {
      const response = await axios.get(`${API}/recordings`);
      setRecordings(response.data);
    } catch (error) {
      toast.error('Failed to load recordings');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (recordingId) => {
    if (!window.confirm('Are you sure you want to delete this recording?')) return;
    
    try {
      await axios.delete(`${API}/recordings/${recordingId}`);
      toast.success('Recording deleted');
      loadRecordings();
    } catch (error) {
      toast.error('Failed to delete recording');
    }
  };

  const handleView = async (recordingId) => {
    try {
      const response = await axios.get(`${API}/recordings/${recordingId}`);
      setSelectedRecording(response.data);
      setViewDialogOpen(true);
    } catch (error) {
      toast.error('Failed to load recording details');
    }
  };

  const handleConvertToAutomation = async (recordingId) => {
    try {
      const response = await axios.post(`${API}/recordings/convert/${recordingId}`);
      toast.success('Recording converted to automation!');
    } catch (error) {
      toast.error('Failed to convert recording');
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
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="recordings-page">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-800 mb-2">Recordings</h1>
          <p className="text-slate-600">Manage your browser action recordings</p>
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> To create recordings, install the browser extension and use the record feature while browsing.
            </p>
          </div>
        </div>

        {recordings.length === 0 ? (
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="text-center py-16">
              <div className="max-w-md mx-auto">
                <div className="mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileCode className="h-8 w-8 text-indigo-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">No recordings yet</h3>
                  <p className="text-slate-600 mb-6">
                    Install the browser extension to start recording your actions
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="recordings-grid">
            {recordings.map((recording) => (
              <Card 
                key={recording.recording_id}
                data-testid={`recording-card-${recording.recording_id}`}
                className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300"
              >
                <CardHeader>
                  <CardTitle className="text-lg mb-1">{recording.name}</CardTitle>
                  <CardDescription className="text-sm truncate" title={recording.url}>
                    {recording.url}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Actions:</span>
                      <span className="text-slate-800">{recording.actions.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Created:</span>
                      <span className="text-slate-800">
                        {new Date(recording.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    
                    <div className="flex space-x-2 pt-2">
                      <Button
                        data-testid={`convert-recording-${recording.recording_id}`}
                        size="sm"
                        onClick={() => handleConvertToAutomation(recording.recording_id)}
                        className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                      >
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Convert
                      </Button>
                      <Button
                        data-testid={`view-recording-${recording.recording_id}`}
                        size="sm"
                        variant="outline"
                        onClick={() => handleView(recording.recording_id)}
                      >
                        <Eye className="h-3 w-3" />
                      </Button>
                      <Button
                        data-testid={`delete-recording-${recording.recording_id}`}
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(recording.recording_id)}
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
            <DialogTitle>{selectedRecording?.name}</DialogTitle>
            <DialogDescription>{selectedRecording?.url}</DialogDescription>
          </DialogHeader>
          {selectedRecording && (
            <div className="space-y-4">
              <div>
                <Label>Actions ({selectedRecording.actions.length})</Label>
                <div className="mt-2 space-y-2">
                  {selectedRecording.actions.map((action, index) => (
                    <div key={index} className="p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs font-medium bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                          Action {index + 1}
                        </span>
                        <span className="text-xs font-medium text-slate-700">{action.action || action.type}</span>
                      </div>
                      {action.description && (
                        <p className="text-sm text-slate-600 mt-1">{action.description}</p>
                      )}
                      {action.selector && (
                        <p className="text-xs text-slate-500 mt-1 font-mono">{action.selector}</p>
                      )}
                      {action.value && (
                        <p className="text-xs text-slate-600 mt-1">Value: {action.value}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
