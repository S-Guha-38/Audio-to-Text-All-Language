
import React from 'react';
import { AppView } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeView: AppView;
  onViewChange: (view: AppView) => void;
  onLogout: () => void;
  user: { name: string };
}

export const Layout: React.FC<LayoutProps> = ({ children, activeView, onViewChange, onLogout, user }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-200">
              A
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-800">Audio To Text <span className="text-indigo-600">With AI</span></span>
          </div>
          
          <nav className="hidden md:flex items-center gap-6">
            <button 
              onClick={() => onViewChange(AppView.DASHBOARD)}
              className={`text-sm font-medium transition-colors ${activeView === AppView.DASHBOARD ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'}`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => onViewChange(AppView.LIVE)}
              className={`text-sm font-medium transition-colors ${activeView === AppView.LIVE ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'}`}
            >
              Live Scribe
            </button>
            <button 
              onClick={() => onViewChange(AppView.UPLOAD)}
              className={`text-sm font-medium transition-colors ${activeView === AppView.UPLOAD ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'}`}
            >
              Upload Audio
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold">{user.name}</span>
              <button onClick={onLogout} className="text-xs text-slate-400 hover:text-red-500 transition-colors">Sign Out</button>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-medium">
              {user.name.charAt(0)}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-slate-400">
          &copy; 2024 Audio To Text With AI. Powered by Google Gemini.
        </div>
      </footer>
    </div>
  );
};
