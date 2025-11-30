import React, { useState, useEffect } from 'react';
import { Task, Quadrant, Subtask, TaskStatus, PriorityLevel } from '../types';
import { X, Plus, Trash2, Sparkles, Tag, Briefcase, User, Target, Zap, Clock, Users, AlertCircle, RefreshCw, List } from './ui/Icons';
import { suggestPrioritization, suggestTaskDuration } from '../services/geminiService';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Task) => void;
  onDelete?: (id: string) => void;
  taskToEdit?: Task | null;
  existingProjects: string[];
  existingCategories: string[];
}

const TaskModal: React.FC<TaskModalProps> = ({ 
  isOpen, onClose, onSave, onDelete, taskToEdit, existingProjects, existingCategories 
}) => {
  // Basic Info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState('Inbox');
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState<string[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [subtaskDate, setSubtaskDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [duration, setDuration] = useState(30);
  const [actualDuration, setActualDuration] = useState<number | undefined>(undefined);
  const [status, setStatus] = useState<TaskStatus>('Todo');
  
  // Scoring Factors (1-5)
  const [goalAlignment, setGoalAlignment] = useState(1);
  const [taskValue, setTaskValue] = useState(1);
  const [timeFactor, setTimeFactor] = useState(1);
  const [dependency, setDependency] = useState(1);

  // Derived State
  const [priorityScore, setPriorityScore] = useState(0);
  const [priorityLevel, setPriorityLevel] = useState<PriorityLevel>('Low');
  const [quadrant, setQuadrant] = useState<Quadrant>(Quadrant.Q4);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isEstimating, setIsEstimating] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);

  useEffect(() => {
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description);
      setProject(taskToEdit.project || 'Inbox');
      setCategory(taskToEdit.category || 'General');
      setTags(taskToEdit.tags || []);
      setSubtasks(taskToEdit.subtasks || []);
      setDueDate(taskToEdit.dueDate || '');
      setDuration(taskToEdit.durationMinutes);
      setActualDuration(taskToEdit.actualDurationMinutes);
      setStatus(taskToEdit.status);
      setGoalAlignment(taskToEdit.goalAlignment || 1);
      setTaskValue(taskToEdit.taskValue || 1);
      setTimeFactor(taskToEdit.timeFactor || 1);
      setDependency(taskToEdit.dependency || 1);
      setAiSuggestion(null);
    } else {
      resetForm();
    }
  }, [taskToEdit, isOpen]);

  // Recalculate Score and Priority and Quadrant whenever inputs change
  useEffect(() => {
    const score = goalAlignment + taskValue + timeFactor + dependency;
    setPriorityScore(score);

    let level: PriorityLevel = 'Low';
    if (score >= 15) level = 'Critical';
    else if (score >= 10) level = 'High';
    else if (score >= 5) level = 'Medium';
    setPriorityLevel(level);

    // Quadrant Logic
    const now = new Date();
    const due = dueDate ? new Date(dueDate) : null;
    const isUrgent = due ? (due.setHours(0,0,0,0) <= now.setHours(0,0,0,0)) : false;

    if (isUrgent) {
        if (level === 'Critical' || level === 'High') {
            setQuadrant(Quadrant.Q1);
        } else {
            setQuadrant(Quadrant.Q3); // Medium or Low but Urgent -> Delegate/Quick Do
        }
    } else {
        if (level === 'Critical' || level === 'High' || level === 'Medium') {
            setQuadrant(Quadrant.Q2);
        } else {
            setQuadrant(Quadrant.Q4);
        }
    }

  }, [goalAlignment, taskValue, timeFactor, dependency, dueDate]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setProject('Inbox');
    setCategory('General');
    setTags([]);
    setSubtasks([]);
    setNewSubtaskTitle('');
    setSubtaskDate('');
    setDueDate('');
    setDuration(30);
    setActualDuration(undefined);
    setStatus('Todo');
    setGoalAlignment(1);
    setTaskValue(1);
    setTimeFactor(1);
    setDependency(1);
    setAiSuggestion(null);
  };

  const handleSmartDuration = async () => {
    if (!title) return;
    setIsEstimating(true);
    try {
        const result = await suggestTaskDuration(title, description);
        setDuration(result.duration);
    } catch (e) {
        console.error(e);
    } finally {
        setIsEstimating(false);
    }
  };

  const addSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    
    // Validation: Subtask date not later than main task
    if (subtaskDate && dueDate && new Date(subtaskDate) > new Date(dueDate)) {
        alert("Subtask date cannot be later than the main task due date.");
        return;
    }

    const newSub: Subtask = {
      id: crypto.randomUUID(),
      title: newSubtaskTitle,
      isCompleted: false,
      dueDate: subtaskDate || undefined
    };
    setSubtasks([...subtasks, newSub]);
    setNewSubtaskTitle('');
    setSubtaskDate('');
  };

  const removeSubtask = (id: string) => {
    setSubtasks(subtasks.filter(s => s.id !== id));
  };

  const toggleTag = (tag: string) => {
    if (tag === 'Work' || tag === 'Personal') {
        // Mutually exclusive: remove both, then add the selected one if it wasn't already active
        const otherTags = tags.filter(t => t !== 'Work' && t !== 'Personal');
        if (!tags.includes(tag)) {
            setTags([...otherTags, tag]);
        } else {
            setTags(otherTags);
        }
    } else {
        if (tags.includes(tag)) {
            setTags(tags.filter(t => t !== tag));
        } else {
            setTags([...tags, tag]);
        }
    }
  };

  const handleSave = () => {
    if (!title.trim()) {
        alert("Task Title is required");
        return;
    }

    if (!dueDate) {
        alert("Due Date is required to effectively plan and rearrange your schedule.");
        return;
    }
    
    const task: Task = {
      id: taskToEdit ? taskToEdit.id : crypto.randomUUID(),
      title,
      description,
      project,
      category,
      tags,
      subtasks,
      dueDate: dueDate, // Now guaranteed to be a string
      durationMinutes: duration,
      actualDurationMinutes: actualDuration,
      status,
      createdAt: taskToEdit ? taskToEdit.createdAt : Date.now(),
      
      // Scoring Fields
      goalAlignment,
      taskValue,
      timeFactor,
      dependency,
      priorityScore,
      priority: priorityLevel,
      quadrant
    };
    
    onSave(task);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
          <h2 className="text-xl font-bold text-gray-800">{taskToEdit ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-6">
          
          {/* 1. Tag / Category / Project (Top Row) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Tags */}
            <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Tags</label>
                <div className="flex gap-2">
                    <button 
                        onClick={() => toggleTag('Work')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all ${
                            tags.includes('Work') ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-medium' : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-200'
                        }`}
                    >
                        <Briefcase size={14}/> Work
                    </button>
                    <button 
                        onClick={() => toggleTag('Personal')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all ${
                            tags.includes('Personal') ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-medium' : 'bg-white border-gray-200 text-gray-600 hover:border-emerald-200'
                        }`}
                    >
                        <User size={14}/> Pers
                    </button>
                </div>
            </div>

            {/* Category */}
            <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Category</label>
                <div className="relative">
                    <input 
                        list="categories"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                        placeholder="e.g. Admin"
                    />
                    <datalist id="categories">
                        {existingCategories.map(c => <option key={c} value={c} />)}
                    </datalist>
                </div>
            </div>

            {/* Project */}
            <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Project</label>
                <div className="relative">
                     <input 
                        list="projects"
                        value={project}
                        onChange={(e) => setProject(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                        placeholder="e.g. Q1 Launch"
                    />
                    <datalist id="projects">
                        {existingProjects.map(p => <option key={p} value={p} />)}
                    </datalist>
                </div>
            </div>
          </div>

          {/* 2. Task & Notes */}
          <div className="space-y-4">
            <div>
                <input 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What needs to be done? *"
                    className="w-full text-2xl font-bold placeholder-gray-300 border-none focus:ring-0 p-0 text-gray-800"
                    autoFocus
                />
            </div>
            <div>
                <textarea 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add notes, details, or context..."
                    className="w-full h-24 p-3 bg-gray-50 border border-gray-200 rounded-xl resize-none focus:outline-none focus:border-indigo-500 transition-all text-sm"
                />
            </div>
          </div>

          {/* 3. Subtasks */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
             <h3 className="text-sm font-bold text-gray-600 flex items-center gap-2">
                 <List size={16}/> Subtasks
             </h3>
             <div className="space-y-2">
                 {subtasks.map(sub => (
                     <div key={sub.id} className="flex items-center gap-2 group">
                         <div className={`w-4 h-4 rounded border ${sub.isCompleted ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300'}`}></div>
                         <span className="flex-1 text-sm text-gray-700">{sub.title}</span>
                         {sub.dueDate && <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={10}/> {new Date(sub.dueDate).toLocaleDateString()}</span>}
                         <button onClick={() => removeSubtask(sub.id)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-500 p-1"><X size={14}/></button>
                     </div>
                 ))}
             </div>
             <div className="flex gap-2 items-end">
                 <div className="flex-1">
                     <input 
                        value={newSubtaskTitle}
                        onChange={(e) => setNewSubtaskTitle(e.target.value)}
                        placeholder="Add a step..."
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm"
                        onKeyDown={(e) => e.key === 'Enter' && addSubtask()}
                     />
                 </div>
                 <div className="w-32">
                     <input 
                        type="date"
                        value={subtaskDate}
                        onChange={(e) => setSubtaskDate(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg px-2 py-2 text-sm"
                        title="Subtask Due Date"
                     />
                 </div>
                 <button onClick={addSubtask} className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"><Plus size={18}/></button>
             </div>
          </div>

          {/* 4. Due Date & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                 <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                    Due Date <span className="text-red-500">*</span>
                 </label>
                 <input 
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                 />
              </div>
              <div className="space-y-1">
                 <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                     Est. Duration (Min)
                     <button 
                       onClick={handleSmartDuration} 
                       disabled={isEstimating || !title}
                       className="text-indigo-500 hover:text-indigo-600 disabled:opacity-50"
                       title="AI Suggest Duration"
                     >
                         {isEstimating ? <RefreshCw className="animate-spin" size={12}/> : <Sparkles size={12}/>}
                     </button>
                 </label>
                 <div className="flex gap-2">
                     <input 
                        type="number"
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                     />
                 </div>
              </div>
          </div>
          
          {/* Actual Duration (Only for Editing) */}
          {taskToEdit && (
              <div className="bg-orange-50 p-3 rounded-lg border border-orange-100 flex items-center gap-4">
                  <div className="p-2 bg-orange-100 text-orange-600 rounded-full"><Clock size={16}/></div>
                  <div className="flex-1">
                      <label className="text-xs font-bold text-orange-800 uppercase tracking-wide">Actual Time Taken (Reality Gap)</label>
                      <input 
                        type="number"
                        value={actualDuration || ''}
                        onChange={(e) => setActualDuration(Number(e.target.value))}
                        placeholder="Enter minutes spent..."
                        className="w-full mt-1 bg-white border border-orange-200 rounded px-2 py-1 text-sm text-orange-900 placeholder-orange-300"
                      />
                  </div>
              </div>
          )}

          {/* 5. Priority Scoring Matrix */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-700 flex items-center gap-2"><Target size={18}/> Priority Scoring</h3>
                  <div className={`px-3 py-1 rounded-full text-sm font-bold border ${
                      priorityLevel === 'Critical' ? 'bg-red-100 text-red-700 border-red-200' :
                      priorityLevel === 'High' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                      priorityLevel === 'Medium' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                      'bg-green-100 text-green-700 border-green-200'
                  }`}>
                      Score: {priorityScore} • {priorityLevel}
                  </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="space-y-2">
                      <label className="flex justify-between text-gray-600 font-medium">
                          <span>Goal Alignment</span>
                          <span className="text-slate-400">{goalAlignment}/5</span>
                      </label>
                      <input type="range" min="1" max="5" value={goalAlignment} onChange={(e) => setGoalAlignment(Number(e.target.value))} className="w-full accent-indigo-600" />
                      <p className="text-xs text-gray-400">1 (None) - 5 (Crucial)</p>
                  </div>
                  <div className="space-y-2">
                      <label className="flex justify-between text-gray-600 font-medium">
                          <span>Value / Impact</span>
                          <span className="text-slate-400">{taskValue}/5</span>
                      </label>
                      <input type="range" min="1" max="5" value={taskValue} onChange={(e) => setTaskValue(Number(e.target.value))} className="w-full accent-indigo-600" />
                      <p className="text-xs text-gray-400">1 (Low) - 5 (High Revenue/Impact)</p>
                  </div>
                  <div className="space-y-2">
                      <label className="flex justify-between text-gray-600 font-medium">
                          <span>Time / Effort</span>
                          <span className="text-slate-400">{timeFactor}/5</span>
                      </label>
                      <input type="range" min="1" max="5" value={timeFactor} onChange={(e) => setTimeFactor(Number(e.target.value))} className="w-full accent-indigo-600" />
                      <p className="text-xs text-gray-400">1 (&lt;30m) - 5 (Deep Work &gt;2h)</p>
                  </div>
                  <div className="space-y-2">
                      <label className="flex justify-between text-gray-600 font-medium">
                          <span>Dependency</span>
                          <span className="text-slate-400">{dependency}/5</span>
                      </label>
                      <input type="range" min="1" max="5" value={dependency} onChange={(e) => setDependency(Number(e.target.value))} className="w-full accent-indigo-600" />
                      <p className="text-xs text-gray-400">1 (None) - 5 (Blocker for others)</p>
                  </div>
              </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between sticky bottom-0 rounded-b-2xl">
           <div className="flex items-center gap-4">
               {taskToEdit && onDelete && (
                   <button 
                     onClick={() => onDelete(taskToEdit.id)} 
                     className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                     title="Delete Task"
                   >
                       <Trash2 size={18} />
                   </button>
               )}
           </div>
           
           <div className="flex gap-3">
               <button onClick={onClose} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg transition-colors">Cancel</button>
               <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95">Save Task</button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;