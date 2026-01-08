
import React, { useState, useEffect, useRef } from 'react';
import { User, Transaction, AccountBalance, VoiceCommandResponse, IntentType } from '../types';
import { processVoiceCommand } from '../services/geminiService';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [balance, setBalance] = useState<AccountBalance>({ checking: 12450.80, savings: 45200.00 });
  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: '1', date: '2023-11-20', amount: -45.00, description: 'Amazon.com', category: 'Shopping' },
    { id: '2', date: '2023-11-19', amount: -12.50, description: 'Starbucks', category: 'Food' },
    { id: '3', date: '2023-11-18', amount: 2500.00, description: 'Salary Deposit', category: 'Transfer' },
  ]);
  const [isListening, setIsListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [lastResponse, setLastResponse] = useState<VoiceCommandResponse | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pendingSensitive, setPendingSensitive] = useState<{intent: string, amount: number} | null>(null);

  const mediaRecorder = useRef<MediaRecorder | null>(null);

  const startListening = async () => {
    setError(null);
    setLastResponse(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      mediaRecorder.current.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.current.onstop = async () => {
        setProcessing(true);
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          try {
            const result = await processVoiceCommand(base64, user.enrollmentSamples, history);
            
            // SECURITY CHECK: Similarity Threshold >= 0.75
            if (result.confidence < 0.75 || !result.isVerified) {
              setError("Access Denied – Unauthorized Voice");
              setProcessing(false);
              return;
            }

            // BEHAVIORAL CHECK
            if (result.behaviorScore < 0.5) {
              setError("Suspicious Activity Detected – Transaction Blocked");
              setProcessing(false);
              return;
            }

            setLastResponse(result);
            setHistory(prev => [...prev.slice(-10), result.intent]);

            // Intent Execution logic
            if (result.intent === IntentType.TRANSFER_FUNDS && result.isSensitive) {
              setPendingSensitive({ intent: result.intent, amount: 500 }); // Demo amount
            }
          } catch (e) {
            setError("Communication failure with authentication server.");
          }
          setProcessing(false);
        };
      };

      mediaRecorder.current.start();
      setIsListening(true);
    } catch (err) {
      setError("Mic error.");
    }
  };

  const stopListening = () => {
    if (mediaRecorder.current && mediaRecorder.current.state === 'recording') {
      mediaRecorder.current.stop();
      mediaRecorder.current.stream.getTracks().forEach(t => t.stop());
      setIsListening(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold">FV</div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">FinVoice Pro</h1>
            <p className="text-xs text-green-500 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              Biometric Secured
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">{user.name}</p>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
          <button 
            onClick={onLogout}
            className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Balances & History */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-6 rounded-3xl text-white shadow-xl shadow-indigo-600/20">
              <p className="text-indigo-100 text-sm font-medium opacity-80 mb-1">Checking Balance</p>
              <h2 className="text-3xl font-bold">${balance.checking.toLocaleString()}</h2>
              <div className="mt-4 flex justify-between items-end">
                <p className="text-xs text-indigo-200">**** 4421</p>
                <div className="w-10 h-6 bg-white/20 rounded-md" />
              </div>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <p className="text-slate-400 text-sm font-medium mb-1">Savings Account</p>
              <h2 className="text-3xl font-bold text-slate-800">${balance.savings.toLocaleString()}</h2>
              <div className="mt-4 flex justify-between items-end">
                <p className="text-xs text-slate-300">**** 9081</p>
                <div className="w-10 h-6 bg-slate-100 rounded-md" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-800">Recent Transactions</h3>
              <button className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">See All</button>
            </div>
            <div className="divide-y divide-slate-50">
              {transactions.map(tx => (
                <div key={tx.id} className="p-4 hover:bg-slate-50 transition-colors flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.amount < 0 ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tx.amount < 0 ? "M16 17l-4 4m0 0l-4-4m4 4V3" : "M8 7l4-4m0 0l4 4m-4-4v18"} />
                      </svg>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{tx.description}</p>
                      <p className="text-xs text-slate-400">{tx.date} • {tx.category}</p>
                    </div>
                  </div>
                  <p className={`font-bold ${tx.amount < 0 ? 'text-slate-800' : 'text-green-500'}`}>
                    {tx.amount < 0 ? `-$${Math.abs(tx.amount).toFixed(2)}` : `+$${tx.amount.toFixed(2)}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Voice Assistant */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col min-h-[500px]">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-800">Voice Assistant</h3>
                <div className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold uppercase">Ready</div>
              </div>

              {/* Interaction Display */}
              <div className="space-y-4 mb-8">
                {error && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm flex gap-3 animate-in slide-in-from-top duration-300">
                    <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    <div>
                      <p className="font-bold">Security Alert</p>
                      <p className="opacity-80">{error}</p>
                    </div>
                  </div>
                )}

                {processing && (
                  <div className="flex justify-center py-10">
                    <div className="flex gap-1 items-center">
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce" />
                    </div>
                    <span className="ml-3 text-xs text-indigo-600 font-medium">Verifying Voice Biometrics...</span>
                  </div>
                )}

                {lastResponse && (
                  <div className="space-y-4 animate-in fade-in zoom-in duration-300">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">You said:</p>
                      <p className="text-slate-800 text-sm">"{lastResponse.text}"</p>
                    </div>
                    <div className="bg-indigo-600 p-4 rounded-2xl text-white shadow-lg shadow-indigo-600/20">
                      <p className="text-[10px] text-indigo-200 font-bold uppercase tracking-wider mb-1">FinVoice:</p>
                      <p className="text-sm leading-relaxed">{lastResponse.response}</p>
                    </div>
                    
                    {/* Security Stats */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-50 p-2 rounded-xl text-center">
                        <p className="text-[9px] text-slate-400 font-bold uppercase">Biometric Match</p>
                        <p className="text-xs font-bold text-green-500">{(lastResponse.confidence * 100).toFixed(0)}%</p>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-xl text-center">
                        <p className="text-[9px] text-slate-400 font-bold uppercase">Behavior Sync</p>
                        <p className="text-xs font-bold text-indigo-500">{(lastResponse.behaviorScore * 100).toFixed(0)}%</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {pendingSensitive && (
                  <div className="mt-6 p-4 border-2 border-amber-200 bg-amber-50 rounded-2xl">
                    <p className="text-amber-800 font-bold text-sm mb-2">High-Value Transaction Confirmation</p>
                    <p className="text-xs text-amber-700 mb-4">You are about to transfer funds. Please confirm this action.</p>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          setPendingSensitive(null);
                          setLastResponse(null);
                          setTransactions(prev => [{
                            id: Date.now().toString(),
                            date: new Date().toISOString().split('T')[0],
                            amount: -500,
                            description: 'Transfer Out',
                            category: 'Transfer'
                          }, ...prev]);
                          setBalance(b => ({ ...b, checking: b.checking - 500 }));
                        }}
                        className="flex-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-2 rounded-lg"
                      >
                        Authorize
                      </button>
                      <button 
                        onClick={() => setPendingSensitive(null)}
                        className="flex-1 bg-white border border-amber-200 text-amber-800 text-xs font-bold py-2 rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Mic Controls */}
            <div className="flex flex-col items-center gap-4 mt-auto pt-6 border-t border-slate-100">
              <button 
                onMouseDown={startListening}
                onMouseUp={stopListening}
                onMouseLeave={stopListening}
                disabled={processing || !!pendingSensitive}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${isListening ? 'bg-indigo-500 scale-110 shadow-2xl shadow-indigo-500/50' : 'bg-slate-900 hover:bg-black text-white shadow-xl disabled:opacity-30'}`}
              >
                {isListening ? (
                  <div className="flex gap-1 items-end h-6">
                    <div className="w-1 bg-white h-4 animate-[pulse_1s_ease-in-out_infinite]" />
                    <div className="w-1 bg-white h-6 animate-[pulse_1.2s_ease-in-out_infinite]" />
                    <div className="w-1 bg-white h-3 animate-[pulse_0.8s_ease-in-out_infinite]" />
                    <div className="w-1 bg-white h-5 animate-[pulse_1.1s_ease-in-out_infinite]" />
                  </div>
                ) : (
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-20a3 3 0 00-3 3v8a3 3 0 006 0V5a3 3 0 00-3-3z" />
                  </svg>
                )}
              </button>
              <div className="text-center">
                <p className="text-sm font-bold text-slate-800">{isListening ? "Listening..." : "Hold to speak"}</p>
                <p className="text-[10px] text-slate-400 font-medium max-w-[180px]">Commands: Balance, Transactions, Summary, Transfer...</p>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      {/* Sticky Call-to-Action Mobile Footer */}
      <div className="lg:hidden sticky bottom-6 mx-auto px-6 w-full max-w-sm pointer-events-none">
        <div className="bg-white/80 backdrop-blur-md border border-slate-200 p-4 rounded-3xl shadow-2xl flex justify-center pointer-events-auto">
           <button 
             onMouseDown={startListening}
             onMouseUp={stopListening}
             className="w-full bg-slate-900 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-3 active:scale-95 transition-all"
           >
             <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-20a3 3 0 00-3 3v8a3 3 0 006 0V5a3 3 0 00-3-3z" /></svg>
             Hold to Assistant
           </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
