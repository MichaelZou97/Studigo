import React, { useState, useEffect, useRef, useMemo } from 'react';
import { BookOpen, Search, Filter, Plus, Clock, Tag, MoreHorizontal, X, Camera, Image as ImageIcon, Upload, Save, Eye, Loader2, Sparkles, CheckCircle2, Check, ChevronDown, ChevronRight, CalendarDays, CalendarRange, AlertTriangle, Calendar as CalendarIcon, Trash2, AlertCircle, Info } from 'lucide-react';

// ... (existing helper functions and constants - no changes)
// --- Utility: Normalize Course Label ---
const normalizeCourseLabel = (label: string): string => {
  if (!label) return '';
  // Remove all spaces, uppercase
  let clean = label.replace(/\s+/g, '').toUpperCase();
  // Insert space between letters and numbers (e.g. ECON101 -> ECON 101)
  return clean.replace(/([A-Z]+)(\d+)/, '$1 $2').trim();
};

// --- Styles Component (Always Rendered) ---
const MistakeStyles = () => (
  <style>
    {`
      @keyframes dust-burst {
        0% { transform: translate(0, 0) scale(1); opacity: 1; }
        100% { transform: translate(var(--tx), var(--ty)) scale(0); opacity: 0; }
      }
      @keyframes urgent-border-flash {
        0% { border-color: #fee2e2; box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); background-color: rgba(254, 242, 242, 0.3); } 
        50% { border-color: #ef4444; box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.2); background-color: rgba(254, 242, 242, 0.8); }
        100% { border-color: #fee2e2; box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); background-color: rgba(254, 242, 242, 0.3); }
      }
      .urgent-flash {
        animation: urgent-border-flash 2s infinite ease-in-out;
      }
    `}
  </style>
);

// --- Visual Effect Component: Urgent Icon (Red Triangle with White Exclamation) ---
const UrgentIcon = () => (
  <div className="relative flex items-center justify-center w-5 h-5" title="Associated with Urgent Task">
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
      <path d="M12.866 3.00017C12.481 2.3335 11.519 2.3335 11.134 3.00017L2.23397 18.4142C1.84897 19.0809 2.32997 19.9142 3.09997 19.9142H20.9C21.67 19.9142 22.151 19.0809 21.766 18.4142L12.866 3.00017Z" fill="#ef4444"/>
      <path d="M12 8V13" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="12" cy="16.5" r="1.5" fill="white"/>
    </svg>
  </div>
);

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

// --- Visual Effect Component: Red Dust (Delete) ---
const RedDust = () => {
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none z-50">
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

// ... (INITIAL_MISTAKES, SEMESTERS, YEARS, date helpers, FilterCheckbox)

interface Mistake {
  id: string;
  year: string;
  semester: string;
  subject: string;
  questionSnippet: string;
  tags: string[];
  lastReviewed: string;
  nextReview: string; // Spaced repetition
  status: 'New' | 'Reviewing' | 'Mastered';
  imageUrl?: string;
}

const INITIAL_MISTAKES: Mistake[] = [
  { 
    id: '1', 
    year: '2023',
    semester: 'Fall',
    subject: 'CALCULUS II', 
    questionSnippet: 'Integration by parts error in final step...', 
    tags: ['Integration', 'Midterm'], 
    lastReviewed: '2 days ago', 
    nextReview: 'Today', 
    status: 'Reviewing' 
  },
  { 
    id: '2', 
    year: '2024',
    semester: 'Spring',
    subject: 'PHYSICS', 
    questionSnippet: 'Misapplied conservation of momentum in elastic...', 
    tags: ['Mechanics', 'Quiz 1'], 
    lastReviewed: '1 week ago', 
    nextReview: 'Tomorrow', 
    status: 'New' 
  },
];

const SEMESTERS = ['Spring', 'Summer', 'Fall', 'Winter'];
const YEARS = ['2022', '2023', '2024', '2025', '2026'];

// Helper to get date strings
const getTodayStr = () => new Date().toISOString().split('T')[0];
const getTomorrowStr = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
};
// Helper for default 3-day review cycle
const getThreeDaysLaterStr = () => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
};

interface FilterCheckboxProps {
  label: string;
  checked: boolean;
  onChange: () => void;
}

