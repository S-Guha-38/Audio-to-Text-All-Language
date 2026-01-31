
import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { encode } from '../utils/audio';

interface LiveTranscriberProps {
  onTranscriptionComplete: (text: string) => void;
}

export const LiveTranscriber: React.FC<LiveTranscriberProps> = ({ onTranscriptionComplete }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const transcriptionBuffer = useRef('');

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    setStatus('idle');
    
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    sessionPromiseRef.current = null;

    if (transcriptionBuffer.current.trim()) {
      onTranscriptionComplete(transcriptionBuffer.current.trim());
    }
  }, [onTranscriptionComplete]);

  const startRecording = async () => {
    try {
      setErrorMessage('');
      setStatus('connecting');
      setIsRecording(true);
      transcriptionBuffer.current = '';
      setTranscription('');

      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API Key is missing. Please check your environment configuration.");
      }

      const ai = new GoogleGenAI({ apiKey });
      
      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = inputAudioContext;
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setStatus('listening');
            const source = inputAudioContext.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            processorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob: Blob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle user's speech transcription
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              if (text) {
                transcriptionBuffer.current += text;
                setTranscription(prev => prev + text);
              }
            }
            // Handle model's speech transcription (if it talks back)
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              if (text) {
                transcriptionBuffer.current += text;
                setTranscription(prev => prev + text);
              }
            }
          },
          onerror: (e) => {
            console.error('Gemini Live error:', e);
            setStatus('error');
            setErrorMessage('Connection error. Please try again.');
            stopRecording();
          },
          onclose: () => {
            console.log('Gemini Live session closed');
            stopRecording();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: 'You are a professional silent transcriptionist. Listen to the user audio and provide real-time transcription through the inputAudioTranscription channel. Do not speak back unless absolutely necessary to clarify noise.'
        }
      });

      sessionPromiseRef.current = sessionPromise;
    } catch (err: any) {
      console.error('Failed to start recording:', err);
      setStatus('error');
      setErrorMessage(err.message || 'Failed to access microphone or connect to AI.');
      setIsRecording(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Live Transcription</h2>
          <p className="text-sm text-slate-500">Real-time low-latency speech processing</p>
        </div>
        <div className="flex items-center gap-3">
          {status === 'listening' && (
            <span className="flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold animate-pulse">
              <span className="w-2 h-2 bg-red-600 rounded-full"></span>
              REC
            </span>
          )}
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
              isRecording 
                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' 
                : 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95'
            }`}
          >
            {isRecording ? (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[300px] bg-slate-50 rounded-2xl p-6 relative overflow-y-auto font-mono text-sm leading-relaxed text-slate-700 border border-slate-100">
        {status === 'connecting' && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm z-10">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-600 font-medium">Establishing connection...</p>
            </div>
          </div>
        )}
        
        {status === 'error' && (
          <div className="bg-red-50 border border-red-100 text-red-700 p-4 rounded-xl mb-4 text-center">
            {errorMessage}
          </div>
        )}

        {!transcription && !isRecording && status !== 'error' && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <svg className="w-12 h-12 mb-3 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
            <p>Click the microphone to start transcribing</p>
          </div>
        )}

        {transcription}
        
        {isRecording && status === 'listening' && (
          <span className="inline-block w-1.5 h-5 bg-indigo-600 ml-1 animate-pulse align-middle"></span>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <span className="text-xs text-slate-400">
          Powered by Gemini 2.5 Flash Native Audio
        </span>
        <button 
          disabled={!transcription}
          onClick={() => {
            navigator.clipboard.writeText(transcription);
            alert('Copied to clipboard!');
          }}
          className="text-xs font-bold text-indigo-600 uppercase tracking-wider hover:text-indigo-800 disabled:opacity-50"
        >
          Copy All
        </button>
      </div>
    </div>
  );
};
