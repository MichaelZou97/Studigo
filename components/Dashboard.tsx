import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Clock, 
  AlertCircle, 
  TrendingUp, 
  BookOpen, 
  ArrowRight, 
  CheckCircle2,
  Calendar,
  X,
  Save,
  Pencil,
  CheckSquare,
  GitBranch,
  LogIn
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { NavigationItem, Course, GlobalSemesterInfo, SavedConceptMap } from '../types';
import { calculateCumulativeGPA } from '../utils/gpa';

// --- Styles for Urgent Animation ---
const DashboardStyles = () => (
  <style>
    {`
      @keyframes urgent-border-flash {
        0% { border-color: #fee2e2; box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); background-color: rgba(254, 242, 242, 0.3); } 
        50% { border-color: #ef4444; box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.1); background-color: rgba(254, 242, 242, 0.6); }
        100% { border-color: #fee2e2; box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); background-color: rgba(254, 242, 242, 0.3); }
      }
      .urgent-flash {
        animation: urgent-border-flash 2s infinite ease-in-out;
      }
    `}
  </style>
);

// --- Urgent Icon Component ---
const UrgentIcon = () => (
  <div className="relative flex items-center justify-center w-4 h-4 ml-1.5 flex-shrink-0" title="Urgent Priority">
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
      <path d="M12.866 3.00017C12.481 2.3335 11.519 2.3335 11.134 3.00017L2.23397 18.4142C1.84897 19.0809 2.32997 19.9142 3.09997 19.9142H20.9C21.67 19.9142 22.151 19.0809 21.766 18.4142L12.866 3.00017Z" fill="#ef4444"/>
      <path d="M12 8V13" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="12" cy="16.5" r="1.5" fill="white"/>
    </svg>
  </div>
);

