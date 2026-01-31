
import React, { useState, useEffect } from 'react';
import { AppView, User, TranscriptionRecord } from './types';
import { Layout } from './components/Layout';
import { Login } from './components/Login';
import { LiveTranscriber } from './components/LiveTranscriber';
import { FileTranscriber } from './components/FileTranscriber';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [history, setHistory] = useState<TranscriptionRecord[]>([]);

  // Load persistence from local storage
  useEffect(() => {
    const savedUser = localStorage.getItem('audiototext_user');
    const savedHistory = localStorage.getItem('audiototext_history');
    
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('audiototext_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('audiototext_user');
    setView(AppView.DASHBOARD);
  };

  const addHistoryRecord = (content: string, title: string, type: 'live' | 'upload') => {
    const newRecord: TranscriptionRecord = {
      id: Math.random().toString(36).substr(2, 9),
      title: title || `Recording ${new Date().toLocaleString()}`,
      content,
      date: new Date().toISOString(),
      type
    };
    const updatedHistory = [newRecord, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('audiototext_history', JSON.stringify(updatedHistory));
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  const renderContent = () => {
    switch (view) {
      case AppView.LIVE:
        return (
          <div className="max-w-4xl mx-auto h-[700px]">
            <LiveTranscriber onTranscriptionComplete={(text) => addHistoryRecord(text, 'Live Recording', 'live')} />
          </div>
        );
      case AppView.UPLOAD:
        return (
          <div className="max-w-4xl mx-auto h-[600px]">
            <FileTranscriber onTranscriptionComplete={(text, name) => addHistoryRecord(text, name, 'upload')} />
          </div>
        );
      case AppView.DASHBOARD:
      default:
        return (
          <div className="space-y-8">
            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200">
              <h1 className="text-3xl font-bold mb-2">Hello, {currentUser.name}!</h1>
              <p className="text-indigo-100 opacity-90 max-w-xl">
                Your AI transcription workspace is ready. You have transcribed {history.length} recordings this week.
              </p>
              <div className="flex flex-wrap gap-4 mt-8">
                <button 
                  onClick={() => setView(AppView.LIVE)}
                  className="bg-white text-indigo-600 font-bold px-6 py-3 rounded-xl hover:bg-indigo-50 transition-colors flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                  Start Live Session
                </button>
                <button 
                  onClick={() => setView(AppView.UPLOAD)}
                  className="bg-indigo-500/30 backdrop-blur text-white border border-indigo-400 font-bold px-6 py-3 rounded-xl hover:bg-indigo-500/50 transition-colors flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                  Upload File
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-800">Recent Transcriptions</h2>
                  <button className="text-sm font-medium text-indigo-600 hover:text-indigo-800">View All</button>
                </div>

                {history.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                    {history.slice(0, 5).map(record => (
                      <div key={record.id} className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-300 transition-all cursor-pointer group shadow-sm hover:shadow-md">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${record.type === 'live' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                              {record.type === 'live' ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                              ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
                              )}
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{record.title}</h3>
                              <p className="text-xs text-slate-400">{new Date(record.date).toLocaleString()}</p>
                            </div>
                          </div>
                          <button className="text-slate-300 hover:text-slate-600 transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" /></svg>
                          </button>
                        </div>
                        <p className="text-sm text-slate-500 line-clamp-2">
                          {record.content}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center text-slate-400">
                    <p>No recordings yet. Start your first transcription!</p>
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <h2 className="text-xl font-bold text-slate-800">Quick Stats</h2>
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                  <div>
                    <p className="text-sm text-slate-400 mb-1">Total Words AI-Processed</p>
                    <p className="text-3xl font-bold text-slate-900">
                      {history.reduce((acc, curr) => acc + curr.content.split(/\s+/).length, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="pt-6 border-t border-slate-100">
                    <p className="text-sm text-slate-400 mb-1">Time Saved (Est.)</p>
                    <p className="text-3xl font-bold text-slate-900">
                      {Math.ceil(history.length * 0.5)} Hours
                    </p>
                  </div>
                  <div className="pt-6 border-t border-slate-100">
                    <p className="text-sm text-slate-400 mb-1">Average Accuracy</p>
                    <p className="text-3xl font-bold text-green-500">99.2%</p>
                  </div>
                </div>

                <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-lg shadow-indigo-100">
                  <h3 className="font-bold text-lg mb-2">Audio To Text Premium</h3>
                  <p className="text-indigo-100 text-sm mb-4">Unlock 4K audio processing and infinite storage.</p>
                  <button className="w-full bg-white text-indigo-600 font-bold py-2 rounded-xl text-sm">Upgrade Now</button>
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <Layout 
      activeView={view} 
      onViewChange={setView} 
      onLogout={handleLogout}
      user={currentUser}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;
