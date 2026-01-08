
import React, { useState, useRef } from 'react';
import { User } from '../types';
import { verifyEnrollment } from '../services/geminiService';

interface EnrollmentProps {
  user: User;
  onComplete: (user: User) => void;
  onCancel: () => void;
}

const Enrollment: React.FC<EnrollmentProps> = ({ user, onComplete, onCancel }) => {
  const [step, setStep] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const [samples, setSamples] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);

  const PHRASES = [
    "Verify my identity with my unique voice profile.",
    "The sun is bright and my financial data is secure.",
    "Voice authentication is the key to my banking vault."
  ];

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      mediaRecorder.current.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.current.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          const isValid = await verifyEnrollment(base64);
          if (isValid) {
            const updatedSamples = [...samples, base64];
            setSamples(updatedSamples);
            if (step < 3) {
              setStep(step + 1);
            } else {
              onComplete({ ...user, isEnrolled: true, enrollmentSamples: updatedSamples });
            }
          } else {
            setError("Sample quality too low. Please speak clearly.");
          }
          setIsRecording(false);
        };
      };

      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (err) {
      setError("Microphone access denied.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && mediaRecorder.current.state === 'recording') {
      mediaRecorder.current.stop();
      mediaRecorder.current.stream.getTracks().forEach(t => t.stop());
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50">
      <div className="max-w-lg w-full bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Voice Enrollment</h2>
            <p className="text-slate-500">Step {step} of 3</p>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-red-500">Cancel</button>
        </div>

        <div className="mb-10 text-center">
          <div className="flex justify-center mb-6">
            {[1, 2, 3].map(i => (
              <div 
                key={i} 
                className={`w-3 h-3 rounded-full mx-1 transition-all duration-500 ${step >= i ? 'bg-indigo-600 w-8' : 'bg-slate-200'}`} 
              />
            ))}
          </div>
          <p className="text-sm text-slate-400 mb-2 font-medium uppercase tracking-widest">Please read aloud:</p>
          <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-200 min-h-[100px] flex items-center justify-center">
             <span className="text-xl font-medium text-slate-800 italic">"{PHRASES[step-1]}"</span>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-lg text-sm flex items-center gap-2">
             <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
             {error}
          </div>
        )}

        <div className="flex flex-col items-center gap-6">
          <button 
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onMouseLeave={stopRecording}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 scale-110 shadow-2xl shadow-red-500/50' : 'bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-600/30'}`}
          >
            {isRecording ? (
              <div className="w-8 h-8 bg-white rounded-md animate-pulse" />
            ) : (
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-20a3 3 0 00-3 3v8a3 3 0 006 0V5a3 3 0 00-3-3z" />
              </svg>
            )}
          </button>
          <p className="text-sm font-medium text-slate-500">
            {isRecording ? "Listening..." : "Hold to Record"}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Enrollment;