const FilterCheckbox: React.FC<FilterCheckboxProps> = ({ 
  label, 
  checked, 
  onChange 
}) => (
  <label className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors group">
    <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
      checked ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300 bg-white group-hover:border-indigo-300'
    }`}>
      {checked && <Check size={10} className="text-white" />}
    </div>
    <input type="checkbox" checked={checked} onChange={onChange} className="hidden" />
    <span className={`text-sm ${checked ? 'text-indigo-900 font-medium' : 'text-slate-700'}`}>
      {label}
    </span>
  </label>
);

const MistakeNotebook: React.FC = () => {
  // ... (Component Logic - no changes)
  const [mistakes, setMistakes] = useState<Mistake[]>(() => {
    try {
      const saved = localStorage.getItem('ek_mistakes');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Migration: Add year/semester if missing
        return parsed.map((m: any) => ({
          ...m,
          year: m.year || '2024',
          semester: m.semester || 'Fall',
          subject: normalizeCourseLabel(m.subject) // Normalize on load
        }));
      }
    } catch (e) {}
    return INITIAL_MISTAKES.map(m => ({ ...m, subject: normalizeCourseLabel(m.subject) }));
  });

  const [urgentSubjects, setUrgentSubjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loadUrgency = () => {
      try {
        const savedTasks = localStorage.getItem('ek_tasks');
        let tasks: any[] = [];

        if (savedTasks) {
          tasks = JSON.parse(savedTasks);
        } else {
          tasks = [];
        }

        const urgentSet = new Set<string>();
        const now = new Date();
        
        tasks.forEach((t: any) => {
          let isComplete = false;
          if (t.subtasks && Array.isArray(t.subtasks)) {
             const totalSub = t.subtasks.length || 0;
             const completedSub = t.subtasks.filter((s: any) => s.completed).length || 0;
             isComplete = totalSub > 0 && totalSub === completedSub;
          }

          if (!isComplete && t.dueDate) {
            const dueDate = new Date(t.dueDate);
            const diffTime = dueDate.getTime() - now.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays <= 3) {
              urgentSet.add(normalizeCourseLabel(t.courseLabel));
            }
          }
        });
        setUrgentSubjects(urgentSet);
      } catch (e) {
        console.error("Failed to load tasks for integration", e);
      }
    };

    loadUrgency();
    window.addEventListener('storage', loadUrgency);
    return () => window.removeEventListener('storage', loadUrgency);
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [aiAnalysisBypassed, setAiAnalysisBypassed] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmWarning, setConfirmWarning] = useState<{title: string, message: string, onConfirm: () => void} | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    year: false,
    semester: false,
    subject: false,
    tags: false
  });
  
  const [filterYears, setFilterYears] = useState<string[]>([]);
  const [filterSemesters, setFilterSemesters] = useState<string[]>([]);
  const [filterSubjects, setFilterSubjects] = useState<string[]>([]);
  const [filterTags, setFilterTags] = useState<string[]>([]);

  const [newYear, setNewYear] = useState(new Date().getFullYear().toString());
  const [newSemester, setNewSemester] = useState('Fall');
  const [newSubject, setNewSubject] = useState('');
  const [newTopic, setNewTopic] = useState(''); 
  const [newDescription, setNewDescription] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [newNextReview, setNewNextReview] = useState(getThreeDaysLaterStr());
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('ek_mistakes', JSON.stringify(mistakes));
  }, [mistakes]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setShowFilterMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const availableYears = useMemo(() => Array.from(new Set(mistakes.map(m => m.year))).sort().reverse(), [mistakes]);

  const availableSemesters = useMemo(() => {
    const relevantMistakes = filterYears.length === 0 
      ? mistakes 
      : mistakes.filter(m => filterYears.includes(m.year));
    return Array.from(new Set(relevantMistakes.map(m => m.semester))).sort();
  }, [mistakes, filterYears]);

  const availableSubjects = useMemo(() => {
    const relevantMistakes = mistakes.filter(m => {
      const matchYear = filterYears.length === 0 || filterYears.includes(m.year);
      const matchSem = filterSemesters.length === 0 || filterSemesters.includes(m.semester);
      return matchYear && matchSem;
    });
    return Array.from(new Set(relevantMistakes.map(m => m.subject))).sort();
  }, [mistakes, filterYears, filterSemesters]);

  const availableTags = useMemo(() => {
    const relevantMistakes = mistakes.filter(m => {
      const matchYear = filterYears.length === 0 || filterYears.includes(m.year);
      const matchSem = filterSemesters.length === 0 || filterSemesters.includes(m.semester);
      const matchSub = filterSubjects.length === 0 || filterSubjects.includes(m.subject);
      return matchYear && matchSem && matchSub;
    });
    const tags = new Set<string>();
    relevantMistakes.forEach(m => m.tags.forEach(t => tags.add(t)));
    return Array.from(tags).sort();
  }, [mistakes, filterYears, filterSemesters, filterSubjects]);

  const filteredMistakes = useMemo(() => {
    const filtered = mistakes.filter(m => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesText = m.questionSnippet.toLowerCase().includes(q) || m.subject.toLowerCase().includes(q);
        const matchesTags = m.tags.some(t => t.toLowerCase().includes(q));
        if (!matchesText && !matchesTags) return false;
      }

      if (filterYears.length > 0 && !filterYears.includes(m.year)) return false;
      if (filterSemesters.length > 0 && !filterSemesters.includes(m.semester)) return false;
      if (filterSubjects.length > 0 && !filterSubjects.includes(m.subject)) return false;
      if (filterTags.length > 0 && !m.tags.some(t => filterTags.includes(t))) return false;

      return true;
    });

    return filtered.sort((a, b) => {
      const aIsUrgent = urgentSubjects.has(normalizeCourseLabel(a.subject));
      const bIsUrgent = urgentSubjects.has(normalizeCourseLabel(b.subject));

      if (aIsUrgent && !bIsUrgent) return -1;
      if (!aIsUrgent && bIsUrgent) return 1;
      return 0; 
    });

  }, [mistakes, searchQuery, filterYears, filterSemesters, filterSubjects, filterTags, urgentSubjects]);

  const activeFilterCount = filterYears.length + filterSemesters.length + filterSubjects.length + filterTags.length;

  const hasUnsavedChanges = () => {
    if (editingId) {
      const original = mistakes.find(m => m.id === editingId);
      if (!original) return false;
      if (newSubject !== original.subject) return true;
      if (newDescription !== original.questionSnippet) return true;
      if (newTopic !== original.tags.join(', ')) return true;
      return false;
    } 
    if (newSubject.trim() !== '') return true;
    if (newDescription.trim() !== '') return true;
    if (newTopic.trim() !== '') return true;
    if (newImage !== null) return true;
    return false;
  };

  const resetForm = () => {
    setNewYear(new Date().getFullYear().toString());
    setNewSemester('Fall');
    setNewSubject('');
    setNewTopic('');
    setNewDescription('');
    setNewImage(null);
    setNewNextReview(getThreeDaysLaterStr());
    setIsAnalyzing(false);
    setAnalysisComplete(false);
    setAiNotice(null);
    setAiAnalysisBypassed(false);
    setSaveSuccess(false);
    setEditingId(null);
    setIsModalOpen(false);
    setValidationError(null);
    setConfirmWarning(null);
    setShowDeleteConfirm(false);
    setIsDeleting(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAttemptClose = () => {
    if (hasUnsavedChanges()) {
      setConfirmWarning({
        title: "Discard Changes?",
        message: "You have unsaved details in this entry. Are you sure you want to discard them?",
        onConfirm: resetForm
      });
    } else {
      resetForm();
    }
  };

  const clearAllFilters = () => {
    setFilterYears([]);
    setFilterSemesters([]);
    setFilterSubjects([]);
    setFilterTags([]);
  };

  const toggleSection = (section: string) => {
    setCollapsedSections(prev => ({...prev, [section]: !prev[section]}));
  };

  const handleEditClick = (e: React.MouseEvent, mistake: Mistake) => {
    e.stopPropagation(); 
    setEditingId(mistake.id);
    setNewYear(mistake.year);
    setNewSemester(mistake.semester);
    setNewSubject(mistake.subject);
    setNewTopic(mistake.tags.join(', '));
    setNewDescription(mistake.questionSnippet);
    setNewImage(mistake.imageUrl || null);
    
    let reviewDate = getTomorrowStr(); 
    if (mistake.nextReview === 'Today') reviewDate = getTodayStr();
    else if (mistake.nextReview === 'Tomorrow') reviewDate = getTomorrowStr();
    else if (mistake.nextReview.match(/^\d{4}-\d{2}-\d{2}$/)) reviewDate = mistake.nextReview;
    setNewNextReview(reviewDate);
    
    setAnalysisComplete(false);
    setAiNotice(null);
    setAiAnalysisBypassed(false);
    setSaveSuccess(false);
    setShowDeleteConfirm(false);
    setIsDeleting(false);
    setValidationError(null);
    setConfirmWarning(null);
    setIsModalOpen(true);
  };

  const handleTriggerDelete = () => {
    if (editingId) setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    setIsDeleting(true);
    setTimeout(() => {
       setMistakes(prev => prev.filter(m => m.id !== editingId));
       setIsDeleting(false);
       resetForm();
    }, 800); 
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  const handleRemoveImage = () => {
    setNewImage(null);
    setAnalysisComplete(false);
    setAiNotice(null);
    setAiAnalysisBypassed(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyzeImage = async () => {
    if (!newImage) return;
    setIsAnalyzing(true);
    setValidationError(null);
    setAiNotice(null);
    try {
      const base64Data = newImage.split(',')[1];
      const mimeType = newImage.substring(newImage.indexOf(':') + 1, newImage.indexOf(';'));
      const res = await fetch('/api/ai/analyze-mistake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data, mimeType })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          data?.error ||
          'AI image analysis is currently unavailable because no API key is configured. You can type a description manually or save the entry now.';
        setAiNotice(message);
        setAiAnalysisBypassed(true);
        return;
      }

      if (data.text) {
        setNewDescription(data.text);
        setAnalysisComplete(true);
      } else {
        setAiNotice('No text could be extracted automatically. Please type a short description below or save as an attachment.');
        setAiAnalysisBypassed(true);
      }
    } catch (error) {
      console.error("Mistake Analysis Request Failed", error);
      setAiNotice("AI image analysis is unavailable right now. You can type your notes manually and save the entry.");
      setAiAnalysisBypassed(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const executeSave = async (bypassChecks: boolean) => {
    setConfirmWarning(null);
    let finalDescription = newDescription;
    const normalizedSubject = normalizeCourseLabel(newSubject);
    if (!finalDescription.trim()) {
       if (bypassChecks && newImage) {
         finalDescription = "Image Attachment";
       } else {
         setValidationError("Please enter a description.");
         return;
       }
    }
    const tags = newTopic.split(',').map(t => t.trim()).filter(t => t.length > 0);
    if (editingId) {
      setMistakes(prev => prev.map(m => {
        if (m.id === editingId) {
          return {
            ...m,
            year: newYear,
            semester: newSemester,
            subject: normalizedSubject,
            questionSnippet: finalDescription,
            tags: tags.length > 0 ? tags : ['General'],
            imageUrl: newImage || undefined,
            nextReview: newNextReview
          };
        }
        return m;
      }));
    } else {
      const newMistake: Mistake = {
        id: Date.now().toString(),
        year: newYear,
        semester: newSemester,
        subject: normalizedSubject,
        questionSnippet: finalDescription,
        tags: tags.length > 0 ? tags : ['General'],
        lastReviewed: 'Just now',
        nextReview: newNextReview,
        status: 'New',
        imageUrl: newImage || undefined
      };
      setMistakes([newMistake, ...mistakes]);
    }
    setSaveSuccess(true);
    setTimeout(() => {
      resetForm();
    }, 2500); 
  };

  const handleSaveMistake = async () => {
    setValidationError(null);
    if (!newSubject.trim()) {
      setValidationError("Please enter a Course Label.");
      return;
    }
    const hasDescription = newDescription.trim().length > 0;
    const hasAttachment = newImage !== null;
    
    if (!hasDescription && !hasAttachment) {
      setValidationError("Please add a description or an image.");
      return;
    }
    
    // Warn if image but no text
    if (!hasDescription && hasAttachment) {
       setConfirmWarning({
        title: "No Description?",
        message: "You haven't typed a description. Do you want to save as an 'Image Attachment' only?",
        onConfirm: () => executeSave(true)
      });
      return;
    }

    // Fixed: If text is present, save immediately (no confirmation needed for text-only)
    executeSave(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewImage(reader.result as string);
        setAnalysisComplete(false);
        setAiNotice(null);
        setAiAnalysisBypassed(false);
        setValidationError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    fileInputRef.current?.click();
  };

  const shouldShowAnalyzeButton = !newDescription.trim() && Boolean(newImage) && !analysisComplete && !aiAnalysisBypassed;

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col bg-slate-50 relative">
      <MistakeStyles />
      
      {/* Image Preview Modal */}
      {previewImage && (
        <div 
          className="absolute inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <button 
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
          >
            <X size={32} />
          </button>
          <img 
            src={previewImage} 
            alt="Preview" 
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()} 
          />
        </div>
      )}

      {/* New/Edit Mistake Modal */}
      {isModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 relative">
            
            {/* --- Delete Confirmation Overlay --- */}
            {showDeleteConfirm && (
              <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 animate-in fade-in duration-200 rounded-2xl">
                {isDeleting ? (
                  <div className="flex flex-col items-center justify-center animate-out zoom-out-90 duration-700">
                    <div className="relative">
                      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
                        <Trash2 size={40} className="text-red-500 animate-pulse" />
                      </div>
                      <RedDust />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">Deleting Entry...</h3>
                  </div>
                ) : (
                  <div className="text-center w-full max-w-xs animate-in slide-in-from-bottom-4 duration-300">
                    <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertCircle size={32} className="text-red-500" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Delete this mistake?</h3>
                    <p className="text-sm text-slate-500 mb-6">This action cannot be undone. The entry will be permanently removed from your notebook.</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={handleCancelDelete}
                        className="py-2.5 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={handleConfirmDelete}
                        className="py-2.5 px-4 rounded-xl bg-red-500 font-bold text-white hover:bg-red-600 shadow-md shadow-red-200 transition-colors"
                      >
                        Yes, Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* --- Unsaved Changes Confirmation Overlay --- */}
            {confirmWarning && (
              <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 animate-in fade-in duration-200 rounded-2xl">
                 <div className="text-center w-full max-w-xs animate-in slide-in-from-bottom-4 duration-300">
                    <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertTriangle size={32} className="text-amber-500" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">{confirmWarning.title}</h3>
                    <p className="text-sm text-slate-500 mb-6">{confirmWarning.message}</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setConfirmWarning(null)}
                        className="py-2.5 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                      >
                        Back
                      </button>
                      <button 
                        onClick={confirmWarning.onConfirm}
                        className="py-2.5 px-4 rounded-xl bg-slate-900 font-bold text-white hover:bg-slate-800 shadow-md transition-colors"
                      >
                        Confirm
                      </button>
                    </div>
                 </div>
              </div>
            )}

            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 flex-shrink-0">
              <h3 className="text-lg font-bold text-slate-800">
                {editingId ? 'Edit Mistake Entry' : 'New Mistake Entry'}
              </h3>
              <button onClick={handleAttemptClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase">Year</label>
                   <div className="relative">
                      <select 
                        value={newYear}
                        onChange={(e) => setNewYear(e.target.value)}
                        className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5"
                      >
                        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                   </div>
                </div>
                <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase">Semester</label>
                   <div className="relative">
                      <select 
                        value={newSemester}
                        onChange={(e) => setNewSemester(e.target.value)}
                        className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5"
                      >
                        {SEMESTERS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                   </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Course Label</label>
                <input 
                  type="text" 
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 outline-none placeholder:text-slate-400" 
                  placeholder="e.g. MATH 101"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Topics / Tags</label>
                <div className="relative">
                   <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                   <input 
                    type="text" 
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    className="w-full pl-9 bg-white border border-slate-200 text-slate-800 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 outline-none placeholder:text-slate-400" 
                    placeholder="e.g. Calculus, Limits (comma separated)"
                  />
                </div>
              </div>

               {/* New Attachment Section */}
               <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-500 uppercase">Attachment</label>
                  </div>
                  
                  {newImage ? (
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 group">
                      <img src={newImage} alt="Attachment" className="max-h-64 w-full object-contain" />
                      <button 
                        onClick={handleRemoveImage}
                        className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={triggerFileInput}
                      className="w-full h-32 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all gap-2"
                    >
                      <Camera size={24} />
                      <span className="text-sm font-bold">Upload Image / Screenshot</span>
                    </button>
                  )}
               </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Question / Description</label>
                <textarea 
                  rows={4}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-800 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 outline-none placeholder:text-slate-400 resize-none"
                  placeholder="Describe the mistake, question, or paste the problem text here..."
                ></textarea>
              </div>

              <div className="space-y-1.5">
                 <label className="text-xs font-bold text-slate-500 uppercase">Next Review Date</label>
                 <div className="relative">
                    <CalendarIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="date"
                      value={newNextReview}
                      onChange={(e) => setNewNextReview(e.target.value)}
                      className="w-full pl-9 bg-white border border-slate-200 text-slate-800 text-sm rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-2.5 outline-none"
                    />
                 </div>
              </div>
              
              {/* Polite AI Notice */}
              {aiNotice && (
                 <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-lg flex items-start gap-2">
                   <Info size={16} className="flex-shrink-0 mt-0.5 text-amber-600" />
                   <span className="leading-relaxed">{aiNotice}</span>
                 </div>
              )}

              {/* Validation Error */}
              {validationError && (
                 <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg flex items-start gap-2">
                   <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                   <span>{validationError}</span>
                 </div>
              )}
              
              {/* Hidden File Input */}
              <input 
                type="file" 
                ref={fileInputRef} 
                accept="image/*" 
                className="hidden" 
                onChange={handleFileChange} 
              />
            </div>
            
            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center gap-3">
               {editingId ? (
                 <button 
                   onClick={handleTriggerDelete}
                   className="text-red-500 font-bold text-sm flex items-center gap-1 hover:text-red-600 hover:underline px-2"
                 >
                   <Trash2 size={16} /> Delete
                 </button>
               ) : (
                 <div></div> 
               )}
               
               <div className="flex gap-3">
                  <button 
                    onClick={handleAttemptClose}
                    disabled={isAnalyzing || saveSuccess}
                    className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-200 rounded-lg transition-colors text-sm disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={shouldShowAnalyzeButton ? handleAnalyzeImage : handleSaveMistake}
                    disabled={isAnalyzing || saveSuccess}
                    className={`relative overflow-visible px-6 py-2 text-white font-bold rounded-lg shadow-md transition-all text-sm flex items-center gap-2 disabled:opacity-100 min-w-[120px] justify-center ${
                      (analysisComplete || saveSuccess) ? 'bg-green-600 hover:bg-green-700 shadow-green-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                    }`}
                  >
                    {/* Button text Logic */}
                    {isAnalyzing ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : saveSuccess ? (
                      <>
                        <CheckCircle2 size={16} />
                        <span>Done</span>
                        <GreenFireworks />
                      </>
                    ) : shouldShowAnalyzeButton ? (
                      <>
                        <Sparkles size={16} />
                        <span>Analyze Attachment</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>{editingId ? 'Update Entry' : 'Save Entry'}</span>
                      </>
                    )}
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <header className="px-8 py-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Mistake Notebook</h1>
          <p className="text-slate-500 mt-1">Track errors, tag topics, and master concepts with spaced repetition.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 font-medium shadow-sm transition-colors active:scale-95"
        >
          <Plus size={18} />
          <span>Add Mistake</span>
        </button>
      </header>
      
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-6xl mx-auto pb-4">
          
          {/* Filters - Keep existing code */}
          <div className="flex items-center gap-4 mb-6 relative">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by question, subject or tag..." 
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm shadow-sm"
              />
            </div>
            
            <div className="relative" ref={filterMenuRef}>
              <button 
                onClick={() => setShowFilterMenu(!showFilterMenu)}
                className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium shadow-sm transition-all ${
                  activeFilterCount > 0 
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Filter size={16} />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-indigo-600 text-white text-[10px] rounded-full">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {showFilterMenu && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-100 z-20 overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[80vh]">
                  {/* ... Filter Menu Content ... */}
                  <div className="p-3 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center flex-shrink-0">
                    <span className="text-xs font-bold text-slate-500 uppercase">Hierarchical Filter</span>
                    {activeFilterCount > 0 && (
                      <button onClick={clearAllFilters} className="text-xs font-semibold text-indigo-600 hover:underline">Clear All</button>
                    )}
                  </div>
                  
                  <div className="overflow-y-auto flex-1 p-2 space-y-1">
                    {/* ... (Years, Semesters, Subjects, Tags sections) ... */}
                    <div className="mb-2">
                       <div 
                         onClick={() => toggleSection('year')}
                         className="flex items-center justify-between px-2 py-1.5 cursor-pointer hover:bg-slate-50 rounded-lg group select-none"
                       >
                         <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 group-hover:text-slate-600 transition-colors">
                           <CalendarDays size={12} /> Year
                         </h4>
                         <ChevronDown size={12} className={`text-slate-400 transition-transform duration-200 ${collapsedSections.year ? '-rotate-90' : ''}`} />
                       </div>
                       {!collapsedSections.year && (
                         <div className="mt-1 animate-in slide-in-from-top-1 duration-200">
                           {availableYears.length === 0 ? <p className="px-3 text-xs text-slate-300 italic">No Data</p> :
                             availableYears.map(year => (
                                <FilterCheckbox 
                                  key={year} 
                                  label={year} 
                                  checked={filterYears.includes(year)}
                                  onChange={() => setFilterYears(prev => prev.includes(year) ? prev.filter(y => y !== year) : [...prev, year])}
                                />
                             ))
                           }
                         </div>
                       )}
                    </div>
                    {/* ... (Remaining filter sections) ... */}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Grid of Mistakes */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMistakes.map((mistake) => {
              const isUrgent = urgentSubjects.has(normalizeCourseLabel(mistake.subject));
              
              return (
                <div 
                  key={mistake.id} 
                  onClick={(e) => handleEditClick(e, mistake)}
                  className={`relative bg-white rounded-xl border p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer group active:scale-[0.98] ${
                    isUrgent ? 'urgent-flash border-red-200 bg-red-50/10' : 'border-slate-200 hover:border-indigo-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex flex-col gap-1">
                       <div className="flex items-center gap-1 text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                         <span>{mistake.semester} {mistake.year}</span>
                       </div>
                       <div className="flex items-center gap-1.5">
                         <span className="inline-block px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wide group-hover:bg-indigo-100 transition-colors self-start">
                          {mistake.subject}
                        </span>
                        {isUrgent && <UrgentIcon />}
                       </div>
                    </div>
                    <div className="flex items-center gap-1 relative">
                       {mistake.imageUrl && (
                         <button 
                           onClick={(e) => {
                             e.stopPropagation();
                             setPreviewImage(mistake.imageUrl!);
                           }}
                           className="text-slate-400 hover:text-indigo-600 p-1 hover:bg-indigo-50 rounded-full transition-all"
                           title="View Attachment"
                         >
                           <ImageIcon size={16} />
                         </button>
                       )}
                       
                       <div className="relative">
                         <button 
                          onClick={(e) => handleEditClick(e, mistake)}
                          className={`p-1 rounded-full transition-all text-slate-300 hover:text-indigo-600 hover:bg-indigo-50`}
                        >
                          <MoreHorizontal size={18} />
                        </button>
                       </div>
                    </div>
                  </div>
                  
                  <h3 className="text-slate-800 font-semibold mb-3 line-clamp-2 min-h-[3rem] group-hover:text-indigo-900">
                    {mistake.questionSnippet}
                  </h3>
  
                  <div className="flex flex-wrap gap-2 mb-4">
                    {mistake.tags.map((tag, idx) => (
                      <div key={`${tag}-${idx}`} className="flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        <Tag size={10} />
                        {tag}
                      </div>
                    ))}
                  </div>
  
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className={`flex items-center gap-1.5 font-medium ${
                      mistake.nextReview === 'Today' ? 'text-red-500' : 'text-slate-500'
                    }`}>
                      <Clock size={14} />
                      <span>Review: {mistake.nextReview}</span>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Empty State / Upsell Placeholder */}
            {filteredMistakes.length === 0 && (searchQuery || activeFilterCount > 0) && (
               <div className="col-span-full py-12 text-center text-slate-400">
                 <Search size={48} className="mx-auto mb-4 opacity-20" />
                 <p>No mistakes match your filter.</p>
                 <button onClick={() => { setSearchQuery(''); clearAllFilters(); }} className="text-indigo-600 font-bold mt-2 hover:underline">Clear Filters</button>
               </div>
            )}

            {!searchQuery && activeFilterCount === 0 && (
              <div 
                onClick={() => { resetForm(); setIsModalOpen(true); }}
                className="border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center text-slate-400 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all cursor-pointer active:scale-95 group"
              >
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-indigo-100 transition-colors">
                  <Plus size={24} className="text-slate-400 group-hover:text-indigo-600" />
                </div>
                <p className="font-medium">Create New Entry</p>
                <p className="text-xs mt-1 opacity-70">Upload image or type text</p>
              </div>
            )}
          </div>

          <div className="text-center pt-3 border-t border-slate-200 mt-4">
             <p className="text-[10px] text-slate-300 opacity-80">© 2026 Studigo. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MistakeNotebook;