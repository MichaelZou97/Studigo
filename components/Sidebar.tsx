import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  BookOpen, 
  Calendar, 
  Calculator, 
  MessageSquare, 
  Image as ImageIcon, 
  GraduationCap,
  Settings,
  LogIn
} from 'lucide-react';
import { NavigationItem } from '../types';

interface SidebarProps {
  activeItem: NavigationItem;
  onNavigate: (item: NavigationItem) => void;
  isSignedIn: boolean;
  onOpenAuth: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeItem, onNavigate, isSignedIn, onOpenAuth }) => {
  const menuItems = [
    { id: NavigationItem.DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { id: NavigationItem.MISTAKE_NOTEBOOK, icon: BookOpen, label: 'Mistake Notebook' },
    { id: NavigationItem.TASK_PLANNER, icon: Calendar, label: 'Task Planner' },
    { id: NavigationItem.GPA_CALCULATOR, icon: Calculator, label: 'GPA Calculator' },
    { id: NavigationItem.AI_TUTOR_CHAT, icon: MessageSquare, label: 'AI Tutor Chat' },
    { id: NavigationItem.VISUAL_AIDS, icon: ImageIcon, label: 'Visual Aids' },
  ];

  // User Profile State
  const [profile, setProfile] = useState({ 
    name: localStorage.getItem('ek_settings_name') || 'Guest Student', 
    major: localStorage.getItem('ek_settings_major') || 'Computer Science' 
  });

  // Listen for profile updates from Settings component
  useEffect(() => {
    const handleUpdate = () => {
      setProfile({
        name: localStorage.getItem('ek_settings_name') || 'Guest Student',
        major: localStorage.getItem('ek_settings_major') || 'Computer Science' 
      });
    };

    window.addEventListener('profile-update', handleUpdate);
    return () => window.removeEventListener('profile-update', handleUpdate);
  }, []);

  return (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full flex-shrink-0 border-r border-slate-800">
      {/* Logo */}
      <div className="h-20 flex items-center justify-between px-6 border-b border-slate-800">
        <div className="flex items-center gap-3 text-white">
          <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-900/20">
            <GraduationCap size={24} />
          </div>
          <span className="text-xl font-bold tracking-tight">Studigo</span>
        </div>
        {!isSignedIn && (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            Demo
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = activeItem === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
                isActive 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30' 
                  : 'hover:bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <item.icon size={20} className={`transition-colors ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}`} />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User Profile + Sign In / Switch Account */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        <button 
          onClick={() => onNavigate(NavigationItem.SETTINGS)}
          className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-all ${
            activeItem === NavigationItem.SETTINGS ? 'bg-slate-800' : 'hover:bg-slate-800/50'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-md flex-shrink-0">
            {profile.name.charAt(0)}
          </div>
          <div className="overflow-hidden text-left flex-1">
            <p className="text-sm font-semibold text-white truncate">{profile.name}</p>
            <div className="flex items-center justify-between gap-1">
              <p className="text-xs text-slate-500 truncate">{profile.major}</p>
              <Settings size={12} className="text-slate-500 flex-shrink-0" />
            </div>
          </div>
        </button>

        <button
          onClick={onOpenAuth}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800/80 hover:bg-slate-800 hover:text-white border border-slate-700/70 transition-colors"
        >
          <LogIn size={14} />
          <span>{isSignedIn ? 'Switch Account' : 'Sign In'}</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;