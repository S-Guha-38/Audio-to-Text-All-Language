
import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { fileToBase64 } from '../utils/audio';

interface FileTranscriberProps {
  onTranscriptionComplete: (text: string, fileName: string) => void;
}

export const FileTranscriber: React.FC<FileTranscriberProps> = ({ onTranscriptionComplete }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 20 * 1024 * 1024) { // 20MB limit
        setError("File is too large. Please select a file under 20MB.");
        return;
      }
      setSelectedFile(file);
    }
  };

  const processAudio = async () => {
    if (!selectedFile) return;
    
    setIsProcessing(true);
    setProgress(10);
    setError(null);
    
    try {
      const base64Audio = await fileToBase64(selectedFile);
      setProgress(40);

      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API key is missing.");
      }

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: selectedFile.type || 'audio/mpeg',
                  data: base64Audio
                }
              },
              {
                text: "Transcribe this audio file accurately and verbatim. Provide only the text transcription without any introductory or concluding remarks. If there are multiple speakers, label them as 'Speaker 1', 'Speaker 2', etc."
              }
            ]
          }
        ]
      });

      setProgress(90);
      const text = response.text;
      if (!text) {
        throw new Error("The AI returned an empty response.");
      }
      
      onTranscriptionComplete(text, selectedFile.name);
      setIsProcessing(false);
      setSelectedFile(null);
      setProgress(0);
    } catch (err: any) {
      console.error('File transcription error:', err);
      setError(err.message || 'An error occurred during transcription. Please try a different audio format.');
      setIsProcessing(false);
      setProgress(0);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm h-full flex flex-col">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">Audio File Upload</h2>
        <p className="text-sm text-slate-500">Fast batch transcription for existing recordings</p>
      </div>

      <div className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 transition-colors ${error ? 'border-red-200 bg-red-50/30' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'}`}>
        {!isProcessing ? (
          <>
            <input 
              type="file" 
              id="audio-upload" 
              accept="audio/*" 
              className="hidden" 
              onChange={handleFileChange}
            />
            <label 
              htmlFor="audio-upload"
              className="flex flex-col items-center cursor-pointer group"
            >
              <div className={`w-16 h-16 bg-white rounded-2xl flex items-center justify-center border shadow-sm transition-all mb-4 ${error ? 'text-red-400 border-red-100' : 'text-slate-400 border-slate-100 group-hover:text-indigo-600 group-hover:shadow-md'}`}>
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
              </div>
              <p className={`font-semibold ${error ? 'text-red-600' : 'text-slate-700'}`}>
                {selectedFile ? selectedFile.name : 'Click to select audio file'}
              </p>
              <p className="text-xs text-slate-400 mt-1">MP3, WAV, M4A supported (Max 20MB)</p>
            </label>

            {error && (
              <p className="mt-4 text-sm text-red-500 font-medium text-center">{error}</p>
            )}

            {selectedFile && !error && (
              <button
                onClick={processAudio}
                className="mt-8 bg-indigo-600 text-white font-bold px-8 py-3 rounded-xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all"
              >
                Start Transcription
              </button>
            )}
          </>
        ) : (
          <div className="w-full max-w-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-indigo-600 animate-pulse">Processing Audio...</span>
              <span className="text-sm font-medium text-slate-400">{progress}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-indigo-600 h-full transition-all duration-500 rounded-full" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-center text-xs text-slate-400 mt-4 italic">
              AI is analyzing your audio file. Large files may take a minute.
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4">
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase mb-1">Speaker Detection</p>
          <p className="text-sm text-slate-600 font-medium">Auto-labeling enabled</p>
        </div>
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase mb-1">Quality Level</p>
          <p className="text-sm text-slate-600 font-medium">Standard High Fidelity</p>
        </div>
      </div>
    </div>
  );
};
