import React, { useState, useEffect } from 'react';
import { CheckSquare, AlertCircle, Plus, Minus, X, Tag, Calendar as CalendarIcon, GripVertical, SlidersHorizontal, Wand2, CheckCircle2, Trash2 } from 'lucide-react';

// ... (existing imports, styles, and helpers like normalizeCourseLabel, GreenFireworks, RedDust)

// --- Utility: Normalize Course Label ---
const normalizeCourseLabel = (label: string): string => {
  if (!label) return '';
  // Remove all spaces, uppercase
  let clean = label.replace(/\s+/g, '').toUpperCase();
  // Insert space between letters and numbers (e.g. ECON101 -> ECON 101)
  return clean.replace(/([A-Z]+)(\d+)/, '$1 $2').trim();
};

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

// ... (INITIAL_TASKS interface and data)

interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

interface Task {
  id: string;
  title: string;
  courseLabel: string;
  dueDate: Date;
  subtasks: SubTask[];
}

const INITIAL_TASKS: Task[] = [
  {
    id: '1',
    title: 'Macroeconomics Final Paper',
    courseLabel: 'ECON 101',
    dueDate: new Date(new Date().setDate(new Date().getDate() + 2)), // 2 days from now
    subtasks: [
      { id: '1-1', text: 'Research Topic Selection', completed: true },
      { id: '1-2', text: 'Outline & Thesis Statement', completed: true },
      { id: '1-3', text: 'Draft Introduction & Body Paragraphs', completed: false },
      { id: '1-4', text: 'Final Review & Bibliography', completed: false },
    ]
  },
  {
    id: '2',
    title: 'CS Data Structures Project',
    courseLabel: 'CS 201',
    dueDate: new Date(new Date().setDate(new Date().getDate() + 6)), // 6 days from now
    subtasks: [
      { id: '2-1', text: 'Setup Git Repository', completed: true },
      { id: '2-2', text: 'Implement Binary Search Tree', completed: false },
      { id: '2-3', text: 'Write Unit Tests', completed: false },
      { id: '2-4', text: 'Documentation', completed: false },
    ]
  },
  {
    id: '3',
    title: 'History Reading Response',
    courseLabel: 'HIST 300',
    dueDate: new Date(new Date().setDate(new Date().getDate() + 1)), // 1 day from now
    subtasks: [
      { id: '3-1', text: 'Read Chapter 4', completed: false },
      { id: '3-2', text: 'Write Summary', completed: false },
    ]
  }
];

