import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import GPASimulator from './components/GPASimulator';
import MistakeNotebook from './components/MistakeNotebook';
import TaskPlanner from './components/TaskPlanner';
import Settings from './components/Settings';
import AITutorChat from './components/AITutorChat';
import VisualAids from './components/VisualAids';
import Auth from './components/Auth';
import { NavigationItem, GlobalSemesterInfo } from './types';
import { seedDemoWorkspace } from './utils/demoSeed';

// Pre-populate realistic university demo data in localStorage on first visit
seedDemoWorkspace();

const App: React.FC = () => {
  const [isSignedIn, setIsSignedIn] = useState<boolean>(() => Boolean(localStorage.getItem('ek_auth_token')));
  const [showAuth, setShowAuth] = useState<boolean>(false);
  const [activeItem, setActiveItem] = useState<NavigationItem>(NavigationItem.DASHBOARD);

  // Initialize shared semester state from localStorage or defaults
  const [semesterInfo, setSemesterInfo] = useState<GlobalSemesterInfo>(() => {
    try {
      const saved = localStorage.getItem('ek_semester_info');
      if (saved) {
        const parsed = JSON.parse(saved);
        
        // Auto-update week logic based on stored startDate
        if (parsed.startDate) {
           const startDate = new Date(parsed.startDate);
           const today = new Date();
           // Calculate difference in weeks
           const diffTime = today.getTime() - startDate.getTime();
           // 1 week = 7 * 24 * 60 * 60 * 1000 ms
           const diffWeeks = Math.floor(diffTime / 604800000);
           
           if (diffWeeks >= 0) {
             const calculatedWeek = diffWeeks + 1;
             const newWeek = Math.min(calculatedWeek, parsed.totalWeeks);
             
             return { ...parsed, currentWeek: newWeek };
           }
        }
        return parsed;
      }
    } catch (e) {}
    
    // Default fallback logic if nothing saved
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const defaultName = month <= 4 ? `Spring ${year}` : month <= 7 ? `Summer ${year}` : `Fall ${year}`;
    
    return {
      name: defaultName,
      currentWeek: 9,
      totalWeeks: 16,
      startDate: new Date().toISOString()
    };
  });

  // Persist changes
  useEffect(() => {
    localStorage.setItem('ek_semester_info', JSON.stringify(semesterInfo));
  }, [semesterInfo]);

  const handleLogin = () => {
    setIsSignedIn(true);
    setShowAuth(false);
    window.dispatchEvent(new Event('profile-update'));
  };

  const handleLogout = () => {
    localStorage.removeItem('ek_auth_token');
    setIsSignedIn(false);
    setActiveItem(NavigationItem.DASHBOARD);
    window.dispatchEvent(new Event('profile-update'));
  };

  if (showAuth) {
    return <Auth onLogin={handleLogin} onContinueAsGuest={() => setShowAuth(false)} />;
  }

  const renderContent = () => {
    switch (activeItem) {
      case NavigationItem.DASHBOARD:
        return (
          <Dashboard 
            onNavigate={setActiveItem} 
            semesterInfo={semesterInfo}
            onUpdateSemester={setSemesterInfo}
            isSignedIn={isSignedIn}
            onOpenAuth={() => setShowAuth(true)}
          />
        );
      case NavigationItem.GPA_CALCULATOR:
        return (
          <GPASimulator 
            defaultSemester={semesterInfo.name} 
          />
        );
      case NavigationItem.MISTAKE_NOTEBOOK:
        return <MistakeNotebook />;
      case NavigationItem.TASK_PLANNER:
        return <TaskPlanner />;
      case NavigationItem.AI_TUTOR_CHAT:
        return <AITutorChat />;
      case NavigationItem.VISUAL_AIDS:
        return <VisualAids />;
      case NavigationItem.SETTINGS:
        return (
          <Settings 
            isSignedIn={isSignedIn}
            onOpenAuth={() => setShowAuth(true)}
            onLogout={handleLogout} 
          />
        );
      default:
        return (
          <Dashboard 
            onNavigate={setActiveItem} 
            semesterInfo={semesterInfo}
            onUpdateSemester={setSemesterInfo}
            isSignedIn={isSignedIn}
            onOpenAuth={() => setShowAuth(true)}
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <Sidebar 
        activeItem={activeItem} 
        onNavigate={setActiveItem}
        isSignedIn={isSignedIn}
        onOpenAuth={() => setShowAuth(true)}
      />
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;