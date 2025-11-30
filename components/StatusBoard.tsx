import React from 'react';
import { Task, TaskStatus } from '../types';
import { Circle, PlayCircle, CheckCircle, XCircle, MoreVertical, Edit2, Trash2, Clock, Briefcase, User } from './ui/Icons';

interface StatusBoardProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onStatusChange: (id: string, newStatus: TaskStatus) => void;
  onStartFocus: (taskId: string, title: string, duration: number) => void;
}

const StatusBoard: React.FC<StatusBoardProps> = ({ tasks, onEditTask, onDeleteTask, onStatusChange, onStartFocus }) => {
  const columns: { id: TaskStatus; label: string; icon: React.ReactNode; color: string }[] = [
    { id: 'Todo', label: 'Not Started', icon: <Circle size={18} />, color: 'bg-gray-100 border-gray-200' },
    { id: 'InProgress', label: 'Ongoing', icon: <PlayCircle size={18} className="text-blue-500" />, color: 'bg-blue-50 border-blue-100' },
    { id: 'Done', label: 'Completed', icon: <CheckCircle size={18} className="text-green-500" />, color: 'bg-green-50 border-green-100' },
    { id: 'Cancelled', label: 'Cancelled', icon: <XCircle size={18} className="text-red-400" />, color: 'bg-red-50 border-red-100' }
  ];

  return (
    <div className="flex h-full overflow-x-auto gap-4 p-6">
      {columns.map(col => {
        const colTasks = tasks.filter(t => t.status === col.id);
        
        return (
          <div key={col.id} className={`flex-shrink-0 w-80 flex flex-col rounded-xl border ${col.color} max-h-full`}>
            <div className="p-4 flex items-center gap-2 font-semibold text-gray-700 border-b border-black/5">
              {col.icon}
              {col.label}
              <span className="ml-auto bg-white/50 px-2 py-0.5 rounded text-xs">
                {colTasks.length}
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
               {colTasks.map(task => (
                 <div 
                   key={task.id} 
                   onClick={() => onEditTask(task)}
                   className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-all group relative cursor-pointer"
                 >
                    <div className="flex justify-between items-start mb-2">
                       <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                         task.priority === 'High' ? 'bg-red-100 text-red-600' : 
                         task.priority === 'Medium' ? 'bg-yellow-100 text-yellow-600' : 
                         'bg-green-100 text-green-600'
                       }`}>
                         {task.priority}
                       </span>
                       <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {col.id !== 'Done' && col.id !== 'Cancelled' && (
                            <button onClick={(e) => { e.stopPropagation(); onStartFocus(task.id, task.title, task.durationMinutes); }} className="text-indigo-400 hover:text-indigo-600"><PlayCircle size={14}/></button>
                          )}
                          <button onClick={(e) => { e.stopPropagation(); onEditTask(task); }} className="text-gray-400 hover:text-blue-500"><Edit2 size={14}/></button>
                          <button onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }} className="text-gray-400 hover:text-red-500"><Trash2 size={14}/></button>
                       </div>
                    </div>
                    
                    <h4 className="font-medium text-gray-800 text-sm mb-1">{task.title}</h4>
                    
                     {/* Tags Row */}
                      {task.tags && task.tags.length > 0 && (
                        <div className="flex gap-1 mb-2 flex-wrap">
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

                    <p className="text-xs text-gray-500 truncate mb-2">{task.project}</p>
                    
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50">
                       {task.dueDate ? (
                         <div className="text-xs text-gray-400 flex items-center gap-1">
                           <Clock size={12} />
                           {new Date(task.dueDate).toLocaleDateString()}
                         </div>
                       ) : <span></span>}
                       
                       <div className="flex gap-1">
                          {col.id !== 'Done' && (
                             <button onClick={(e) => { e.stopPropagation(); onStatusChange(task.id, 'Done'); }} className="p-1 hover:bg-green-50 text-gray-300 hover:text-green-600 rounded">
                               <CheckCircle size={14} />
                             </button>
                          )}
                          {col.id !== 'InProgress' && col.id !== 'Done' && col.id !== 'Cancelled' && (
                            <button onClick={(e) => { e.stopPropagation(); onStatusChange(task.id, 'InProgress'); }} className="p-1 hover:bg-blue-50 text-gray-300 hover:text-blue-600 rounded">
                              <PlayCircle size={14} />
                            </button>
                          )}
                       </div>
                    </div>
                 </div>
               ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StatusBoard;