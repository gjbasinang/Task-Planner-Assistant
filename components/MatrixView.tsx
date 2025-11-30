import React from 'react';
import { Task, Quadrant } from '../types';
import { Plus, Clock, CheckCircle, Trash2, Edit2, PlayCircle, Briefcase, User } from './ui/Icons';

interface MatrixViewProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onStatusChange: (id: string, newStatus: Task['status']) => void;
  onAddTask: (quadrant?: Quadrant) => void;
  onStartFocus: (taskId: string, title: string, duration: number) => void;
}

const MatrixView: React.FC<MatrixViewProps> = ({ tasks, onEditTask, onDeleteTask, onStatusChange, onAddTask, onStartFocus }) => {
  
  const renderQuadrant = (quadrant: Quadrant, title: string, description: string, colorClass: string, bgClass: string) => {
    // Filter tasks that are NOT Done or Cancelled
    const qTasks = tasks.filter(t => t.quadrant === quadrant && t.status !== 'Done' && t.status !== 'Cancelled');

    return (
      <div className={`flex flex-col h-full rounded-2xl overflow-hidden border border-gray-200 shadow-sm ${bgClass}`}>
        <div className={`p-4 border-b border-gray-200/50 flex justify-between items-start ${colorClass}`}>
          <div>
            <h3 className="font-bold text-lg">{title}</h3>
            <p className="text-xs opacity-80">{description}</p>
          </div>
          <button 
            onClick={() => onAddTask(quadrant)}
            className="p-1 hover:bg-white/20 rounded-full transition-colors"
          >
            <Plus size={20} />
          </button>
        </div>
        
        <div className="flex-1 p-3 overflow-y-auto space-y-3">
          {qTasks.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
               <span className="text-sm">No tasks here</span>
            </div>
          )}
          {qTasks.map(task => (
            <div 
              key={task.id} 
              onClick={() => onEditTask(task)}
              className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 group hover:shadow-md transition-shadow relative cursor-pointer"
            >
               <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onStatusChange(task.id, 'Done'); }}
                      className="mt-1 text-gray-300 hover:text-green-500 transition-colors"
                      title="Mark as Done"
                    >
                      <CheckCircle size={18} />
                    </button>
                    <div>
                      <h4 className="font-medium text-gray-800 text-sm leading-tight">{task.title}</h4>
                      
                      {/* Tags Row */}
                      {task.tags && task.tags.length > 0 && (
                        <div className="flex gap-1 mt-1.5">
                          {task.tags.map(tag => (
                            <span key={tag} className={`text-[9px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${
                              tag === 'Work' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' : 
                              tag === 'Personal' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                              'bg-gray-100 text-gray-600'
                            }`}>
                              {tag === 'Work' && <Briefcase size={8} />}
                              {tag === 'Personal' && <User size={8} />}
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 mt-1.5">
                        {task.dueDate && (
                          <div className={`text-xs flex items-center gap-1 ${
                            new Date(task.dueDate) < new Date() ? 'text-red-500 font-semibold' : 'text-gray-500'
                          }`}>
                            <Clock size={12} />
                            {new Date(task.dueDate).toLocaleDateString()}
                          </div>
                        )}
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                          {task.project}
                        </span>
                        {task.status === 'InProgress' && (
                           <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-600 border border-blue-200 flex items-center gap-1">
                             <PlayCircle size={8} /> Ongoing
                           </span>
                        )}
                      </div>
                    </div>
                  </div>
               </div>
               
               {/* Hover Actions */}
               <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded px-1">
                 <button 
                   onClick={(e) => { e.stopPropagation(); onStartFocus(task.id, task.title, task.durationMinutes); }} 
                   className="p-1 text-indigo-500 hover:bg-indigo-50 rounded"
                   title="Start Focus Session"
                 >
                    <PlayCircle size={14} />
                 </button>
                 <button onClick={(e) => { e.stopPropagation(); onEditTask(task); }} className="p-1 text-blue-500 hover:bg-blue-50 rounded">
                   <Edit2 size={14} />
                 </button>
                 <button onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }} className="p-1 text-red-500 hover:bg-red-50 rounded">
                   <Trash2 size={14} />
                 </button>
               </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 grid-rows-2 h-full gap-4 p-4">
      {renderQuadrant(Quadrant.Q1, "Urgent & Important", "Do it now", "bg-rose-100 text-rose-800", "bg-rose-50/50")}
      {renderQuadrant(Quadrant.Q2, "Not Urgent & Important", "Schedule it", "bg-sky-100 text-sky-800", "bg-sky-50/50")}
      {renderQuadrant(Quadrant.Q3, "Urgent & Not Important", "Delegate it", "bg-amber-100 text-amber-800", "bg-amber-50/50")}
      {renderQuadrant(Quadrant.Q4, "Not Urgent & Not Important", "Eliminate it", "bg-slate-200 text-slate-800", "bg-slate-100/50")}
    </div>
  );
};

export default MatrixView;