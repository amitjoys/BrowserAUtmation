import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Download, Chrome, Code, CheckCircle2, AlertCircle } from "lucide-react";
import Navbar from "../components/Navbar";

export default function ExtensionPage({ user, setUser }) {
  const [downloadStarted, setDownloadStarted] = useState(false);

  const handleDownload = () => {
    setDownloadStarted(true);
    window.location.href = "/downloads/browser-extension.zip";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Navbar user={user} setUser={setUser} />
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="extension-page">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg">
              <Chrome className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Browser Extension
            </h1>
          </div>
          <p className="text-slate-600">Install the Smart Web Helper extension for your browser</p>
        </div>

        {/* Download Card */}
        <Card className="border-0 shadow-2xl bg-gradient-to-br from-white to-blue-50 mb-8">
          <CardHeader className="text-center pb-4">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Chrome className="h-10 w-10 text-white" />
            </div>
            <CardTitle className="text-2xl">Smart Web Helper Extension</CardTitle>
            <CardDescription className="text-base">
              Compatible with Chrome, Edge, Brave, Opera, and Firefox
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <Button
                data-testid="download-extension-btn"
                onClick={handleDownload}
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-lg px-8 py-6"
              >
                <Download className="mr-2 h-5 w-5" />
                Download Extension
              </Button>
              
              {downloadStarted && (
                <div className="flex items-center space-x-2 text-emerald-600 animate-fade-in">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm font-medium">Download started! Follow the installation steps below.</span>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4 pt-4">
              <div className="p-4 bg-white rounded-lg border border-slate-200">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Chrome className="h-4 w-4 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-slate-800">Chrome / Edge / Brave</h3>
                </div>
                <p className="text-sm text-slate-600">Full support for all Chromium-based browsers</p>
              </div>

              <div className="p-4 bg-white rounded-lg border border-slate-200">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Code className="h-4 w-4 text-orange-600" />
                  </div>
                  <h3 className="font-semibold text-slate-800">Firefox</h3>
                </div>
                <p className="text-sm text-slate-600">Compatible with Firefox Developer Edition</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Installation Instructions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Chrome Installation */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Chrome className="h-5 w-5 text-blue-600" />
                <span>Chrome / Edge / Brave / Opera</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">1</span>
                  <span>Download and extract the extension ZIP file</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">2</span>
                  <span>Open your browser and go to <code className="px-2 py-1 bg-slate-100 rounded text-xs">chrome://extensions</code> (or respective URL)</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">3</span>
                  <span>Enable <strong>"Developer mode"</strong> (toggle in top-right)</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">4</span>
                  <span>Click <strong>"Load unpacked"</strong></span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">5</span>
                  <span>Select the extracted <code className="px-2 py-1 bg-slate-100 rounded text-xs">browser-extension</code> folder</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">6</span>
                  <span>The extension icon will appear in your toolbar ✨</span>
                </li>
              </ol>
            </CardContent>
          </Card>

          {/* Firefox Installation */}
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Code className="h-5 w-5 text-orange-600" />
                <span>Firefox</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">1</span>
                  <span>Download and extract the extension ZIP file</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">2</span>
                  <span>Open Firefox and navigate to <code className="px-2 py-1 bg-slate-100 rounded text-xs">about:debugging</code></span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">3</span>
                  <span>Click <strong>"This Firefox"</strong></span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">4</span>
                  <span>Click <strong>"Load Temporary Add-on"</strong></span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">5</span>
                  <span>Select the <code className="px-2 py-1 bg-slate-100 rounded text-xs">manifest.json</code> file from the extracted folder</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-bold">6</span>
                  <span>The extension will be loaded (temporary until restart)</span>
                </li>
              </ol>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm mb-8">
          <CardHeader>
            <CardTitle>Extension Features</CardTitle>
            <CardDescription>What you can do with the extension</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-slate-800">Record Actions</h4>
                  <p className="text-sm text-slate-600">Capture clicks, typing, and navigation on any website</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-slate-800">AI Orchestrator</h4>
                  <p className="text-sm text-slate-600">Generate automations using natural language</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-slate-800">Save & Replay</h4>
                  <p className="text-sm text-slate-600">Save recordings and convert them to automations</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-slate-800">Secure Auth</h4>
                  <p className="text-sm text-slate-600">Login with your account credentials</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Important Note */}
        <Card className="border-2 border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 shadow-lg">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-amber-900 mb-1">Important Note</h4>
                <p className="text-sm text-amber-800">
                  After installation, click the extension icon and sign in with your Smart Web Helper account. 
                  If you don't have an account yet, you can register from the extension or the main website.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