interface DashboardProps {
  onNavigate: (item: NavigationItem) => void;
  semesterInfo: GlobalSemesterInfo;
  onUpdateSemester: (info: GlobalSemesterInfo) => void;
  isSignedIn?: boolean;
  onOpenAuth?: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onNavigate, semesterInfo, onUpdateSemester, isSignedIn, onOpenAuth }) => {
  // --- Data State Initialization (Immediate Load) ---
  
  // 1. Courses & GPA
  const [courses, setCourses] = useState<Course[]>(() => {
    try {
      const saved = localStorage.getItem('ek_courses');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  
  const [cgpa, setCgpa] = useState<number>(() => {
    const maxGpa = Number(localStorage.getItem('ek_max_gpa') || 4);
    return calculateCumulativeGPA(courses, maxGpa);
  });

  const [gpaChange, setGpaChange] = useState<number>(0);

  const [yearlyGpaData, setYearlyGpaData] = useState<any[]>(() => {
    const maxGpa = Number(localStorage.getItem('ek_max_gpa') || 4);
    const uniqueYears = Array.from(new Set(courses.map(c => {
      const match = c.semester.match(/\d{4}/);
      return match ? match[0] : null;
    }).filter(Boolean))).sort();

    return uniqueYears.map(year => {
      const coursesInYear = courses.filter(c => c.semester.includes(year!));
      const annualGPA = calculateCumulativeGPA(coursesInYear, maxGpa);
      return { name: year, gpa: annualGPA };
    });
  });

  // 2. Tasks (Immediate Load to fix empty bug)
  const [tasks, setTasks] = useState<any[]>(() => {
    try {
      const savedTasks = localStorage.getItem('ek_tasks');
      if (savedTasks) {
        const parsedTasks = JSON.parse(savedTasks);
        
        // Filter for display list: Exclude 100% completed tasks
        const incompleteTasks = parsedTasks.filter((t: any) => {
          if (!t.subtasks || t.subtasks.length === 0) return true; // Keep tasks with no subtasks (assume pending)
          return !t.subtasks.every((st: any) => st.completed);
        });

        // Sort by due date
        incompleteTasks.sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
        return incompleteTasks;
      }
    } catch (e) { console.error(e); }
    return [];
  });

  // 3. Derived Task Stats
  const [urgentTaskCount, setUrgentTaskCount] = useState<number>(0);
  const [nextDeadline, setNextDeadline] = useState<any>(null);

  // 4. Mistakes & Concept Maps summary from localStorage
  const [mistakeStats] = useState<{ total: number; dueSoon: number }>(() => {
    try {
      const saved = localStorage.getItem('ek_mistakes');
      if (saved) {
        const parsed = JSON.parse(saved);
        const dueSoon = parsed.filter((m: any) => m.nextReview === 'Today' || m.nextReview === 'Tomorrow').length;
        return { total: parsed.length, dueSoon };
      }
    } catch {}
    return { total: 0, dueSoon: 0 };
  });

  const [conceptMaps] = useState<SavedConceptMap[]>(() => {
    try {
      const saved = localStorage.getItem('ek_concept_maps');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Edit Semester Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editSemesterName, setEditSemesterName] = useState(semesterInfo.name);
  const [editCurrentWeek, setEditCurrentWeek] = useState(semesterInfo.currentWeek);
  const [editTotalWeeks, setEditTotalWeeks] = useState(semesterInfo.totalWeeks);

  useEffect(() => {
    // Recalculate Urgency Stats based on loaded tasks (or full list from LS if needed)
    const now = new Date();
    let urgent = 0;
    let next: any = null;
    let minDiff = Infinity;

    tasks.forEach((t: any) => {
      const dueDate = new Date(t.dueDate);
      const diff = dueDate.getTime() - now.getTime();
      
      // Since 'tasks' state is already filtered for incomplete, we just check date
      if (diff > 0) {
          if (diff < 3 * 24 * 60 * 60 * 1000) urgent++;
          if (diff < minDiff) {
            minDiff = diff;
            next = t;
          }
      }
    });
    setUrgentTaskCount(urgent);
    setNextDeadline(next);

  }, [tasks]); 

  // --- Calculate GPA Change ---
  useEffect(() => {
    const maxGpa = Number(localStorage.getItem('ek_max_gpa') || 4);
    
    // 1. Current Total CGPA
    const currentTotalGpa = calculateCumulativeGPA(courses, maxGpa);
    
    // 2. Previous CGPA (All courses EXCEPT current semester)
    // We filter out courses that match the current semester name exactly.
    const prevCourses = courses.filter(c => c.semester !== semesterInfo.name);
    
    let diff = 0;
    if (prevCourses.length === 0) {
        // If there are no previous courses (1st semester), the change is effectively the full GPA
        diff = currentTotalGpa; 
    } else {
        const prevGpa = calculateCumulativeGPA(prevCourses, maxGpa);
        diff = currentTotalGpa - prevGpa;
    }
    
    setGpaChange(diff);
  }, [courses, semesterInfo.name]);

  const handleSaveSemesterInfo = () => {
    onUpdateSemester({
      ...semesterInfo,
      name: editSemesterName,
      currentWeek: Number(editCurrentWeek),
      totalWeeks: Number(editTotalWeeks),
    });
    setIsEditModalOpen(false);
  };

  const handleViewFullReport = () => {
    sessionStorage.setItem('gpa_scroll_target', 'breakdown');
    onNavigate(NavigationItem.GPA_CALCULATOR);
  };

  const getDaysLeft = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    // Reset hours to compare dates only
    d.setHours(0,0,0,0);
    now.setHours(0,0,0,0);
    const diff = d.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const calculateProgress = (subtasks: any[]) => {
    if (!subtasks || subtasks.length === 0) return 0;
    return Math.round((subtasks.filter((t: any) => t.completed).length / subtasks.length) * 100);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  // Mock Data fallback if empty
  const chartData = yearlyGpaData.length > 0 ? yearlyGpaData : [
    { name: '2023', gpa: 3.5 },
    { name: '2024', gpa: 3.8 },
  ];

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col bg-slate-50 relative">
      <DashboardStyles />
      
      {/* Edit Semester Modal */}
      {isEditModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95">
             <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
               <h3 className="text-lg font-bold text-slate-800">Edit Semester Info</h3>
               <button onClick={() => setIsEditModalOpen(false)}><X size={20} className="text-slate-400" /></button>
             </div>
             <div className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-bold text-slate-600">Semester Name</label>
                  <input 
                    type="text" 
                    value={editSemesterName} 
                    onChange={e => setEditSemesterName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-600">Current Week</label>
                    <input 
                      type="number" 
                      value={editCurrentWeek} 
                      onChange={e => setEditCurrentWeek(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-bold text-slate-600">Total Weeks</label>
                    <input 
                      type="number" 
                      value={editTotalWeeks} 
                      onChange={e => setEditTotalWeeks(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                </div>
                <button 
                  onClick={handleSaveSemesterInfo}
                  className="w-full py-2 bg-indigo-600 text-white font-bold rounded-lg mt-2 flex items-center justify-center gap-2"
                >
                  <Save size={18} /> Save Changes
                </button>
             </div>
          </div>
        </div>
      )}

      <header className="px-8 py-6 bg-white border-b border-slate-200 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              {getGreeting()}, {localStorage.getItem('ek_settings_name')?.split(' ')[0] || 'Student'}! 👋
            </h1>
            <p className="text-slate-500 mt-1">
              Today is {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div 
              onClick={() => setIsEditModalOpen(true)}
              className="hidden md:flex flex-col items-end cursor-pointer group"
            >
               <div className="bg-indigo-50 px-5 py-2 rounded-xl border border-indigo-100 group-hover:bg-indigo-100 group-hover:border-indigo-200 transition-all flex flex-col items-center shadow-sm">
                   <span className="text-sm font-bold text-indigo-900 uppercase tracking-wide leading-tight">
                      {semesterInfo.name}
                   </span>
                   <span className="text-[11px] font-bold text-indigo-500 mt-0.5 leading-tight">
                      Week {semesterInfo.currentWeek} <span className="text-indigo-300">/</span> {semesterInfo.totalWeeks}
                   </span>
               </div>
            </div>
            {!isSignedIn && onOpenAuth && (
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
              >
                <LogIn size={14} />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-6xl mx-auto space-y-8 pb-4">
          
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* GPA Card */}
            <div 
              onClick={() => onNavigate(NavigationItem.GPA_CALCULATOR)}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-200 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                  <GraduationCap size={20} />
                </div>
                {/* Only show badge if change is not 0 */}
                {gpaChange !== 0 && (
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${gpaChange > 0 ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'}`}>
                    {gpaChange > 0 ? '+' : ''}{gpaChange.toFixed(2)}
                  </span>
                )}
              </div>
              <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wide">Cumulative GPA</h3>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-3xl font-bold text-slate-800">{cgpa.toFixed(2)}</span>
                <span className="text-sm text-slate-400 font-medium">/ 4.0</span>
              </div>
            </div>

            {/* Tasks Card */}
            <div 
              onClick={() => onNavigate(NavigationItem.TASK_PLANNER)}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-amber-200 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform">
                  <AlertCircle size={20} />
                </div>
              </div>
              <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wide">Urgent Tasks</h3>
              <div className="mt-1">
                 <span className="text-3xl font-bold text-slate-800">{urgentTaskCount}</span>
                 <span className="text-sm text-slate-500 ml-2">due soon</span>
              </div>
              <p className="text-xs text-slate-400 mt-2 truncate">
                {nextDeadline ? `Next: ${nextDeadline.title}` : 'No upcoming deadlines'}
              </p>
            </div>

            {/* Notebook Card */}
            <div 
              onClick={() => onNavigate(NavigationItem.MISTAKE_NOTEBOOK)}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-purple-200 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600 group-hover:scale-110 transition-transform">
                  <BookOpen size={20} />
                </div>
              </div>
              <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wide">Mistake Notebook</h3>
              <div className="mt-1 flex items-baseline gap-2">
                 <span className="text-3xl font-bold text-slate-800">{mistakeStats.total}</span>
                 <span className="text-sm text-slate-500">entries</span>
              </div>
              <p className="text-xs text-slate-400 mt-2 truncate">
                {mistakeStats.dueSoon > 0 ? `${mistakeStats.dueSoon} ready for review` : 'Check your daily review queue'}
              </p>
            </div>

            {/* Concept Maps Card */}
            <div 
              onClick={() => onNavigate(NavigationItem.VISUAL_AIDS)}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-200 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                  <GitBranch size={20} />
                </div>
              </div>
              <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wide">Concept Maps</h3>
              <div className="mt-1 flex items-baseline gap-2">
                 <span className="text-3xl font-bold text-slate-800">{conceptMaps.length}</span>
                 <span className="text-sm text-slate-500">saved</span>
              </div>
              <p className="text-xs text-slate-400 mt-2 truncate">
                {conceptMaps[0] ? `Latest: ${conceptMaps[0].title}` : 'Open editable visual aids'}
              </p>
            </div>

          </div>

          {/* Main Content Split - Use items-start to prevent height stretching */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            
            {/* Chart Section */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
               <div className="flex items-center justify-between mb-6">
                 <div>
                   <h3 className="font-bold text-slate-800 flex items-center gap-2">
                     <TrendingUp size={18} className="text-indigo-600" />
                     GPA Progression (Yearly)
                   </h3>
                   <p className="text-xs text-slate-500">Annual performance overview</p>
                 </div>
                 <button 
                   onClick={handleViewFullReport} 
                   className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                 >
                   View Full Report
                 </button>
               </div>
               <div className="h-64 w-full">
                 <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={chartData}>
                     <defs>
                       <linearGradient id="colorGpa" x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                         <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                       </linearGradient>
                     </defs>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                     <XAxis 
                       dataKey="name" 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{fontSize: 12, fill: '#94a3b8'}} 
                       dy={10}
                     />
                     <YAxis 
                       domain={[0, 4.0]} 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{fontSize: 12, fill: '#94a3b8'}} 
                     />
                     <Tooltip 
                       contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                       formatter={(value: number) => [value.toFixed(2), 'GPA']}
                     />
                     <Area 
                       type="monotone" 
                       dataKey="gpa" 
                       stroke="#4f46e5" 
                       strokeWidth={2} 
                       fillOpacity={1} 
                       fill="url(#colorGpa)" 
                     />
                   </AreaChart>
                 </ResponsiveContainer>
               </div>
            </div>

            {/* Upcoming Widget (Dynamic Height) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col h-auto max-h-[450px]">
               <div className="flex justify-between items-center mb-4 flex-shrink-0">
                 <h3 className="font-bold text-slate-800 flex items-center gap-2">
                   <Calendar size={18} className="text-slate-600" />
                   Upcoming
                 </h3>
                 <button 
                   onClick={() => onNavigate(NavigationItem.TASK_PLANNER)}
                   className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                 >
                   See All
                 </button>
               </div>
               
               <div className="flex-1 overflow-y-auto pr-1 space-y-3 custom-scrollbar">
                 {tasks.slice(0, 5).map((task: any) => {
                   const daysLeft = getDaysLeft(task.dueDate);
                   const isUrgent = daysLeft <= 3;
                   const progress = calculateProgress(task.subtasks);
                   const month = new Date(task.dueDate).toLocaleString('default', { month: 'short' }).toUpperCase();
                   const day = new Date(task.dueDate).getDate();

                   return (
                     <div 
                       key={task.id} 
                       onClick={() => onNavigate(NavigationItem.TASK_PLANNER)}
                       className={`p-3 rounded-xl border transition-all group cursor-pointer relative overflow-hidden animate-in slide-in-from-bottom-2 fade-in duration-300
                         ${isUrgent 
                           ? 'urgent-flash border-red-200 bg-red-50/10' 
                           : 'border-slate-100 bg-slate-50/30 hover:bg-white hover:border-indigo-200 hover:shadow-md'
                         }
                       `}
                     >
                        <div className="flex justify-between items-start mb-2.5">
                           <div className="flex gap-3 w-full">
                              {/* Date Badge */}
                              <div className={`flex-shrink-0 w-11 h-11 rounded-xl flex flex-col items-center justify-center border transition-colors ${
                                isUrgent ? 'bg-red-50 border-red-100 text-red-600' : 'bg-white border-slate-200 text-slate-500 group-hover:border-indigo-100 group-hover:text-indigo-600'
                              }`}>
                                <span className="text-[10px] font-bold leading-none">{month}</span>
                                <span className="text-base font-bold leading-none mt-0.5">{day}</span>
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                 <div className="flex items-center gap-1">
                                    <h4 className={`font-bold text-sm line-clamp-1 transition-colors ${isUrgent ? 'text-red-700' : 'text-slate-800 group-hover:text-indigo-700'}`}>
                                      {task.title}
                                    </h4>
                                    {isUrgent && <UrgentIcon />}
                                 </div>
                                 <div className="flex items-center justify-between mt-1">
                                    <span className="text-[10px] px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-500 font-bold uppercase tracking-wider">{task.courseLabel}</span>
                                    <span className={`text-[10px] font-medium ${isUrgent ? 'text-red-500 font-bold' : 'text-slate-400'}`}>
                                      {daysLeft < 0 ? 'Overdue' : daysLeft === 0 ? 'Today' : `Due in ${daysLeft} days`}
                                    </span>
                                 </div>
                              </div>
                           </div>
                        </div>
                        
                        {/* Progress Bar */}
                        <div className="flex items-center gap-2">
                           <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-100/50">
                              <div 
                                className={`h-full rounded-full transition-all duration-500 ${isUrgent ? 'bg-red-500' : 'bg-indigo-500'}`} 
                                style={{width: `${progress}%`}}
                              ></div>
                           </div>
                           <span className={`text-[10px] font-bold ${progress > 80 ? 'text-green-600' : 'text-slate-400'}`}>{progress}%</span>
                        </div>
                     </div>
                   );
                 })}
                 
                 {tasks.length === 0 && (
                   <div className="flex flex-col items-center justify-center h-full text-slate-400 text-center border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50 min-h-[200px]">
                     <CheckSquare size={24} className="mb-2 opacity-50" />
                     <p className="text-sm">All caught up!</p>
                     <p className="text-xs opacity-60">No pending tasks found</p>
                     <button 
                       onClick={() => onNavigate(NavigationItem.TASK_PLANNER)}
                       className="text-xs font-bold text-indigo-600 mt-2 hover:underline"
                     >
                       Add Task
                     </button>
                   </div>
                 )}
               </div>
            </div>

          </div>
          
          <div className="text-center pt-3 border-t border-slate-200 mt-4">
             <p className="text-[10px] text-slate-300 opacity-80">© 2026 Studigo. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;