const TaskPlanner: React.FC = () => {
  // ... (All logic: State, Effects, Handlers - No changes needed here)
  const [tasks, setTasks] = useState<Task[]>(() => {
    let loadedTasks: Task[] = [];
    try {
      const saved = localStorage.getItem('ek_tasks');
      if (saved) {
        loadedTasks = JSON.parse(saved).map((t: any) => ({
          ...t,
          courseLabel: normalizeCourseLabel(t.courseLabel), 
          dueDate: new Date(t.dueDate) 
        }));
      }
    } catch (e) {
      console.error('Failed to load tasks from local storage');
    }
    
    if (loadedTasks.length === 0) {
      loadedTasks = INITIAL_TASKS.map(t => ({...t, courseLabel: normalizeCourseLabel(t.courseLabel)}));
    }

    // Default Sort: Due Date Ascending (Urgent first)
    return loadedTasks.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  });

  const [activeTaskId, setActiveTaskId] = useState<string>(() => {
     return tasks.length > 0 ? tasks[0].id : '';
  });
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [planMode, setPlanMode] = useState<'Short' | 'Long' | 'Custom'>('Custom');
  const [createSuccess, setCreateSuccess] = useState(false);

  const [savedLabels, setSavedLabels] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ek_task_labels');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return Array.from(new Set(INITIAL_TASKS.map(t => normalizeCourseLabel(t.courseLabel))));
  });
  
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'label' | 'task', id: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Task Reordering State
  const [draggedTaskIndex, setDraggedTaskIndex] = useState<number | null>(null);
  
  // Subtask Reordering State
  const [draggedSubtaskIndex, setDraggedSubtaskIndex] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem('ek_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('ek_task_labels', JSON.stringify(savedLabels));
  }, [savedLabels]);

  const [draggedLabelIndex, setDraggedLabelIndex] = useState<number | null>(null);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [newTaskDate, setNewTaskDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });

  const calculateProgress = (subtasks: SubTask[]) => {
    if (subtasks.length === 0) return 0;
    return Math.round((subtasks.filter(t => t.completed).length / subtasks.length) * 100);
  };

  const activeTask = tasks.find(t => t.id === activeTaskId) || tasks[0];

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks(tasks.map(task => {
      if (task.id !== taskId) return task;
      return {
        ...task,
        subtasks: task.subtasks.map(st => 
          st.id === subtaskId ? { ...st, completed: !st.completed } : st
        )
      };
    }));
  };

  const handleSubtaskTextChange = (taskId: string, subtaskId: string, newText: string) => {
    setTasks(tasks.map(task => {
      if (task.id !== taskId) return task;
      return {
        ...task,
        subtasks: task.subtasks.map(st => 
          st.id === subtaskId ? { ...st, text: newText } : st
        )
      };
    }));
  };

  const generateSmartSubtasks = (title: string, mode: 'Short' | 'Long'): SubTask[] => {
    const t = title.toLowerCase();
    const now = Date.now();
    let steps: string[] = [];

    if (t.includes('project') || t.includes('code') || t.includes('program') || t.includes('app') || t.includes('structure')) {
      if (mode === 'Short') {
        steps = ['System Architecture Design', 'Core Implementation', 'Testing & Documentation'];
      } else {
        steps = ['Requirements Analysis', 'System Architecture & DB Design', 'Environment Setup', 'Core Feature Implementation', 'Unit & Integration Testing', 'Final Deployment & Docs'];
      }
    } else if (t.includes('paper') || t.includes('essay') || t.includes('thesis') || t.includes('report') || t.includes('research')) {
      if (mode === 'Short') {
        steps = ['Outline & Thesis', 'Draft Body Content', 'Final Polish & Citations'];
      } else {
        steps = ['Topic Research & Selection', 'Detailed Outline & Thesis', 'Literature Review', 'Draft Introduction & Body', 'Peer Review & Revisions', 'Final Polish & Bibliography'];
      }
    } else if (t.includes('reading') || t.includes('summary') || t.includes('chapter') || t.includes('book')) {
      if (mode === 'Short') {
        steps = ['Read Material', 'Key Takeaways Note', 'Write Summary'];
      } else {
        steps = ['Pre-reading Skim', 'Read Section 1 & 2', 'Read Section 3 & 4', 'Highlight Key Concepts', 'Draft Summary Response', 'Final Review'];
      }
    } else if (t.includes('exam') || t.includes('test') || t.includes('midterm') || t.includes('final')) {
      if (mode === 'Short') {
        steps = ['Review Lecture Notes', 'Practice Problems', 'Mock Exam'];
      } else {
        steps = ['Organize Study Materials', 'Review Lectures 1-5', 'Review Lectures 6-10', 'Make Flashcards', 'Practice Past Papers', 'Final Cram Session'];
      }
    } else {
      if (mode === 'Short') {
        steps = ['Phase 1: Planning', 'Phase 2: Execution', 'Phase 3: Review'];
      } else {
        steps = ['Initial Planning', 'Resource Gathering', 'First Draft / Prototype', 'Review Iteration', 'Refining Details', 'Final Submission'];
      }
    }

    return steps.map((text, i) => ({
      id: `${now}-${i}-${Math.random()}`, // Unique ID
      text: text,
      completed: false
    }));
  };

  const handleSmartPlanSwitch = (taskId: string, taskTitle: string, mode: 'Short' | 'Long') => {
    setPlanMode(mode);
    setTasks(tasks.map(task => {
      if (task.id !== taskId) return task;
      return {
        ...task,
        subtasks: generateSmartSubtasks(taskTitle, mode)
      };
    }));
  };

  const updateSubtaskCount = (taskId: string, targetCount: number) => {
    setTasks(tasks.map(task => {
      if (task.id !== taskId) return task;
      
      let currentSubtasks = [...task.subtasks];
      
      if (targetCount > currentSubtasks.length) {
        const countToAdd = targetCount - currentSubtasks.length;
        for (let i = 0; i < countToAdd; i++) {
          currentSubtasks.push({
            id: Date.now().toString() + Math.random().toString(),
            text: 'New Step',
            completed: false
          });
        }
      } else if (targetCount < currentSubtasks.length) {
        currentSubtasks = currentSubtasks.slice(0, targetCount);
      }

      return { ...task, subtasks: currentSubtasks };
    }));
    
    if (targetCount === 3) setPlanMode('Short');
    else if (targetCount === 6) setPlanMode('Long');
    else setPlanMode('Custom');
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim() || !newTaskLabel.trim() || !newTaskDate) return;
    const normalizedLabel = normalizeCourseLabel(newTaskLabel);
    const initialSubtasks = generateSmartSubtasks(newTaskTitle, 'Short');

    const newTask: Task = {
      id: Date.now().toString(),
      title: newTaskTitle,
      courseLabel: normalizedLabel,
      dueDate: new Date(newTaskDate),
      subtasks: initialSubtasks
    };

    setTasks([newTask, ...tasks]);
    setActiveTaskId(newTask.id); 

    if (!savedLabels.includes(normalizedLabel)) {
      setSavedLabels(prev => [...prev, normalizedLabel]);
    }
    
    setCreateSuccess(true);
    
    setTimeout(() => {
        setNewTaskTitle('');
        setNewTaskLabel('');
        const d = new Date();
        d.setDate(d.getDate() + 7);
        setNewTaskDate(d.toISOString().split('T')[0]);
        setIsModalOpen(false);
        setCreateSuccess(false);
    }, 2500);
  };

  const getDaysRemaining = (date: Date) => {
    const diffTime = date.getTime() - new Date().getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    return diffDays;
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedLabelIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault(); 
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedLabelIndex === null || draggedLabelIndex === targetIndex) return;

    const newLabels = [...savedLabels];
    const [draggedItem] = newLabels.splice(draggedLabelIndex, 1);
    newLabels.splice(targetIndex, 0, draggedItem);
    
    setSavedLabels(newLabels);
    setDraggedLabelIndex(null);
  };

  // --- Task Reordering Handlers ---
  const handleTaskDragStart = (e: React.DragEvent, index: number) => {
    setDraggedTaskIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleTaskDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedTaskIndex === null) return;
    
    // Smooth Reordering: Swap items as we drag over them
    if (draggedTaskIndex !== index) {
      const newTasks = [...tasks];
      const draggedItem = newTasks[draggedTaskIndex];
      // Remove from old position
      newTasks.splice(draggedTaskIndex, 1);
      // Insert at new position
      newTasks.splice(index, 0, draggedItem);
      
      setTasks(newTasks);
      setDraggedTaskIndex(index); // Update dragged index to new position
    }
  };

  const handleTaskDragEnd = () => {
    setDraggedTaskIndex(null);
  };

  // --- Subtask Reordering Handlers ---
  const handleSubtaskDragStart = (e: React.DragEvent, index: number) => {
    e.stopPropagation();
    setDraggedSubtaskIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleSubtaskDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedSubtaskIndex === null || draggedSubtaskIndex === index) return;

    // We need to update the subtasks order within the active task
    const newTasks = [...tasks];
    const taskIndex = newTasks.findIndex(t => t.id === activeTaskId);
    if (taskIndex === -1) return;

    const task = { ...newTasks[taskIndex] };
    const newSubtasks = [...task.subtasks];
    
    // Move item
    const item = newSubtasks[draggedSubtaskIndex];
    newSubtasks.splice(draggedSubtaskIndex, 1);
    newSubtasks.splice(index, 0, item);
    
    task.subtasks = newSubtasks;
    newTasks[taskIndex] = task;
    
    setTasks(newTasks);
    setDraggedSubtaskIndex(index);
  };

  const handleSubtaskDragEnd = () => {
    setDraggedSubtaskIndex(null);
  };

  const handleDeleteLabelTrigger = (label: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTarget({ type: 'label', id: label });
    setShowDeleteConfirm(true);
  };

  const handleDeleteTaskTrigger = (taskId: string) => {
    setDeleteTarget({ type: 'task', id: taskId });
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    setIsDeleting(true);
    setTimeout(() => {
      if (deleteTarget?.type === 'label') {
        setSavedLabels(prev => prev.filter(label => label !== deleteTarget.id));
      } else if (deleteTarget?.type === 'task') {
        const newTasks = tasks.filter(t => t.id !== deleteTarget.id);
        setTasks(newTasks);
        if (activeTaskId === deleteTarget.id && newTasks.length > 0) {
          setActiveTaskId(newTasks[0].id);
        } else if (newTasks.length === 0) {
          setActiveTaskId('');
        }
      }
      setDeleteTarget(null);
      setShowDeleteConfirm(false);
      setIsDeleting(false);
    }, 800);
  };

  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setDeleteTarget(null);
  };

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col bg-slate-50 relative">
      
      {/* Delete Confirmation Overlay */}
      {showDeleteConfirm && (
        <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm flex flex-col items-center justify-center relative animate-in zoom-in-95 duration-200">
             {isDeleting ? (
                <div className="flex flex-col items-center justify-center py-4 animate-out zoom-out-90 duration-700">
                  <div className="relative">
                    <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
                      <Trash2 size={40} className="text-red-500 animate-pulse" />
                    </div>
                    <RedDust />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800">Deleting...</h3>
                </div>
              ) : (
                <div className="text-center w-full animate-in slide-in-from-bottom-4 duration-300">
                  <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertCircle size={32} className="text-red-500" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">
                    Delete {deleteTarget?.type === 'label' ? 'Label' : 'Task'}?
                  </h3>
                  <p className="text-sm text-slate-500 mb-6">
                    This action cannot be undone. {deleteTarget?.type === 'task' ? 'The task and its progress' : 'The label'} will be permanently removed.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={cancelDelete}
                      className="py-2.5 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={confirmDelete}
                      className="py-2.5 px-4 rounded-xl bg-red-500 font-bold text-white hover:bg-red-600 shadow-md shadow-red-200 transition-colors"
                    >
                      Yes, Delete
                    </button>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* New Task Modal Overlay */}
      {isModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-800">Add New Assignment</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700">Task Title</label>
                <input 
                  type="text" 
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. History Research Paper"
                  className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Course Label</label>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={newTaskLabel}
                      onChange={(e) => setNewTaskLabel(e.target.value)}
                      placeholder="e.g. HIST 300"
                      className="w-full pl-4 pr-10 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                    />
                    <div className="absolute right-0 top-0 h-full w-10 flex items-center justify-center text-slate-400 pointer-events-none">
                      <Tag size={18} />
                    </div>
                  </div>
                  
                  {/* Label Suggestions with Drag and Drop */}
                  {savedLabels.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {savedLabels.map((label, index) => (
                        <div 
                          key={label}
                          draggable
                          onDragStart={(e) => handleDragStart(e, index)}
                          onDragOver={(e) => handleDragOver(e, index)}
                          onDrop={(e) => handleDrop(e, index)}
                          onClick={() => setNewTaskLabel(label)}
                          className={`
                            px-2 py-1 rounded text-[10px] font-bold border flex items-center gap-1 cursor-move transition-all select-none
                            ${normalizeCourseLabel(newTaskLabel) === label 
                              ? 'bg-indigo-100 text-indigo-700 border-indigo-200 ring-1 ring-indigo-200' 
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}
                            ${draggedLabelIndex === index ? 'opacity-40 scale-95' : 'opacity-100'}
                          `}
                        >
                          <GripVertical size={8} className="text-slate-400" />
                          <span>{label}</span>
                          <button 
                            onClick={(e) => handleDeleteLabelTrigger(label, e)}
                            className="text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full p-0.5 transition-colors ml-1 cursor-pointer"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700">Due Date</label>
                  <div className="relative">
                    <input 
                      type="date" 
                      value={newTaskDate}
                      onChange={(e) => setNewTaskDate(e.target.value)}
                      className="w-full pl-4 pr-10 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:top-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
                    />
                    <div className="absolute right-0 top-0 h-full w-10 flex items-center justify-center text-slate-400 pointer-events-none">
                      <CalendarIcon size={18} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button 
                  onClick={handleAddTask}
                  disabled={createSuccess}
                  className={`relative overflow-visible w-full py-3 rounded-xl font-bold shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
                      createSuccess 
                        ? 'bg-green-600 hover:bg-green-700 text-white shadow-green-200'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'
                  }`}
                >
                  {createSuccess ? (
                    <>
                        <CheckCircle2 size={20} />
                        <span>Task Created</span>
                        <GreenFireworks />
                    </>
                  ) : (
                    <span>Create Task</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="px-8 py-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Task Planner</h1>
          <p className="text-slate-500 mt-1">Manage deadlines, breakdown coursework, and stay ahead.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 font-medium shadow-sm transition-colors active:scale-95"
        >
          <Plus size={18} />
          <span>New Task</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-5xl mx-auto space-y-8 pb-4">
          
          {/* Urgent DDLs - Manual Order with Drag n Drop */}
          <section>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800 mb-4">
              <AlertCircle size={20} className="text-red-500" />
              Tasks & Deadlines
            </h2>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
              {tasks.map((task, index) => {
                const progress = calculateProgress(task.subtasks);
                const isActive = task.id === activeTaskId;
                const isCompleted = progress === 100 && task.subtasks.length > 0;
                const daysLeft = getDaysRemaining(task.dueDate);
                const month = task.dueDate.toLocaleString('default', { month: 'short' });
                const day = task.dueDate.getDate();
                const isDragging = draggedTaskIndex === index;

                return (
                  <div 
                    key={task.id} 
                    onClick={() => setActiveTaskId(task.id)}
                    draggable
                    onDragStart={(e) => handleTaskDragStart(e, index)}
                    onDragOver={(e) => handleTaskDragOver(e, index)}
                    onDragEnd={handleTaskDragEnd}
                    className={`
                      relative p-4 flex items-center gap-4 cursor-pointer group transition-all duration-300
                      ${isActive ? 'bg-indigo-50/50' : 'hover:bg-slate-50'} 
                      ${isCompleted ? 'opacity-60 grayscale-[0.5]' : ''}
                      ${isDragging ? 'bg-indigo-50 scale-[1.02] shadow-xl ring-2 ring-indigo-200 z-10 opacity-90' : ''}
                    `}
                  >
                    {/* Active Indicator Line */}
                    {isActive && (
                      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-600"></div>
                    )}

                    {/* Drag Handle */}
                    <div className="text-slate-300 group-hover:text-slate-400 cursor-grab active:cursor-grabbing p-1">
                      <GripVertical size={16} />
                    </div>
                    
                    <div className={`w-12 h-12 rounded-lg flex flex-col items-center justify-center flex-shrink-0 transition-colors ${
                       isCompleted ? 'bg-slate-100 text-slate-400' :
                       daysLeft <= 3 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                    }`}>
                      <span className="text-xs font-bold uppercase">{month}</span>
                      <span className="text-lg font-bold leading-none">{day}</span>
                    </div>
                    <div className="flex-1">
                      <h3 className={`font-bold transition-colors ${
                        isCompleted ? 'text-slate-400 line-through decoration-2 decoration-slate-300' :
                        isActive ? 'text-indigo-700' : 'text-slate-800 group-hover:text-indigo-600'
                      }`}>
                        {task.title}
                      </h3>
                      <div className="flex items-center gap-3 mt-1">
                         <span className={`text-xs font-medium px-2 py-0.5 rounded border ${
                           isCompleted ? 'bg-slate-50 text-slate-400 border-slate-100' : 'text-slate-500 bg-slate-100 border-slate-200'
                         }`}>
                           {task.courseLabel}
                         </span>
                         <span className={`text-xs font-medium ${
                           isCompleted ? 'text-slate-400' :
                           daysLeft <= 3 ? 'text-red-500' : 'text-slate-500'
                         }`}>
                           {isCompleted ? 'All steps completed' : daysLeft < 0 ? 'Overdue' : daysLeft === 0 ? 'Due Today' : `Due in ${daysLeft} days`}
                         </span>
                      </div>
                    </div>
                    <div className="text-right px-4 min-w-[120px]">
                      <div className="flex justify-between text-xs font-semibold text-slate-400 mb-1">
                        <span>Progress</span>
                        <span className={isActive && !isCompleted ? 'text-indigo-600' : ''}>{progress}%</span>
                      </div>
                      <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden ml-auto">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            isCompleted ? 'bg-green-500/50' :
                            progress === 100 ? 'bg-green-500' : daysLeft <= 3 ? 'bg-red-500' : 'bg-indigo-500'
                          }`}
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {tasks.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <p className="text-slate-400">No tasks found. Create one to get started!</p>
                </div>
            )}
          </section>

          {/* Active Task Breakdown */}
          {activeTask && (
            <section className="animate-in slide-in-from-bottom-4 duration-300">
               <div className="flex items-center justify-between mb-4">
                 <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
                  <CheckSquare size={20} className="text-indigo-600" />
                  Breakdown: {activeTask.title}
                 </h2>
                 <button 
                   onClick={() => handleDeleteTaskTrigger(activeTask.id)}
                   className="text-slate-400 hover:text-red-500 flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
                 >
                   <Trash2 size={14} />
                   Delete Task
                 </button>
               </div>
               
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 transition-all hover:shadow-md">
                
                {/* Header & Progress */}
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">{activeTask.title}</h3>
                    <p className="text-sm text-slate-500">
                      {activeTask.subtasks.length} steps to complete • <span className="text-indigo-600 font-medium">Smart Breakdown Active</span>
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-full border-4 flex items-center justify-center text-xs font-bold transition-all ${
                    calculateProgress(activeTask.subtasks) === 100 
                      ? 'border-green-100 text-green-700 bg-green-50' 
                      : 'border-indigo-100 border-t-indigo-600 text-indigo-700'
                  }`}>
                    {calculateProgress(activeTask.subtasks)}%
                  </div>
                </div>

                {/* Plan Configuration Panel (Short/Long + Quantity) */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50 p-4 rounded-xl mb-6 border border-slate-100 gap-4">
                  
                  {/* Toggle: Short vs Long */}
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                      <Wand2 size={18} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">AI Plan Type</span>
                      <div className="flex items-center gap-2 mt-1">
                        <button 
                          onClick={() => handleSmartPlanSwitch(activeTask.id, activeTask.title, 'Short')}
                          className={`px-3 py-1 text-xs font-bold rounded-md transition-all border ${
                            planMode === 'Short' 
                              ? 'bg-white text-indigo-600 border-indigo-200 shadow-sm' 
                              : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-200/50'
                          }`}
                        >
                          Short
                        </button>
                        <button 
                          onClick={() => handleSmartPlanSwitch(activeTask.id, activeTask.title, 'Long')}
                          className={`px-3 py-1 text-xs font-bold rounded-md transition-all border ${
                            planMode === 'Long' 
                              ? 'bg-white text-indigo-600 border-indigo-200 shadow-sm' 
                              : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-200/50'
                          }`}
                        >
                          Long
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Divider (Mobile hidden) */}
                  <div className="hidden sm:block w-px h-10 bg-slate-200"></div>

                  {/* Quantity Counter */}
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="flex-1 sm:flex-none">
                       <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-1">Manual Adjust</span>
                       <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200 px-1 py-1 shadow-sm w-fit">
                          <button 
                            onClick={() => updateSubtaskCount(activeTask.id, Math.max(0, activeTask.subtasks.length - 1))}
                            className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-500 transition-colors"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="text-sm font-bold text-slate-800 w-6 text-center">{activeTask.subtasks.length}</span>
                          <button 
                            onClick={() => updateSubtaskCount(activeTask.id, activeTask.subtasks.length + 1)}
                            className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 text-slate-500 transition-colors"
                          >
                            <Plus size={14} />
                          </button>
                       </div>
                    </div>
                  </div>

                </div>

                {/* Subtask List */}
                <div className="space-y-3">
                  {activeTask.subtasks.map((subtask, index) => {
                    const isDragged = draggedSubtaskIndex === index;
                    return (
                    <div 
                      key={subtask.id} 
                      draggable
                      onDragStart={(e) => handleSubtaskDragStart(e, index)}
                      onDragOver={(e) => handleSubtaskDragOver(e, index)}
                      onDragEnd={handleSubtaskDragEnd}
                      onClick={() => toggleSubtask(activeTask.id, subtask.id)}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-grab active:cursor-grabbing transition-all active:scale-[0.99] group ${
                        subtask.completed 
                          ? 'bg-slate-50 border-transparent opacity-60' 
                          : 'bg-white border-slate-200 hover:border-indigo-300 shadow-sm'
                        }
                        ${isDragged ? 'opacity-40 scale-[0.98] ring-2 ring-indigo-200 bg-indigo-50' : ''}
                      `}
                    >
                      <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                        subtask.completed ? 'bg-indigo-600 text-white' : 'border-2 border-slate-300 group-hover:border-indigo-500'
                      }`}>
                        {subtask.completed && <CheckSquare size={12} />}
                      </div>
                      
                      {/* Editable Subtask Input */}
                      <input 
                        type="text"
                        value={subtask.text}
                        onChange={(e) => handleSubtaskTextChange(activeTask.id, subtask.id, e.target.value)}
                        onClick={(e) => e.stopPropagation()} 
                        className={`flex-1 bg-transparent border-none outline-none text-sm truncate cursor-text ${
                          subtask.completed ? 'text-slate-500 line-through' : 'font-medium text-slate-800'
                        }`}
                      />

                      {!subtask.completed && (
                         <span className="ml-auto text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                           Complete
                         </span>
                      )}
                    </div>
                  )})}
                  {activeTask.subtasks.length === 0 && (
                    <div className="text-center py-8 text-slate-400 text-sm bg-slate-50 rounded-lg border border-dashed border-slate-200">
                      No steps defined. Add steps using the controls above.
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
          
          <div className="text-center pt-3 border-t border-slate-200 mt-4">
             <p className="text-[10px] text-slate-300 opacity-80">© 2026 Studigo. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskPlanner;