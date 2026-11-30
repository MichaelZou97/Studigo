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

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeItem, setActiveItem] = useState<NavigationItem>(NavigationItem.DASHBOARD);

  // Check for auth token on mount
  useEffect(() => {
    const token = localStorage.getItem('ek_auth_token');
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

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
             // Ensure we don't exceed totalWeeks + 1 (just to keep it sane, but allow seeing if it's over)
             // Actually, let's clamp it to totalWeeks for the display "Week X of Y" usually implies X <= Y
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
      currentWeek: 1,
      totalWeeks: 16,
      startDate: new Date().toISOString()
    };
  });

  // Persist changes
  useEffect(() => {
    localStorage.setItem('ek_semester_info', JSON.stringify(semesterInfo));
  }, [semesterInfo]);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('ek_auth_token');
    setIsAuthenticated(false);
    setActiveItem(NavigationItem.DASHBOARD); // Reset view
  };

  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} />;
  }

  const renderContent = () => {
    switch (activeItem) {
      case NavigationItem.DASHBOARD:
        return (
          <Dashboard 
            onNavigate={setActiveItem} 
            semesterInfo={semesterInfo}
            onUpdateSemester={setSemesterInfo}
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
        return <Settings onLogout={handleLogout} />;
      default:
        return (
          <Dashboard 
            onNavigate={setActiveItem} 
            semesterInfo={semesterInfo}
            onUpdateSemester={setSemesterInfo}
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <Sidebar activeItem={activeItem} onNavigate={setActiveItem} />
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;