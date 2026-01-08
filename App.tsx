
import React, { useState, useEffect } from 'react';
import { AppView, User } from './types';
import Auth from './components/Auth';
import Enrollment from './components/Enrollment';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<AppView>(AppView.AUTH);

  // Persistence logic (simulated production DB)
  useEffect(() => {
    const saved = localStorage.getItem('finvoice_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      setCurrentUser(parsed);
      if (parsed.isEnrolled) {
        setView(AppView.DASHBOARD);
      } else {
        setView(AppView.ENROLLMENT);
      }
    }
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('finvoice_user', JSON.stringify(user));
    if (user.isEnrolled) {
      setView(AppView.DASHBOARD);
    } else {
      setView(AppView.ENROLLMENT);
    }
  };

  const handleEnrollmentComplete = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    localStorage.setItem('finvoice_user', JSON.stringify(updatedUser));
    setView(AppView.DASHBOARD);
  };

  const handleLogout = () => {
    localStorage.removeItem('finvoice_user');
    setCurrentUser(null);
    setView(AppView.AUTH);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {view === AppView.AUTH && <Auth onLogin={handleLogin} />}
      {view === AppView.ENROLLMENT && currentUser && (
        <Enrollment 
          user={currentUser} 
          onComplete={handleEnrollmentComplete} 
          onCancel={handleLogout}
        />
      )}
      {view === AppView.DASHBOARD && currentUser && (
        <Dashboard 
          user={currentUser} 
          onLogout={handleLogout}
        />
      )}
    </div>
  );
};

export default App;
