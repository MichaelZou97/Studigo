import React, { useState, useEffect } from 'react';
import { CreditCard, Crown, Bell, Lock, User, CheckCircle2, Globe, Mail, Save, AlertCircle, ChevronRight, GraduationCap, Power } from 'lucide-react';

// --- Visual Effect Component: Green Fireworks ---
const GreenFireworks = () => {
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none z-50">
      <style>
        {`
          @keyframes firework-burst {
            0% { transform: translate(0, 0) scale(1); opacity: 1; }
            50% { opacity: 1; }
            100% { transform: translate(var(--tx), var(--ty)) scale(0.5); opacity: 0; }
          }
        `}
      </style>
      {[...Array(24)].map((_, i) => {
        const angle = (i / 24) * 360;
        const velocity = 40 + Math.random() * 50; 
        const rad = angle * Math.PI / 180;
        const tx = Math.cos(rad) * velocity + 'px';
        const ty = Math.sin(rad) * velocity + 'px';
        const delay = Math.random() * 0.2;
        const color = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#bbf7d0' : '#86efac';
        const size = 3 + Math.random() * 3;
        
        return (
          <div
            key={i}
            className="absolute rounded-full shadow-sm"
            style={{
              width: size,
              height: size,
              backgroundColor: color,
              '--tx': tx,
              '--ty': ty,
              animation: `firework-burst 1s cubic-bezier(0, 0.9, 0.57, 1) forwards`,
              animationDelay: `${delay}s`,
            } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
};

interface SettingsProps {
  isSignedIn?: boolean;
  onOpenAuth?: () => void;
  onLogout?: () => void;
}

const Settings: React.FC<SettingsProps> = ({ isSignedIn, onOpenAuth, onLogout }) => {
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // State for fields - Initialize from localStorage or defaults
  const [fullName, setFullName] = useState(() => localStorage.getItem('ek_settings_name') || "Student User");
  const [major, setMajor] = useState(() => localStorage.getItem('ek_settings_major') || "Computer Science");
  const [email, setEmail] = useState(() => localStorage.getItem('ek_settings_email') || "student@university.edu");
  const [language, setLanguage] = useState(() => localStorage.getItem('ek_settings_lang') || "English (US)");
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('ek_settings_notif');
    return saved ? JSON.parse(saved) : {
      push: true,
      smartDDL: true,
      emailDigest: false
    };
  });

  // Handler for text inputs
  const handleTextChange = (setter: React.Dispatch<React.SetStateAction<string>>, value: string) => {
    setter(value);
    setHasChanges(true);
    setIsSaved(false); // Reset saved state if user edits again
  };

  // Handler for toggles
  const handleToggle = (key: keyof typeof notifications) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
    setHasChanges(true);
    setIsSaved(false);
  };

  const handleSave = () => {
    setIsSaving(true);
    
    // Save all settings to localStorage
    localStorage.setItem('ek_settings_name', fullName);
    localStorage.setItem('ek_settings_major', major);
    localStorage.setItem('ek_settings_email', email);
    localStorage.setItem('ek_settings_lang', language);
    localStorage.setItem('ek_settings_notif', JSON.stringify(notifications));

    // Dispatch event for other components (like Sidebar) to update
    window.dispatchEvent(new Event('profile-update'));

    // UX Sequence: Saving (Spin) -> Saved (Check) -> Hide
    setTimeout(() => {
      setIsSaving(false);
      setIsSaved(true); // Show success state
      
      // Keep "Saved" message visible for 2.5 seconds to allow fireworks to play out
      setTimeout(() => {
        setIsSaved(false);
        setHasChanges(false);
      }, 2500);
    }, 800); // Short delay for saving spinner feel
  };

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col bg-slate-50 relative">
      
      {/* Dynamic Save Reminder - Top Right */}
      <div className={`absolute top-6 right-8 z-50 transition-all duration-300 transform ${hasChanges || isSaved ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0 pointer-events-none'}`}>
        <button 
          onClick={handleSave}
          disabled={isSaving || isSaved}
          className={`
            relative overflow-visible pl-4 pr-5 py-2.5 rounded-full shadow-lg flex items-center gap-2 font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-100 disabled:scale-100
            ${isSaved 
              ? 'bg-green-500 text-white shadow-green-200' 
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'}
          `}
        >
          {isSaving ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Saving...</span>
            </>
          ) : isSaved ? (
            <>
              <CheckCircle2 size={18} />
              <span>Changes Saved</span>
              <GreenFireworks />
            </>
          ) : (
            <>
              <Save size={18} />
              <span>Save Changes</span>
              <span className="ml-1 w-2 h-2 rounded-full bg-red-400 animate-pulse border border-indigo-600"></span>
            </>
          )}
        </button>
      </div>

      <header className="px-8 py-6 bg-white border-b border-slate-200 flex-shrink-0">
        <h1 className="text-3xl font-bold text-slate-800">Settings</h1>
        <p className="text-slate-500 mt-1">Manage your account, preferences, and subscription.</p>
      </header>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl mx-auto space-y-8 pb-4">

          {/* Account Settings */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden group hover:border-indigo-200 transition-colors">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User size={18} className="text-slate-500" />
                <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Account Settings</h2>
              </div>
              
              {/* Auth Action (Header) */}
              {isSignedIn && onLogout ? (
                <button 
                  onClick={onLogout}
                  className="group flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all font-bold text-xs"
                >
                  <div className="w-6 h-6 rounded-md bg-white border border-slate-200 group-hover:border-red-200 group-hover:bg-red-100 flex items-center justify-center transition-colors shadow-sm">
                    <Power size={12} className="text-slate-400 group-hover:text-red-500 transition-colors" />
                  </div>
                  Log Out
                </button>
              ) : onOpenAuth ? (
                <button 
                  onClick={onOpenAuth}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-all font-bold text-xs"
                >
                  Sign In / Create Account
                </button>
              ) : null}
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Full Name</label>
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => handleTextChange(setFullName, e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Major / Program</label>
                  <div className="relative">
                     <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                     <input 
                      type="text" 
                      value={major}
                      onChange={(e) => handleTextChange(setMajor, e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                   <label className="text-sm font-medium text-slate-700">Email Address</label>
                   <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input 
                        type="email" 
                        value={email}
                        onChange={(e) => handleTextChange(setEmail, e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" 
                      />
                   </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Language</label>
                  <div className="relative max-w-xs">
                     <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                     <select 
                       value={language}
                       onChange={(e) => handleTextChange(setLanguage, e.target.value)}
                       className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none appearance-none transition-all cursor-pointer hover:bg-slate-100"
                     >
                       <option>English (US)</option>
                       <option>Chinese (Simplified)</option>
                       <option>Spanish</option>
                     </select>
                     <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 rotate-90" size={16} />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Notifications */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden group hover:border-indigo-200 transition-colors">
             <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <Bell size={18} className="text-slate-500" />
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Notifications</h2>
            </div>
            <div className="divide-y divide-slate-100">
               <div 
                 className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer select-none active:bg-slate-100"
                 onClick={() => handleToggle('push')}
               >
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Push Notifications</h4>
                  <p className="text-xs text-slate-500 mt-1">Receive alerts for upcoming deadlines and review sessions.</p>
                </div>
                <div className={`w-12 h-6 rounded-full relative transition-colors duration-200 ${notifications.push ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${notifications.push ? 'translate-x-7' : 'translate-x-1'}`}></div>
                </div>
              </div>
              
              <div 
                className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer select-none active:bg-slate-100"
                 onClick={() => handleToggle('smartDDL')}
              >
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Smart DDL Reminders</h4>
                  <p className="text-xs text-slate-500 mt-1">Automatically notify you 3 days before major assignments.</p>
                </div>
                 <div className={`w-12 h-6 rounded-full relative transition-colors duration-200 ${notifications.smartDDL ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${notifications.smartDDL ? 'translate-x-7' : 'translate-x-1'}`}></div>
                </div>
              </div>

               <div 
                 className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer select-none active:bg-slate-100"
                 onClick={() => handleToggle('emailDigest')}
               >
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Email Digest</h4>
                  <p className="text-xs text-slate-500 mt-1">Weekly summary of your study progress and GPA trends.</p>
                </div>
                 <div className={`w-12 h-6 rounded-full relative transition-colors duration-200 ${notifications.emailDigest ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${notifications.emailDigest ? 'translate-x-7' : 'translate-x-1'}`}></div>
                </div>
              </div>
            </div>
          </section>
          
           {/* Study Tools Configuration */}
           <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden group hover:border-indigo-200 transition-colors">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <Lock size={18} className="text-slate-500" />
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Study Tools</h2>
            </div>
            <div className="p-6 flex items-center justify-between bg-slate-50/50">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-800">Spaced Repetition (Ebbinghaus)</h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-100 text-yellow-700 border border-yellow-200">PRO</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Enable algorithmic review scheduling for your mistake notebook.</p>
                </div>
                <button className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline">
                  Upgrade to Enable
                </button>
              </div>
          </section>

          {/* Subscription Section (Bottom) */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                Current: Free Plan
              </span>
            </div>
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <CreditCard size={18} className="text-slate-500" />
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Subscription Plan</h2>
            </div>
            
            <div className="p-6">
              <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-xl p-8 text-white relative overflow-hidden shadow-inner">
                {/* Background Pattern */}
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500 rounded-full opacity-10 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 bg-purple-500 rounded-full opacity-10 blur-3xl"></div>
                
                <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <Crown className="text-yellow-400 fill-yellow-400 animate-pulse" size={28} />
                      <h3 className="text-2xl font-bold">Upgrade to Studigo Pro</h3>
                    </div>
                    <p className="text-indigo-200 max-w-md">
                      Unlock unlimited Mistake Notebook storage, advanced AI Tutor queries, and smart DDL breakdown.
                    </p>
                    <div className="mt-6 space-y-2">
                      <div className="flex items-center gap-2 text-sm text-indigo-100">
                        <CheckCircle2 size={16} className="text-green-400" /> <span>Unlimited Past Paper uploads</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-indigo-100">
                        <CheckCircle2 size={16} className="text-green-400" /> <span>Advanced Spaced Repetition Algorithm</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 min-w-[200px]">
                    <button className="w-full py-3 px-4 bg-white text-indigo-900 rounded-lg font-bold hover:bg-indigo-50 transition-all hover:scale-105 active:scale-95 shadow-lg">
                      ¥15 / Month
                    </button>
                    <button className="w-full py-3 px-4 bg-indigo-600/50 text-white border border-indigo-400/30 rounded-lg font-semibold hover:bg-indigo-600/70 transition-all hover:scale-105 active:scale-95">
                      ¥49 Lifetime Access
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="text-center pt-3 border-t border-slate-200 mt-4">
             <p className="text-[10px] text-slate-300 opacity-80">© 2026 Studigo. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;