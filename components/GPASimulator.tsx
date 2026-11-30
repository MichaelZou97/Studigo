import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Settings, Plus, X, Trash2, Calculator, AlertCircle, MoreHorizontal, Save, RotateCcw, SlidersHorizontal, Check, Percent, Calendar, BookOpen, Hash, ListTodo, CheckCircle2, Undo2, Redo2, ChevronUp, ChevronDown, AlertTriangle, MousePointerClick, BarChart3, LineChart } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell, LineChart as RechartsLineChart, Line, CartesianGrid } from 'recharts';
import { Course, GradeComponent } from '../types';
import { calculateGpaPoint, calculateCumulativeGPA, getSemesterStats } from '../utils/gpa';

// ... (existing helper components RedDust, GreenFireworks remain the same, no changes)
// --- Visual Effect Component: Red Dust (Delete) ---
const RedDust = () => {
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none z-50">
      <style>
        {`
          @keyframes dust-burst {
            0% { transform: translate(0, 0) scale(1); opacity: 1; }
            100% { transform: translate(var(--tx), var(--ty)) scale(0); opacity: 0; }
          }
        `}
      </style>
      {[...Array(30)].map((_, i) => {
        const angle = Math.random() * 360;
        const velocity = 30 + Math.random() * 60; 
        const rad = angle * Math.PI / 180;
        const tx = Math.cos(rad) * velocity + 'px';
        const ty = Math.sin(rad) * velocity + 'px';
        const delay = Math.random() * 0.1;
        const color = i % 3 === 0 ? '#fee2e2' : i % 3 === 1 ? '#f87171' : '#ef4444'; // Red shades
        const size = 4 + Math.random() * 4;
        
        return (
          <div
            key={i}
            className="absolute rounded-md shadow-sm"
            style={{
              width: size,
              height: size,
              backgroundColor: color,
              '--tx': tx,
              '--ty': ty,
              animation: `dust-burst 0.8s ease-out forwards`,
              animationDelay: `${delay}s`,
            } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
};

// --- Visual Effect Component: Green Fireworks (Success) ---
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

// Mock Data
const INITIAL_COURSES: Course[] = [
  { id: '1', semester: 'Fall 2023', name: 'Calculus I', credits: 4, gradePercent: 92 },
  { id: '2', semester: 'Fall 2023', name: 'Intro to CS', credits: 4, gradePercent: 88 },
  { id: '3', semester: 'Spring 2024', name: 'Physics I', credits: 3, gradePercent: 85 },
];

// Default Suggestions for Placeholder and Auto-fill
const SUGGESTIONS = [
  { name: 'Assignments', weight: 20 },
  { name: 'Quizzes', weight: 15 },
  { name: 'Midterm', weight: 25 },
  { name: 'Final Exam', weight: 40 },
];

interface GPASimulatorProps {
  defaultSemester?: string;
}

const GPASimulator: React.FC<GPASimulatorProps> = ({ defaultSemester }) => {
  // ... (All Component Logic - No changes needed)
  const [courses, setCourses] = useState<Course[]>(() => {
    try {
      const saved = localStorage.getItem('ek_courses');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_COURSES;
  });

  const [selectedSemester, setSelectedSemester] = useState<string>(() => {
    if (defaultSemester) return defaultSemester;
    if (INITIAL_COURSES.length > 0) return INITIAL_COURSES[0].semester;
    return 'Fall 2024';
  });

  const [chartMode, setChartMode] = useState<'distribution' | 'trend'>('distribution');
  const courseListRef = useRef<HTMLDivElement>(null);
  const semesterBreakdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollTarget = sessionStorage.getItem('gpa_scroll_target');
    if (scrollTarget === 'breakdown' && semesterBreakdownRef.current) {
        setTimeout(() => {
            semesterBreakdownRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            sessionStorage.removeItem('gpa_scroll_target');
        }, 100);
    }
  }, []);

  const [maxGpa, setMaxGpa] = useState<number>(() => {
    const saved = localStorage.getItem('ek_max_gpa');
    return saved ? Number(saved) : 4.0;
  });
  const [maxGpaInput, setMaxGpaInput] = useState(maxGpa.toString());

  useEffect(() => {
    localStorage.setItem('ek_courses', JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem('ek_max_gpa', maxGpa.toString());
  }, [maxGpa]);

  const [addSemester, setAddSemester] = useState(selectedSemester);
  const [addName, setAddName] = useState('');
  const [addCredits, setAddCredits] = useState<number>(3);
  const [addGrade, setAddGrade] = useState<number | ''>(''); 
  const [addComponents, setAddComponents] = useState<GradeComponent[] | undefined>(undefined);

  useEffect(() => {
    setAddSemester(selectedSemester);
  }, [selectedSemester]);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editSemester, setEditSemester] = useState('');
  const [editName, setEditName] = useState('');
  const [editCredits, setEditCredits] = useState<number>(0);
  const [editGrade, setEditGrade] = useState<number>(0);
  const [editComponents, setEditComponents] = useState<GradeComponent[] | undefined>(undefined);
  const [editSaveSuccess, setEditSaveSuccess] = useState(false); 

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsSource, setDetailsSource] = useState<'add' | 'edit' | null>(null);
  const [tempComponents, setTempComponents] = useState<any[]>([]);
  const [initialComponentsSnapshot, setInitialComponentsSnapshot] = useState<string>('');

  const [history, setHistory] = useState<any[][]>([]);
  const [future, setFuture] = useState<any[][]>([]);
  const lastActionRef = useRef<{ type: string, id?: string, field?: string } | null>(null);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false); 
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [discardAction, setDiscardAction] = useState<() => void>(() => {});

  const handleMaxGpaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setMaxGpaInput(val);
    if (val === '') return;
    const num = parseFloat(val);
    if (!isNaN(num)) setMaxGpa(num);
  };

  const handleMaxGpaBlur = () => {
     if (maxGpaInput === '' || isNaN(parseFloat(maxGpaInput))) {
        setMaxGpaInput(maxGpa.toString());
     } else {
        setMaxGpaInput(parseFloat(maxGpaInput).toString());
     }
  };

  const incrementMaxGpa = () => {
    const newVal = Number((maxGpa + 0.1).toFixed(1));
    setMaxGpa(newVal);
    setMaxGpaInput(newVal.toString());
  };

  const decrementMaxGpa = () => {
    const newVal = Number(Math.max(0, maxGpa - 0.1).toFixed(1));
    setMaxGpa(newVal);
    setMaxGpaInput(newVal.toString());
  };

  const handleAddCourse = () => {
    if (!addSemester.trim()) { setValidationError("Please enter a Semester."); return; }
    if (!addName.trim()) { setValidationError("Please enter a Course Name."); return; }
    if (addCredits <= 0 || isNaN(addCredits)) { setValidationError("Please enter valid Credits."); return; }
    if (addGrade === '' || Number(addGrade) < 0 || isNaN(Number(addGrade))) { setValidationError("Please enter a valid Grade."); return; }

    const newCourse: Course = {
      id: Math.random().toString(36).substr(2, 9),
      semester: addSemester,
      name: addName,
      credits: addCredits,
      gradePercent: Number(addGrade),
      components: addComponents
    };
    setCourses([...courses, newCourse]);

    if (addSemester !== selectedSemester) {
        handleSemesterClick(addSemester);
    }

    setSaveSuccess(true);
    setAddName('');
    setAddGrade(''); 
    setAddComponents(undefined);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleEditClick = (course: Course) => {
    setEditId(course.id);
    setEditSemester(course.semester);
    setEditName(course.name);
    setEditCredits(course.credits);
    setEditGrade(course.gradePercent);
    setEditComponents(course.components ? JSON.parse(JSON.stringify(course.components)) : undefined);
    setEditSaveSuccess(false);
    setIsEditModalOpen(true);
  };

  const handleUpdateCourse = () => {
    if (!editId) return;
    if (!editSemester.trim()) { setValidationError("Please enter a Semester."); return; }
    if (!editName.trim()) { setValidationError("Please enter a Course Name."); return; }
    
    setEditSaveSuccess(true);

    setTimeout(() => {
        setCourses(courses.map(c => c.id === editId ? {
          ...c,
          semester: editSemester,
          name: editName,
          credits: editCredits,
          gradePercent: editGrade,
          components: editComponents
        } : c));

        setIsEditModalOpen(false);
        setEditId(null);
        setEditSaveSuccess(false);
    }, 1200); 
  };

  const checkEditChanges = () => {
    if (!editId) return false;
    const original = courses.find(c => c.id === editId);
    if (!original) return false;

    if (editSemester !== original.semester) return true;
    if (editName !== original.name) return true;
    if (editCredits !== original.credits) return true;
    if (editGrade !== original.gradePercent) return true;
    const origComps = JSON.stringify(original.components || []);
    const newComps = JSON.stringify(editComponents || []);
    if (origComps !== newComps && !(original.components === undefined && editComponents === undefined)) return true;

    return false;
  };

  const handleCloseEditModal = () => {
    if (checkEditChanges()) {
      setDiscardAction(() => () => {
        setIsEditModalOpen(false);
        setEditId(null);
      });
      setShowDiscardConfirm(true);
    } else {
      setIsEditModalOpen(false);
      setEditId(null);
    }
  };

  const handleRemoveClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    setIsDeleting(true);
    setTimeout(() => {
      setCourses(courses.filter(c => c.id !== deleteTargetId));
      setDeleteTargetId(null);
      setShowDeleteConfirm(false);
      setIsDeleting(false);
    }, 800);
  };

  const openDetailsForAdd = () => {
    setDetailsSource('add');
    initDetailsModal(addComponents);
  };

  const openDetailsForEdit = () => {
    setDetailsSource('edit');
    initDetailsModal(editComponents);
  };

  const initDetailsModal = (sourceComponents: GradeComponent[] | undefined) => {
    setHistory([]);
    setFuture([]);
    lastActionRef.current = null;

    let initial = [];
    if (sourceComponents && sourceComponents.length > 0) {
      initial = sourceComponents.map(c => ({
        ...c,
        placeholderName: 'Component Name', 
        placeholderWeight: 'Weight %'
      }));
    } else {
      initial = SUGGESTIONS.map(s => ({
        id: Math.random().toString(36).substr(2, 9),
        name: '', 
        weight: '', 
        score: '',
        placeholderName: s.name,
        placeholderWeight: s.weight.toString()
      }));
    }
    setTempComponents(initial);
    setInitialComponentsSnapshot(JSON.stringify(initial));
    setShowDetailsModal(true);
  };

  const saveDetails = () => {
    const avg = calculateWeightedAverage(tempComponents);
    const cleanComponents: GradeComponent[] = tempComponents.map(c => ({
      id: c.id,
      name: c.name || c.placeholderName || 'Untitled',
      weight: Number(c.weight) || 0,
      score: Number(c.score) || 0
    }));

    if (detailsSource === 'add') {
      setAddGrade(avg);
      setAddComponents(cleanComponents);
    } else if (detailsSource === 'edit') {
      setEditGrade(avg);
      setEditComponents(cleanComponents);
    }
    
    setShowDetailsModal(false);
  };

  const handleCloseDetailsModal = () => {
    const currentSnapshot = JSON.stringify(tempComponents);
    if (currentSnapshot !== initialComponentsSnapshot) {
        setDiscardAction(() => () => setShowDetailsModal(false));
        setShowDiscardConfirm(true);
    } else {
        setShowDetailsModal(false);
    }
  };

  const saveToHistory = (currentComponents: any[], type: string, id?: string, field?: string) => {
     const isSameAction = 
       lastActionRef.current &&
       lastActionRef.current.type === 'UPDATE' &&
       type === 'UPDATE' &&
       lastActionRef.current.id === id &&
       lastActionRef.current.field === field;

     if (!isSameAction) {
        setHistory(prev => [...prev, JSON.parse(JSON.stringify(currentComponents))]);
        setFuture([]); 
     }
     lastActionRef.current = { type, id, field };
  };

  const handleUndo = () => {
     if (history.length === 0) return;
     const previous = history[history.length - 1];
     const newHistory = history.slice(0, -1);
     setFuture(prev => [JSON.parse(JSON.stringify(tempComponents)), ...prev]);
     setTempComponents(previous);
     setHistory(newHistory);
     lastActionRef.current = null; 
  };

  const handleRedo = () => {
     if (future.length === 0) return;
     const next = future[0];
     const newFuture = future.slice(1);
     setHistory(prev => [...prev, JSON.parse(JSON.stringify(tempComponents))]);
     setTempComponents(next);
     setFuture(newFuture);
     lastActionRef.current = null;
  };

  const addComponentRow = () => {
    saveToHistory(tempComponents, 'ADD');
    setTempComponents([
      ...tempComponents,
      { 
        id: Math.random().toString(36).substr(2, 9), 
        name: '', 
        weight: '', 
        score: '',
        placeholderName: 'Component Name', 
        placeholderWeight: 'Weight %'
      }
    ]);
  };

  const removeComponentRow = (id: string) => {
    saveToHistory(tempComponents, 'REMOVE');
    setTempComponents(tempComponents.filter(c => c.id !== id));
  };

  const updateComponent = (id: string, field: string, value: string | number) => {
    saveToHistory(tempComponents, 'UPDATE', id, field);
    setTempComponents(prev => prev.map(c => {
      if (c.id === id) {
        return { ...c, [field]: value };
      }
      return c;
    }));
  };

  const handleAutoFill = (e: React.KeyboardEvent<HTMLInputElement>, id: string, field: 'name' | 'weight', comp: any) => {
    if (e.key === 'Tab' && e.currentTarget.value === '') {
      if (field === 'name' && comp.placeholderName) {
        e.preventDefault();
        updateComponent(id, 'name', comp.placeholderName);
      }
      if (field === 'weight' && comp.placeholderWeight) {
        e.preventDefault();
        updateComponent(id, 'weight', comp.placeholderWeight);
      }
    }
  };

  const calculateWeightedAverage = (comps: any[]) => {
    let totalWeight = 0;
    let totalScore = 0;
    comps.forEach(c => {
      const w = Number(c.weight) || 0;
      const s = Number(c.score) || 0;
      totalWeight += w;
      totalScore += (s * w);
    });
    if (totalWeight === 0) return 0;
    return Math.round(totalScore / totalWeight);
  };

  const totalWeight = useMemo(() => {
    return tempComponents.reduce((sum, c) => sum + (Number(c.weight) || 0), 0);
  }, [tempComponents]);

  const liveAverage = useMemo(() => calculateWeightedAverage(tempComponents), [tempComponents]);
  const cgpa = useMemo(() => calculateCumulativeGPA(courses, maxGpa), [courses, maxGpa]);
  
  const semesterStats = useMemo(() => {
    const stats = getSemesterStats(courses, maxGpa);
    if (defaultSemester && !stats.find(s => s.semester === defaultSemester)) {
      stats.push({ semester: defaultSemester, gpa: 0, credits: 0 });
    }
    const seasons: Record<string, number> = { 'Spring': 1, 'Summer': 2, 'Fall': 3, 'Winter': 4 };
    return stats.sort((a, b) => {
      const partsA = a.semester.split(' ');
      const partsB = b.semester.split(' ');
      const semA = partsA[0];
      const yearA = parseInt(partsA[1] || '0');
      const semB = partsB[0];
      const yearB = parseInt(partsB[1] || '0');
      if (yearA !== yearB) return yearB - yearA; 
      return (seasons[semB] || 0) - (seasons[semA] || 0);
    });
  }, [courses, maxGpa, defaultSemester]);
  
  const displayedCourses = useMemo(() => {
    return courses.filter(c => c.semester === selectedSemester);
  }, [courses, selectedSemester]);

  const chartData = useMemo(() => {
    if (chartMode === 'trend') {
      return [...semesterStats].reverse().map(stat => ({
        name: stat.semester,
        value: stat.credits > 0 ? stat.gpa : null,
        original: stat
      }));
    } else {
      return displayedCourses.map((c) => ({
        name: c.name.length > 10 ? c.name.substring(0, 10) + '...' : c.name,
        value: c.gradePercent,
        original: c
      }));
    }
  }, [chartMode, displayedCourses, semesterStats]);

  const handleSemesterClick = (semester: string) => {
    setSelectedSemester(semester);
    setChartMode('distribution');
    setTimeout(() => {
      courseListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col bg-slate-50 relative">
      
      {/* ... (Validation, Delete, Discard, Edit, Details Modals - Keep existing) */}
      
      {/* Validation Alert Overlay */}
      {validationError && (
        <div className="absolute inset-0 z-[60] bg-white/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center border border-slate-100 animate-in zoom-in-95">
              <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertCircle size={28} className="text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Missing Information</h3>
              <p className="text-sm text-slate-500 mb-6 font-medium">
                {validationError}
              </p>
              <button 
                onClick={() => setValidationError(null)}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-colors shadow-lg active:scale-95"
              >
                Okay, got it
              </button>
           </div>
        </div>
      )}

      {/* Delete Confirmation Overlay */}
      {showDeleteConfirm && (
        <div className="absolute inset-0 z-[60] bg-white/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center border border-slate-100 animate-in zoom-in-95 relative overflow-hidden">
              {isDeleting ? (
                <div className="flex flex-col items-center justify-center py-4">
                   <div className="relative mb-4">
                     <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                       <Trash2 size={32} className="text-red-500" />
                     </div>
                     <RedDust />
                   </div>
                   <h3 className="text-lg font-bold text-slate-800">Deleting...</h3>
                </div>
              ) : (
                <>
                  <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Trash2 size={24} className="text-red-500" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Course?</h3>
                  <p className="text-sm text-slate-500 mb-6 font-medium">
                    This action cannot be undone.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => setShowDeleteConfirm(false)} className="py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
                    <button onClick={confirmDelete} className="py-2 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 shadow-md shadow-red-200">Delete</button>
                  </div>
                </>
              )}
           </div>
        </div>
      )}

      {/* Discard Changes Confirmation Overlay */}
      {showDiscardConfirm && (
        <div className="absolute inset-0 z-[80] bg-white/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center border border-slate-100 animate-in zoom-in-95">
              <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertTriangle size={28} className="text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Discard Changes?</h3>
              <p className="text-sm text-slate-500 mb-6 font-medium">
                You have unsaved changes. Are you sure you want to discard them?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setShowDiscardConfirm(false)}
                  className="py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Keep Editing
                </button>
                <button 
                  onClick={() => {
                    discardAction();
                    setShowDiscardConfirm(false);
                  }}
                  className="py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 shadow-lg"
                >
                  Yes, Discard
                </button>
              </div>
           </div>
        </div>
      )}

      {/* EDIT MODAL - Floating Window */}
      {isEditModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
             <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
               <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
                   <Settings size={18} />
                 </div>
                 <h3 className="text-lg font-bold text-slate-800">Edit Course</h3>
               </div>
               <button onClick={handleCloseEditModal} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1 rounded transition-colors">
                 <X size={20} />
               </button>
             </div>
             
             <div className="p-6 space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Semester</label>
                    <div className="relative group">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input 
                        type="text" 
                        value={editSemester}
                        onChange={(e) => setEditSemester(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium text-slate-800"
                      />
                    </div>
                 </div>
                 <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Course Name</label>
                    <div className="relative group">
                      <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input 
                        type="text" 
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium text-slate-800"
                      />
                    </div>
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Credits</label>
                      <div className="relative group">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                          <input 
                            type="number" 
                            value={editCredits}
                            onChange={(e) => setEditCredits(Number(e.target.value))}
                            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium text-slate-800"
                          />
                      </div>
                  </div>
                  <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Grade (%)</label>
                          {editComponents && <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">Weighted</span>}
                      </div>
                      <div className="relative group">
                          <Percent className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                          <input 
                            type="number" 
                            value={editGrade}
                            onChange={(e) => setEditGrade(Number(e.target.value))}
                            disabled={!!editComponents}
                            className={`w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium text-slate-800 ${
                              editComponents ? 'bg-indigo-50 text-indigo-700 opacity-80 cursor-not-allowed' : 'focus:ring-2 focus:ring-indigo-500'
                            }`}
                          />
                      </div>
                  </div>
               </div>
               
               <div className="flex items-center gap-3 pt-2">
                 <button 
                    onClick={openDetailsForEdit}
                    className={`flex-1 py-2.5 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                      editComponents 
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                 >
                   <ListTodo size={18} />
                   Grade Breakdown
                 </button>
                 <button 
                    onClick={handleUpdateCourse}
                    disabled={editSaveSuccess}
                    className={`flex-1 py-2.5 rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all relative overflow-visible ${
                        editSaveSuccess 
                        ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-200' 
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200'
                    }`}
                 >
                   {editSaveSuccess ? (
                     <>
                        <CheckCircle2 size={18} />
                        <span>Saved</span>
                        <GreenFireworks />
                     </>
                   ) : (
                     <>
                        <Save size={18} />
                        <span>Save Changes</span>
                     </>
                   )}
                 </button>
               </div>
             </div>
          </div>
        </div>
      )}

      {/* Grade Details Modal */}
      {showDetailsModal && (
        <div className="absolute inset-0 z-[70] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Calculator size={18} className="text-indigo-600" />
                Grade Breakdown
              </h3>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-white border border-slate-200 rounded-lg p-1 mr-2 shadow-sm">
                  <button 
                    onClick={handleUndo} 
                    disabled={history.length === 0}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded disabled:opacity-30 transition-colors"
                  >
                    <Undo2 size={16} />
                  </button>
                  <div className="w-px h-4 bg-slate-200 mx-0.5"></div>
                  <button 
                    onClick={handleRedo} 
                    disabled={future.length === 0}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded disabled:opacity-30 transition-colors"
                  >
                    <Redo2 size={16} />
                  </button>
                </div>
                <button onClick={handleCloseDetailsModal} className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-1 mb-6">
                <div className="flex justify-between items-center text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">
                  <span className="flex-1">Component</span>
                  <span className="w-20 text-center">Weight %</span>
                  <span className="w-20 text-center">Score %</span>
                  <span className="w-8"></span>
                </div>
                <div className="space-y-3">
                  {tempComponents.map((comp) => (
                    <div key={comp.id} className="flex items-center gap-3">
                      <input 
                        type="text" 
                        value={comp.name}
                        onChange={(e) => updateComponent(comp.id, 'name', e.target.value)}
                        onKeyDown={(e) => handleAutoFill(e, comp.id, 'name', comp)}
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none placeholder:text-slate-400"
                        placeholder={comp.placeholderName || 'Component Name'}
                      />
                      <input 
                        type="number" 
                        value={comp.weight}
                        onChange={(e) => updateComponent(comp.id, 'weight', e.target.value)}
                        onKeyDown={(e) => handleAutoFill(e, comp.id, 'weight', comp)}
                        className={`w-20 px-2 py-2 bg-slate-50 border rounded-lg text-sm text-center focus:ring-2 focus:ring-indigo-500 outline-none placeholder:text-slate-300 ${
                          totalWeight > 100 ? 'border-red-300 text-red-600' : 'border-slate-200'
                        }`}
                        placeholder={comp.placeholderWeight || 'Weight %'}
                      />
                      <input 
                        type="number" 
                        value={comp.score}
                        onChange={(e) => updateComponent(comp.id, 'score', e.target.value)}
                        className="w-20 px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-center focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="Score"
                      />
                      <button 
                        onClick={() => removeComponentRow(comp.id)}
                        className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button 
                  onClick={addComponentRow}
                  className="mt-6 text-xs font-bold text-indigo-600 flex items-center gap-1 hover:underline px-2"
                >
                  <Plus size={14} /> Add Component
                </button>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
                 <div className="flex justify-between items-center text-sm">
                   <span className="text-slate-500">Total Weight:</span>
                   <span className={`font-bold ${totalWeight !== 100 ? 'text-amber-600' : 'text-green-600'}`}>
                     {totalWeight}% {totalWeight !== 100 && <span className="text-[10px] font-normal text-slate-400">(Should be 100%)</span>}
                   </span>
                 </div>
                 <div className="flex justify-between items-center text-lg pt-2 border-t border-slate-200">
                   <span className="font-bold text-slate-700">Calculated Average:</span>
                   <span className="font-bold text-indigo-600 text-xl">{liveAverage}%</span>
                 </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
              <button 
                onClick={handleCloseDetailsModal}
                className="px-4 py-2 rounded-lg font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={saveDetails}
                className="px-6 py-2 rounded-lg font-bold bg-indigo-600 text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 transition-colors flex items-center gap-2"
              >
                <Check size={18} /> Apply Grade
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Section */}
      <header className="px-8 py-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">GPA Simulator</h1>
          <p className="text-slate-500 mt-1">Calculate your current standing and simulate future grades.</p>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg pl-3 pr-1 py-1 shadow-sm focus-within:ring-2 focus-within:ring-indigo-100 transition-shadow">
            <span className="text-sm font-medium text-slate-600 mr-2">Max GPA:</span>
            <input 
              type="text" 
              value={maxGpaInput}
              onChange={handleMaxGpaChange}
              onBlur={handleMaxGpaBlur}
              className="w-10 text-center font-bold text-slate-800 bg-transparent focus:outline-none"
              placeholder="0.0"
            />
            <div className="flex flex-col border-l border-slate-200 pl-1">
              <button 
                onClick={incrementMaxGpa}
                className="p-0.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-t transition-colors"
              >
                <ChevronUp size={12} />
              </button>
              <button 
                onClick={decrementMaxGpa}
                className="p-0.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-b transition-colors"
              >
                <ChevronDown size={12} />
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-2xl px-8 py-3 shadow-lg shadow-indigo-500/30 flex flex-col items-center justify-center min-w-[140px]">
            <span className="text-xs font-medium opacity-80 uppercase tracking-wider">CGPA</span>
            <span className="text-4xl font-bold">{cgpa.toFixed(2)}</span>
          </div>
        </div>
      </header>

      {/* Main Content Scroll Area */}
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-7xl mx-auto flex flex-col gap-8 pb-4">
          
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column (Forms & List) */}
            <div className="flex-1 space-y-8">
              
              {/* Add Course Card - Always in "Add" Mode */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Add New Course</h3>
                        <p className="text-xs text-slate-500 font-medium">Enter course details below</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  
                  {/* Semester */}
                  <div className="md:col-span-4 space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Semester</label>
                      <div className="relative group">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" size={16} />
                        <input 
                          type="text" 
                          value={addSemester}
                          onChange={(e) => setAddSemester(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-transparent hover:bg-white hover:border-indigo-200 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 rounded-xl outline-none transition-all text-sm font-medium text-slate-700"
                          placeholder="e.g. Fall 2024"
                        />
                      </div>
                  </div>

                  {/* Course Name */}
                  <div className="md:col-span-8 space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Course Name</label>
                      <div className="relative group">
                        <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" size={16} />
                        <input 
                          type="text" 
                          value={addName}
                          onChange={(e) => setAddName(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-transparent hover:bg-white hover:border-indigo-200 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 rounded-xl outline-none transition-all text-sm font-medium text-slate-700"
                          placeholder="e.g. Linear Algebra"
                        />
                      </div>
                  </div>

                  {/* Credits */}
                  <div className="md:col-span-3 space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Credits</label>
                      <div className="relative group">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" size={16} />
                          <input 
                            type="number" 
                            value={addCredits}
                            onChange={(e) => setAddCredits(Number(e.target.value))}
                            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-transparent hover:bg-white hover:border-indigo-200 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 rounded-xl outline-none transition-all text-sm font-medium text-slate-700"
                          />
                      </div>
                  </div>

                  {/* Grade Input Only */}
                  <div className="md:col-span-3 space-y-1.5">
                      <div className="flex justify-between items-center ml-1">
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Grade (%)</label>
                          {addComponents && <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-md border border-indigo-100 animate-in fade-in zoom-in">Weighted</span>}
                      </div>
                      <div className="relative group">
                          <Percent className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" size={16} />
                          <input 
                            type="number" 
                            value={addGrade}
                            onChange={(e) => setAddGrade(Number(e.target.value))}
                            disabled={!!addComponents}
                            placeholder="e.g. 85"
                            className={`w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-transparent rounded-xl outline-none transition-all text-sm font-medium text-slate-700 ${
                              addComponents 
                                ? 'opacity-70 bg-indigo-50/50 cursor-not-allowed text-indigo-700 font-bold' 
                                : 'hover:bg-white hover:border-indigo-200 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'
                            }`}
                          />
                      </div>
                  </div>

                  {/* Details Button */}
                  <div className="md:col-span-3 flex items-end">
                      <button 
                        onClick={openDetailsForAdd} 
                        title="Open detailed grade breakdown"
                        className={`w-full h-[42px] rounded-xl flex items-center justify-center gap-2 font-bold transition-all border ${
                          addComponents 
                            ? 'bg-indigo-100 border-indigo-200 text-indigo-700 shadow-sm' 
                            : 'bg-white border-indigo-100 text-indigo-600 hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50 shadow-sm'
                        }`}
                      >
                        <ListTodo size={18} />
                        <span className="text-sm">Details</span>
                      </button>
                  </div>

                  {/* Add Button */}
                  <div className="md:col-span-3 flex items-end">
                      <button 
                        onClick={handleAddCourse}
                        disabled={saveSuccess}
                        className={`relative overflow-visible w-full h-[42px] rounded-xl flex items-center justify-center gap-2 font-bold text-white shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-100 disabled:scale-100 ${
                          saveSuccess
                            ? 'bg-green-600 hover:bg-green-700 shadow-green-200'
                            : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                        }`}
                      >
                        {saveSuccess ? (
                          <>
                            <CheckCircle2 size={18} />
                            <span>Added</span>
                            <GreenFireworks />
                          </>
                        ) : (
                          <>
                            <Plus size={18} />
                            <span className="text-sm">Add</span>
                          </>
                        )}
                      </button>
                  </div>
                </div>
              </div>

              {/* Course List */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden scroll-mt-4" ref={courseListRef}>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-left">
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Semester</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Course</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Credits</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Grade (%)</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">GPA Points</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider w-24 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedCourses.length > 0 ? (
                        displayedCourses.map((course) => {
                          const gpaPoints = calculateGpaPoint(course.gradePercent, maxGpa);
                          return (
                            <tr key={course.id} className="transition-colors hover:bg-slate-50/50">
                              <td className="px-6 py-4 text-sm text-slate-500 font-medium">{course.semester}</td>
                              <td className="px-6 py-4 text-sm text-slate-800 font-semibold">{course.name}</td>
                              <td className="px-6 py-4 text-sm text-slate-600">{course.credits}</td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-bold ${
                                  course.gradePercent >= 90 ? 'bg-green-100 text-green-700' :
                                  course.gradePercent >= 80 ? 'bg-blue-100 text-blue-700' :
                                  course.gradePercent >= 70 ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-red-100 text-red-700'
                                }`}>
                                  {course.gradePercent}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-sm font-bold text-indigo-600">{gpaPoints.toFixed(2)}</td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => handleEditClick(course)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                    title="Edit Course"
                                  >
                                    <MoreHorizontal size={18} />
                                  </button>
                                  <button 
                                    onClick={() => handleRemoveClick(course.id)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                                    title="Remove Course"
                                  >
                                    <X size={18} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">
                            No courses found for <span className="font-bold text-slate-500">{selectedSemester}</span>. 
                            <br/>Add a course above to get started.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column (Widgets) */}
            <div className="w-full lg:w-80 space-y-6 flex-shrink-0">
              
              {/* Semester Breakdown Widget */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm" ref={semesterBreakdownRef}>
                <h3 className="text-base font-bold text-slate-800 mb-4">Semester Breakdown</h3>
                <div className="space-y-4">
                  {semesterStats.map((stat) => {
                    const isSelected = selectedSemester === stat.semester;
                    const isCurrent = defaultSemester === stat.semester;
                    
                    return (
                      <div 
                        key={stat.semester} 
                        onClick={() => handleSemesterClick(stat.semester)}
                        className={`rounded-xl p-4 border flex items-center justify-between group cursor-pointer transition-all ${
                          isSelected 
                            ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500 shadow-sm' 
                            : 'bg-slate-50 border-slate-100 hover:border-indigo-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className={`text-sm font-semibold ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>
                              {stat.semester}
                            </p>
                            {isCurrent && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-indigo-100 text-indigo-700 rounded border border-indigo-200">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{stat.credits} credits</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-xl font-bold ${isSelected ? 'text-indigo-700' : 'text-indigo-600'}`}>
                            {stat.credits > 0 ? stat.gpa.toFixed(2) : '-'}
                          </p>
                          <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">GPA</p>
                        </div>
                      </div>
                    );
                  })}
                  {semesterStats.length === 0 && (
                    <p className="text-sm text-slate-400 text-center py-4">No data available</p>
                  )}
                </div>
              </div>

              {/* Grade Distribution / GPA Trend Widget */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm h-80 flex flex-col">
                <div className="flex justify-between items-center mb-6">
                   <h3 className="text-base font-bold text-slate-800">
                     {chartMode === 'distribution' ? 'Grade Distribution' : 'GPA Trend'}
                   </h3>
                   <div className="flex bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                      <button 
                        onClick={() => setChartMode('distribution')}
                        className={`p-1.5 rounded-md transition-all ${chartMode === 'distribution' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                        title="View Course Grades"
                      >
                        <BarChart3 size={16} />
                      </button>
                      <button 
                        onClick={() => setChartMode('trend')}
                        className={`p-1.5 rounded-md transition-all ${chartMode === 'trend' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
                        title="View GPA Trend"
                      >
                        <LineChart size={16} />
                      </button>
                   </div>
                </div>
                
                <div className="flex-1 w-full min-h-0">
                   <ResponsiveContainer width="100%" height="100%">
                      {chartMode === 'distribution' ? (
                        <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                          <XAxis 
                            dataKey="name" 
                            tick={{ fontSize: 10, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false}
                            interval={0}
                          />
                          <YAxis 
                            domain={[0, 100]} 
                            tick={{ fontSize: 10, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false} 
                          />
                          <Tooltip 
                            cursor={{ fill: 'transparent' }}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            formatter={(value: number) => [value.toFixed(2), 'Grade']}
                          />
                          <ReferenceLine y={90} stroke="#22c55e" strokeDasharray="3 3" label={{ position: 'insideTopRight', value: 'A', fill: '#22c55e', fontSize: 10 }} />
                          <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={30}>
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.value >= 90 ? '#4f46e5' : '#6366f1'} />
                            ))}
                          </Bar>
                        </BarChart>
                      ) : (
                        <RechartsLineChart data={chartData} margin={{ top: 5, right: 30, bottom: 5, left: -20 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis 
                            dataKey="name" 
                            tick={{ fontSize: 10, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false}
                            interval={0}
                          />
                          <YAxis 
                            domain={[0, 4]} 
                            tick={{ fontSize: 10, fill: '#64748b' }} 
                            axisLine={false} 
                            tickLine={false} 
                          />
                          <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            formatter={(value: number) => [value.toFixed(2), 'GPA']}
                          />
                          <Line type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3, fill: '#4f46e5' }} activeDot={{ r: 5 }} />
                        </RechartsLineChart>
                      )}
                   </ResponsiveContainer>
                </div>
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

export default GPASimulator;