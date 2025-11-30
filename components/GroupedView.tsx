import React from 'react';
import { Task } from '../types';
import { ChevronDown, ChevronRight, Folder, Tag, Edit2, Clock, Briefcase, User } from './ui/Icons';

interface GroupedViewProps {
  tasks: Task[];
  groupBy: 'project' | 'category';
  onEditTask: (task: Task) => void;
}

const GroupedView: React.FC<GroupedViewProps> = ({ tasks, groupBy, onEditTask }) => {
  // Get unique keys
  const keys = Array.from(new Set(tasks.map(t => groupBy === 'project' ? t.project : t.category))).sort();
  
  return (
    <div className="p-6 h-full overflow-y-auto max-w-5xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 capitalize flex items-center gap-2">
         {groupBy === 'project' ? <Folder className="text-indigo-500"/> : <Tag className="text-pink-500"/>}
         {groupBy} Overview
      </h2>

      {keys.map(key => {
        const groupTasks = tasks.filter(t => (groupBy === 'project' ? t.project : t.category) === key);
        if (groupTasks.length === 0) return null;

        const progress = Math.round((groupTasks.filter(t => t.status === 'Done').length / groupTasks.length) * 100);

        return (
          <div key={key} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
              <div className="flex items-center gap-3">
                 <div className={`p-2 rounded-lg ${groupBy === 'project' ? 'bg-indigo-100 text-indigo-600' : 'bg-pink-100 text-pink-600'}`}>
                    {groupBy === 'project' ? <Folder size={20}/> : <Tag size={20}/>}
                 </div>
                 <div>
                   <h3 className="font-bold text-lg text-gray-800">{key}</h3>
                   <div className="text-xs text-gray-500">{groupTasks.length} tasks • {progress}% complete</div>
                 </div>
              </div>
              <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                 <div className="h-full bg-green-500 transition-all duration-500" style={{width: `${progress}%`}}></div>
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              {groupTasks.map(task => (
                <div 
                  key={task.id} 
                  onClick={() => onEditTask(task)}
                  className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between group cursor-pointer"
                >
                   <div className="flex items-center gap-4">
                      <div className={`w-3 h-3 rounded-full ${
                        task.status === 'Done' ? 'bg-green-500' : 
                        task.status === 'InProgress' ? 'bg-blue-500' : 
                        task.status === 'Cancelled' ? 'bg-gray-300' : 'bg-gray-300'
                      }`}></div>
                      <div>
                        <div className={`font-medium ${task.status === 'Done' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                          {task.title}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          {task.dueDate && (
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                               <Clock size={12}/> {new Date(task.dueDate).toLocaleDateString()}
                            </div>
                          )}
                          {task.tags && task.tags.map(tag => (
                            <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 flex items-center gap-0.5">
                               {tag === 'Work' && <Briefcase size={8} />}
                               {tag === 'Personal' && <User size={8} />}
                               {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                   </div>
                   
                   <div className="flex items-center gap-4">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        task.priority === 'High' ? 'bg-rose-50 text-rose-600' :
                        task.priority === 'Medium' ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-600'
                      }`}>{task.priority}</span>
                      
                      <button 
                        onClick={(e) => { e.stopPropagation(); onEditTask(task); }} 
                        className="p-2 text-gray-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"
                      >
                        <Edit2 size={16}/>
                      </button>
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

export default GroupedView;