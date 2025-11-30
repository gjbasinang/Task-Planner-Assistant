import React, { useState } from 'react';
import { Task } from '../types';
import { ChevronRight, ChevronLeft, Clock, CornerDownRight, PlayCircle } from 'lucide-react';

interface CalendarViewProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onStartFocus: (taskId: string, title: string, duration: number) => void;
}

type ViewMode = 'month' | 'week' | 'day';

// Helper interface to unify Task and Subtask for display
interface CalendarItem {
  id: string;
  title: string;
  date: Date;
  isSubtask: boolean;
  parentId?: string;
  parentTitle?: string;
  status: string;
  priority?: string;
  duration?: number;
  originalTask: Task;
}

const CalendarView: React.FC<CalendarViewProps> = ({ tasks, onEditTask, onStartFocus }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [currentDate, setCurrentDate] = useState(new Date());

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getStartDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const handlePrev = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') newDate.setMonth(newDate.getMonth() - 1);
    else if (viewMode === 'week') newDate.setDate(newDate.getDate() - 7);
    else newDate.setDate(newDate.getDate() - 1);
    setCurrentDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') newDate.setMonth(newDate.getMonth() + 1);
    else if (viewMode === 'week') newDate.setDate(newDate.getDate() + 7);
    else newDate.setDate(newDate.getDate() + 1);
    setCurrentDate(newDate);
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  // Flatten tasks and subtasks into a single list
  const getAllCalendarItems = (): CalendarItem[] => {
    const items: CalendarItem[] = [];
    tasks.forEach(task => {
        // Add Task
        if (task.dueDate) {
            items.push({
                id: task.id,
                title: task.title,
                date: new Date(task.dueDate),
                isSubtask: false,
                status: task.status,
                priority: task.priority,
                duration: task.durationMinutes,
                originalTask: task
            });
        }
        // Add Subtasks
        task.subtasks.forEach(sub => {
            if (sub.dueDate) {
                items.push({
                    id: sub.id,
                    title: sub.title,
                    date: new Date(sub.dueDate),
                    isSubtask: true,
                    parentId: task.id,
                    parentTitle: task.title,
                    status: sub.isCompleted ? 'Done' : 'Todo',
                    originalTask: task // Link back to parent task for editing
                });
            }
        });
    });
    return items;
  };

  const getItemsForDay = (date: Date) => {
    const allItems = getAllCalendarItems();
    return allItems.filter(item => isSameDay(item.date, date));
  };

  const renderMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const startDay = getStartDayOfMonth(year, month); // 0 = Sun
    
    const days = [];
    // Padding
    for (let i = 0; i < startDay; i++) {
      days.push(<div key={`pad-${i}`} className="h-24 bg-gray-50/30 border border-gray-100"></div>);
    }
    // Days
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const dayItems = getItemsForDay(date);
      const isToday = isSameDay(date, new Date());

      days.push(
        <div key={d} className={`h-24 border border-gray-100 p-2 overflow-hidden hover:bg-gray-50 transition-colors ${isToday ? 'bg-indigo-50/50' : ''}`}>
          <div className={`text-sm mb-1 font-medium ${isToday ? 'text-indigo-600' : 'text-gray-700'}`}>{d}</div>
          <div className="space-y-1">
            {dayItems.slice(0, 3).map(item => (
               <div 
                 key={item.id} 
                 onClick={() => onEditTask(item.originalTask)}
                 className={`text-[10px] truncate px-1.5 py-0.5 rounded cursor-pointer flex items-center gap-1 ${
                   item.status === 'Done' ? 'bg-gray-100 text-gray-500 line-through' :
                   item.isSubtask ? 'bg-gray-50 text-gray-600 border border-gray-200' :
                   item.priority === 'Critical' ? 'bg-red-100 text-red-700' :
                   item.priority === 'High' ? 'bg-orange-100 text-orange-700' : 
                   'bg-blue-100 text-blue-700'
                 }`}
               >
                 {item.isSubtask && <CornerDownRight size={8} />}
                 {item.title}
               </div>
            ))}
            {dayItems.length > 3 && (
              <div className="text-[10px] text-gray-400 pl-1">+{dayItems.length - 3} more</div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-7 bg-white rounded-lg shadow-sm border border-gray-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="p-2 text-center text-xs font-semibold text-gray-500 border-b bg-gray-50">{day}</div>
        ))}
        {days}
      </div>
    );
  };

  const renderWeek = () => {
    // Get start of week (Sunday)
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    
    const weekDays = [];
    for(let i=0; i<7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      weekDays.push(d);
    }

    return (
      <div className="grid grid-cols-7 h-full bg-white rounded-lg shadow-sm border border-gray-200 divide-x divide-gray-100">
        {weekDays.map((date, i) => {
          const dayItems = getItemsForDay(date);
          const isToday = isSameDay(date, new Date());
          
          return (
            <div key={i} className="flex flex-col h-full">
              <div className={`p-3 text-center border-b ${isToday ? 'bg-indigo-50' : 'bg-gray-50'}`}>
                <div className="text-xs text-gray-500 uppercase">{date.toLocaleDateString('en-US', {weekday: 'short'})}</div>
                <div className={`font-bold ${isToday ? 'text-indigo-600' : 'text-gray-700'}`}>{date.getDate()}</div>
              </div>
              <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                {dayItems.map(item => (
                  <div 
                    key={item.id} 
                    onClick={() => onEditTask(item.originalTask)}
                    className={`p-2 rounded text-xs border cursor-pointer hover:shadow-sm ${
                       item.status === 'Done' ? 'bg-gray-50 border-gray-100 text-gray-400' : 
                       'bg-white border-gray-200 text-gray-800'
                    }`}
                  >
                    <div className="font-medium mb-1 flex items-center gap-1">
                        {item.isSubtask && <CornerDownRight size={10} className="text-gray-400"/>}
                        {item.title}
                    </div>
                    {!item.isSubtask && <div className="text-[10px] text-gray-500">{item.duration}m</div>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDay = () => {
    const dayItems = getItemsForDay(currentDate).sort((a, b) => {
      return a.date.getTime() - b.date.getTime();
    });

    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-full flex flex-col">
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
           <div className="font-bold text-lg text-gray-800">{currentDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
           <div className="text-sm text-gray-500">{dayItems.length} items</div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
           {dayItems.length === 0 && <p className="text-gray-400 text-center py-10">No tasks for today.</p>}
           {dayItems.map(item => (
              <div key={item.id} className="flex gap-4 group">
                 <div className="w-16 text-right text-sm text-gray-500 pt-1">
                    {item.date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                 </div>
                 <div className="relative flex-1 pb-4 border-l-2 border-gray-100 pl-4">
                    <div className={`absolute -left-[5px] top-2 w-2 h-2 rounded-full ${
                        item.status === 'Done' ? 'bg-green-400' : 'bg-indigo-400'
                    }`}></div>
                    
                    <div className="bg-white border border-gray-200 p-3 rounded-lg hover:shadow-md transition-shadow">
                       <div className="flex justify-between items-start">
                          <div>
                            <h4 className={`font-medium ${item.status === 'Done' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                {item.isSubtask && <span className="text-gray-400 text-xs mr-1">↳</span>}
                                {item.title}
                            </h4>
                            {item.isSubtask && <div className="text-xs text-gray-400">Parent: {item.parentTitle}</div>}
                          </div>
                          {!item.isSubtask && item.status !== 'Done' && (
                             <button 
                               onClick={() => onStartFocus(item.originalTask.id, item.title, item.duration || 30)}
                               className="text-indigo-500 hover:bg-indigo-50 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                               title="Start Focus"
                             >
                                <PlayCircle size={16} />
                             </button>
                          )}
                       </div>
                    </div>
                 </div>
              </div>
           ))}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Clock className="text-indigo-500" /> 
          Calendar
        </h2>
        
        <div className="flex items-center bg-white rounded-lg border border-gray-200 p-1 shadow-sm">
           <button onClick={handlePrev} className="p-1 hover:bg-gray-100 rounded"><ChevronLeft size={20}/></button>
           <div className="px-4 font-medium min-w-[140px] text-center">
             {viewMode === 'month' && currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
             {viewMode === 'week' && `Week of ${currentDate.toLocaleDateString()}`}
             {viewMode === 'day' && currentDate.toLocaleDateString()}
           </div>
           <button onClick={handleNext} className="p-1 hover:bg-gray-100 rounded"><ChevronRight size={20}/></button>
        </div>

        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button onClick={() => setViewMode('month')} className={`px-3 py-1 rounded text-sm ${viewMode === 'month' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-600'}`}>Month</button>
          <button onClick={() => setViewMode('week')} className={`px-3 py-1 rounded text-sm ${viewMode === 'week' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-600'}`}>Week</button>
          <button onClick={() => setViewMode('day')} className={`px-3 py-1 rounded text-sm ${viewMode === 'day' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-600'}`}>Day</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {viewMode === 'month' && renderMonth()}
        {viewMode === 'week' && renderWeek()}
        {viewMode === 'day' && renderDay()}
      </div>
    </div>
  );
};

export default CalendarView;