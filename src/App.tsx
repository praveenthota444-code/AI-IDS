import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, 
  Upload, 
  Activity, 
  BarChart3, 
  Home, 
  Settings, 
  AlertTriangle, 
  CheckCircle2, 
  BrainCircuit,
  FileText,
  Terminal,
  ChevronRight,
  Info
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface TrainingStats {
  accuracy: number;
  precision: number;
  recall: number;
  confusionMatrix: number[][];
  modelInfo: string;
}

interface PredictionResult {
  prediction: string;
  confidence: number;
  timestamp: string;
}

interface LogEntry {
  id: string;
  timestamp: string;
  type: string;
  status: 'Normal' | 'Attack';
  details: string;
}

// --- Components ---

const Card = ({ children, className, title, subtitle }: { children: React.ReactNode, className?: string, title?: string, subtitle?: string }) => (
  <div className={cn("bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden", className)}>
    {(title || subtitle) && (
      <div className="px-6 py-4 border-bottom border-slate-100 bg-slate-50/50">
        {title && <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">{title}</h3>}
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
    )}
    <div className="p-6">{children}</div>
  </div>
);

const StatBox = ({ label, value, icon: Icon, color }: { label: string, value: string | number, icon: any, color: string }) => (
  <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4">
    <div className={cn("p-3 rounded-lg", color)}>
      <Icon className="w-5 h-5 text-white" />
    </div>
    <div>
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
      <p className="text-xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'upload' | 'detect' | 'dashboard'>('home');
  const [isTraining, setIsTraining] = useState(false);
  const [stats, setStats] = useState<TrainingStats | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);

  // Mock initial logs and check model status
  useEffect(() => {
    setLogs([
      { id: '1', timestamp: new Date().toISOString(), type: 'TCP', status: 'Normal', details: 'Standard traffic flow' },
      { id: '2', timestamp: new Date(Date.now() - 10000).toISOString(), type: 'UDP', status: 'Attack', details: 'Potential DoS detected' },
    ]);

    const checkStatus = async () => {
      try {
        const res = await fetch('/api/status');
        if (res.ok) {
          const data = await res.json();
          if (data.isTrained && data.stats) {
            setStats(data.stats);
            console.log("Model is already trained and active");
          }
        }
      } catch (err) {
        console.error("Status check failed:", err);
      }
    };
    checkStatus();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const trainModel = async (useExample = false) => {
    if (!file && !useExample) return;
    setIsTraining(true);
    setStats(null);
    const formData = new FormData();
    if (useExample) {
      formData.append('useExample', 'true');
    } else if (file) {
      formData.append('dataset', file);
    }

    try {
      console.log(useExample ? "Requesting example training..." : "Sending training request...");
      const res = await fetch('/api/train', {
        method: 'POST',
        body: formData,
      });
      
      const data = await res.json();
      if (res.ok) {
        console.log("Training successful", data);
        setStats(data);
        setActiveTab('dashboard');
      } else {
        console.error("Training failed", data.error);
        alert(`Training Error: ${data.error}`);
      }
    } catch (err) {
      console.error("Network error during training:", err);
      alert("Network error: Could not connect to the training server. Please ensure the backend is running.");
    } finally {
      setIsTraining(false);
    }
  };

  const runDetection = async () => {
    if (!stats) {
      alert("Please train the model first!");
      return;
    }
    setIsDetecting(true);
    // Simulate feature vector for NSL-KDD (41 features)
    const mockFeatures = Array.from({ length: 41 }, () => Math.random());
    
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ features: mockFeatures }),
      });
      
      const data = await res.json();
      if (res.ok) {
        setPrediction(data);
        const newLog: LogEntry = {
          id: Math.random().toString(36).substr(2, 9),
          timestamp: data.timestamp,
          type: 'Real-time',
          status: data.prediction === 'Normal' ? 'Normal' : 'Attack',
          details: `Classification: ${data.prediction} (Conf: ${(data.confidence * 100).toFixed(1)}%)`
        };
        setLogs(prev => [newLog, ...prev].slice(0, 10));
      } else {
        alert(data.error || "Detection failed");
      }
    } catch (err) {
      console.error("Detection error:", err);
      alert("Network error during detection pulse.");
    } finally {
      setIsDetecting(false);
    }
  };

  const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6'];

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col border-r border-slate-800">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <h1 className="font-bold text-lg tracking-tight">AI-IDS <span className="text-emerald-400">PRO</span></h1>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          <button 
            onClick={() => setActiveTab('home')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium",
              activeTab === 'home' ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800 hover:text-white"
            )}
          >
            <Home className="w-4 h-4" /> Home
          </button>
          <button 
            onClick={() => setActiveTab('upload')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium",
              activeTab === 'upload' ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800 hover:text-white"
            )}
          >
            <Upload className="w-4 h-4" /> Model Training
          </button>
          <button 
            onClick={() => setActiveTab('detect')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium",
              activeTab === 'detect' ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800 hover:text-white"
            )}
          >
            <Activity className="w-4 h-4" /> Live Detection
          </button>
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm font-medium",
              activeTab === 'dashboard' ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-slate-800 hover:text-white"
            )}
          >
            <BarChart3 className="w-4 h-4" /> Analytics
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800 p-4 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className={cn("w-2 h-2 rounded-full", stats ? "bg-emerald-500" : "bg-slate-600")} />
              <span className="text-xs font-medium text-slate-300">{stats ? "Model Active" : "Model Inactive"}</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              {stats ? `Trained on ${stats.modelInfo}` : "Upload a dataset to begin training the IDS engine."}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8">
          <div className="flex items-center gap-2 text-slate-500">
            <span className="text-sm font-medium capitalize">{activeTab}</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-sm text-slate-900 font-semibold">Overview</span>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-xs">
              PT
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'home' && (
            <div className="max-w-4xl space-y-8">
              <div className="space-y-4">
                <h2 className="text-3xl font-bold text-slate-900 tracking-tight">AI-Based Intrusion Detection System</h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Welcome to the B.Tech Cybersecurity Project Dashboard. This system utilizes advanced Machine Learning algorithms 
                  (Random Forest & SVM) to monitor network traffic and identify potential security threats in real-time.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-l-4 border-l-emerald-500">
                  <BrainCircuit className="w-8 h-8 text-emerald-500 mb-4" />
                  <h4 className="font-bold mb-2">ML Classification</h4>
                  <p className="text-sm text-slate-500">Classifies traffic into Normal, DoS, Probe, R2L, and U2R categories using trained models.</p>
                </Card>
                <Card className="border-l-4 border-l-blue-500">
                  <Activity className="w-8 h-8 text-blue-500 mb-4" />
                  <h4 className="font-bold mb-2">Real-time Analysis</h4>
                  <p className="text-sm text-slate-500">Monitors incoming packets and provides instantaneous feedback on traffic legitimacy.</p>
                </Card>
                <Card className="border-l-4 border-l-amber-500">
                  <BarChart3 className="w-8 h-8 text-amber-500 mb-4" />
                  <h4 className="font-bold mb-2">Detailed Analytics</h4>
                  <p className="text-sm text-slate-500">Visualize model performance through confusion matrices, accuracy scores, and attack distribution.</p>
                </Card>
              </div>

              <div className="bg-emerald-900 text-white p-8 rounded-2xl relative overflow-hidden">
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-2">Ready to secure your network?</h3>
                  <p className="text-emerald-100/80 mb-6 max-w-md">Start by uploading a training dataset (NSL-KDD format) to initialize the detection engine.</p>
                  <button 
                    onClick={() => setActiveTab('upload')}
                    className="bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2"
                  >
                    Get Started <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <Shield className="absolute -right-12 -bottom-12 w-64 h-64 text-emerald-800/50 rotate-12" />
              </div>
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="max-w-2xl space-y-6">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-slate-900">Model Training Center</h2>
                <p className="text-slate-500">Upload your CSV dataset to train the Random Forest classifier.</p>
              </div>

              <Card>
                <div className="space-y-6">
                  <div 
                    className={cn(
                      "border-2 border-dashed rounded-xl p-12 text-center transition-all",
                      file ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:border-slate-400"
                    )}
                  >
                    <input 
                      type="file" 
                      id="dataset-upload" 
                      className="hidden" 
                      accept=".csv"
                      onChange={handleFileUpload}
                    />
                    <label htmlFor="dataset-upload" className="cursor-pointer">
                      <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Upload className="w-8 h-8 text-slate-400" />
                      </div>
                      <p className="font-semibold text-slate-900">{file ? file.name : "Click to upload CSV"}</p>
                      <p className="text-sm text-slate-500 mt-1">NSL-KDD or KDD Cup format recommended</p>
                    </label>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-lg flex gap-3">
                    <Info className="w-5 h-5 text-slate-400 shrink-0" />
                    <div className="text-xs text-slate-600 space-y-1">
                      <p className="font-bold uppercase tracking-wider">Dataset Requirements:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>CSV format with headers</li>
                        <li>Last column must be the classification label</li>
                        <li>Numeric features for network metrics (duration, bytes, etc.)</li>
                      </ul>
                    </div>
                  </div>

                  <button 
                    disabled={!file || isTraining}
                    onClick={() => trainModel(false)}
                    className={cn(
                      "w-full py-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2",
                      !file || isTraining ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20"
                    )}
                  >
                    {isTraining ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Training Engine...
                      </>
                    ) : (
                      <>
                        <BrainCircuit className="w-5 h-5" />
                        Initialize Training
                      </>
                    )}
                  </button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200"></div>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-slate-500">Or test with</span>
                    </div>
                  </div>

                  <button 
                    disabled={isTraining}
                    onClick={() => trainModel(true)}
                    className="w-full py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Use Example NSL-KDD Dataset
                  </button>
                </div>
              </Card>

              {stats && (
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  <div>
                    <p className="text-sm font-bold text-emerald-900">Training Complete!</p>
                    <p className="text-xs text-emerald-700">Model achieved {stats.accuracy * 100}% accuracy on test split.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'detect' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Live Traffic Detection</h2>
                  <p className="text-slate-500">Simulate or monitor real-time network packets.</p>
                </div>
                <button 
                  onClick={runDetection}
                  disabled={isDetecting || !stats}
                  className={cn(
                    "px-6 py-2 rounded-lg font-bold transition-all flex items-center gap-2",
                    isDetecting || !stats ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-blue-500 text-white hover:bg-blue-600"
                  )}
                >
                  <Activity className="w-4 h-4" /> Run Detection Pulse
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <Card title="Detection Logs" subtitle="Recent network activity and classification results">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                            <th className="pb-4">Timestamp</th>
                            <th className="pb-4">Protocol</th>
                            <th className="pb-4">Status</th>
                            <th className="pb-4">Details</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm">
                          {logs.map((log) => (
                            <tr key={log.id} className="border-b border-slate-50 last:border-0 group hover:bg-slate-50/50 transition-colors">
                              <td className="py-4 font-mono text-xs text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</td>
                              <td className="py-4 font-medium text-slate-700">{log.type}</td>
                              <td className="py-4">
                                <span className={cn(
                                  "px-2 py-1 rounded-md text-[10px] font-bold uppercase",
                                  log.status === 'Normal' ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                                )}>
                                  {log.status}
                                </span>
                              </td>
                              <td className="py-4 text-slate-500 italic">{log.details}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card title="Current Prediction" className="bg-slate-900 text-white border-0">
                    {prediction ? (
                      <div className="space-y-6">
                        <div className="text-center py-4">
                          <p className="text-slate-400 text-xs uppercase tracking-widest mb-2">Classification</p>
                          <p className={cn(
                            "text-4xl font-black tracking-tighter",
                            prediction.prediction === 'Normal' ? "text-emerald-400" : "text-red-400"
                          )}>
                            {prediction.prediction}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400">Confidence Score</span>
                            <span className="text-white font-bold">{(prediction.confidence * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={cn(
                                "h-full transition-all duration-1000",
                                prediction.prediction === 'Normal' ? "bg-emerald-500" : "bg-red-500"
                              )}
                              style={{ width: `${prediction.confidence * 100}%` }}
                            />
                          </div>
                        </div>
                        <div className="pt-4 border-t border-slate-800 flex items-center gap-3">
                          <div className={cn(
                            "p-2 rounded-lg",
                            prediction.prediction === 'Normal' ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                          )}>
                            {prediction.prediction === 'Normal' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                          </div>
                          <p className="text-[10px] text-slate-400 leading-tight">
                            {prediction.prediction === 'Normal' 
                              ? "Traffic appears legitimate. No immediate action required." 
                              : "Potential threat detected. System recommends isolation of source IP."}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12 space-y-4">
                        <Terminal className="w-12 h-12 text-slate-700 mx-auto" />
                        <p className="text-slate-500 text-sm">Waiting for detection pulse...</p>
                      </div>
                    )}
                  </Card>

                  <Card title="System Health" className="bg-emerald-500 text-white border-0">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-xs font-medium text-emerald-100 uppercase">Engine Status</p>
                      <span className="bg-white/20 px-2 py-0.5 rounded text-[10px] font-bold">ACTIVE</span>
                    </div>
                    <div className="flex items-end gap-1 h-12">
                      {Array.from({ length: 20 }).map((_, i) => (
                        <div 
                          key={i} 
                          className="flex-1 bg-white/30 rounded-t-sm animate-pulse" 
                          style={{ height: `${20 + Math.random() * 80}%`, animationDelay: `${i * 0.1}s` }} 
                        />
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Performance Analytics</h2>
                  <p className="text-slate-500">Comprehensive evaluation of the trained IDS model.</p>
                </div>
                {stats && (
                  <div className="flex gap-2">
                    <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-600">
                      MODEL: {stats.modelInfo}
                    </div>
                  </div>
                )}
              </div>

              {!stats ? (
                <div className="text-center py-24 bg-white rounded-2xl border border-slate-200 border-dashed">
                  <BarChart3 className="w-16 h-16 text-slate-200 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-slate-900">No Analytics Data</h3>
                  <p className="text-slate-500 max-w-xs mx-auto mt-2">Please train the model in the Training Center to view performance metrics.</p>
                  <button 
                    onClick={() => setActiveTab('upload')}
                    className="mt-6 text-emerald-500 font-bold hover:underline"
                  >
                    Go to Training Center →
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatBox label="Accuracy" value={`${(stats.accuracy * 100).toFixed(2)}%`} icon={CheckCircle2} color="bg-emerald-500" />
                    <StatBox label="Precision" value={`${(stats.precision * 100).toFixed(2)}%`} icon={BrainCircuit} color="bg-blue-500" />
                    <StatBox label="Recall" value={`${(stats.recall * 100).toFixed(2)}%`} icon={Activity} color="bg-amber-500" />
                    <StatBox label="F1 Score" value={`${((2 * stats.precision * stats.recall) / (stats.precision + stats.recall) * 100).toFixed(2)}%`} icon={Shield} color="bg-slate-900" />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card title="Attack Type Distribution" subtitle="Classification breakdown from test dataset">
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={[
                            { name: 'Normal', count: stats.confusionMatrix[0][0] },
                            { name: 'DoS', count: stats.confusionMatrix[1][1] },
                            { name: 'Probe', count: stats.confusionMatrix[2][2] },
                            { name: 'R2L', count: stats.confusionMatrix[3][3] },
                            { name: 'U2R', count: stats.confusionMatrix[4][4] },
                          ]}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                            <Tooltip 
                              cursor={{ fill: '#f8fafc' }}
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            />
                            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                              { [0,1,2,3,4].map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>

                    <Card title="Confusion Matrix" subtitle="Predicted vs Actual classification accuracy">
                      <div className="grid grid-cols-6 gap-2 text-center">
                        <div className="col-span-1" />
                        {['N', 'D', 'P', 'R', 'U'].map(h => <div key={h} className="text-[10px] font-bold text-slate-400">{h}</div>)}
                        
                        {['N', 'D', 'P', 'R', 'U'].map((row, i) => (
                          <React.Fragment key={row}>
                            <div className="text-[10px] font-bold text-slate-400 flex items-center justify-center">{row}</div>
                            {stats.confusionMatrix[i].map((val, j) => (
                              <div 
                                key={`${i}-${j}`} 
                                className={cn(
                                  "aspect-square flex items-center justify-center rounded-md text-xs font-bold",
                                  i === j ? "bg-emerald-500 text-white" : val > 0 ? "bg-red-50 text-red-600" : "bg-slate-50 text-slate-300"
                                )}
                              >
                                {val}
                              </div>
                            ))}
                          </React.Fragment>
                        ))}
                      </div>
                      <div className="mt-6 flex justify-center gap-4 text-[10px] font-medium text-slate-500">
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-emerald-500 rounded" /> Correct</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-red-100 rounded" /> Misclassified</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-slate-50 rounded" /> Zero</div>
                      </div>
                    </Card>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
