import React, { useState } from 'react';
import { Task, CalendarEvent, AIGeneratedSchedule } from '../types';
import { generateDailySchedule } from '../services/geminiService';
import { Sparkles, Calendar, Clock, RefreshCw, Maximize } from './ui/Icons';

interface ScheduleViewProps {
  tasks: Task[];
  events: CalendarEvent[];
  onStartFocus: (taskId: string, title: string, duration: number) => void;
}

const ScheduleView: React.FC<ScheduleViewProps> = ({ tasks, events, onStartFocus }) => {
  const [scheduleData, setScheduleData] = useState<AIGeneratedSchedule | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateSchedule = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateDailySchedule(tasks, events);
      setScheduleData(result);
    } catch (err: any) {
      setError(err.message || "Failed to generate schedule");
    } finally {
      setLoading(false);
    }
  };

  // Function to render events if schedule hasn't been generated yet
  const renderSimpleEvents = () => {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-gray-700 mb-2">Fixed Calendar Events</h3>
        {events.length === 0 ? (
          <p className="text-gray-400 italic text-sm">No meetings scheduled for today.</p>
        ) : (
          events.map(event => (
            <div key={event.id} className="flex gap-4 p-3 bg-white rounded-lg border-l-4 border-indigo-500 shadow-sm">
              <div className="flex flex-col text-sm text-gray-500 w-24 shrink-0">
                <span>{new Date(event.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                <span className="text-xs opacity-75">to {new Date(event.endTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
              </div>
              <div className="font-medium text-gray-800">{event.title}</div>
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-4xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar className="text-indigo-600" />
            Daily Plan
          </h2>
          <p className="text-gray-500 text-sm mt-1">Syncs with calendar to find optimal slots for your tasks (9 AM - 6 PM).</p>
        </div>
        
        <button 
          onClick={handleGenerateSchedule}
          disabled={loading}
          className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-5 py-2.5 rounded-xl font-medium shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all flex items-center gap-2 disabled:opacity-50 disabled:hover:scale-100"
        >
          {loading ? <RefreshCw className="animate-spin" size={20} /> : <Sparkles size={20} />}
          {loading ? 'AI Planning...' : 'Generate Smart Schedule'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6 border border-red-100 text-sm">
          {error}
        </div>
      )}

      {!scheduleData && !loading && (
        <div className="bg-gray-50 rounded-2xl p-8 border-2 border-dashed border-gray-200 text-center">
           <div className="max-w-md mx-auto">
             <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center shadow-sm mx-auto mb-4">
               <Clock className="text-indigo-400" size={32} />
             </div>
             <h3 className="text-lg font-semibold text-gray-800 mb-2">Ready to plan your day?</h3>
             <p className="text-gray-500 mb-6">Gemini AI will analyze priority scores, batch low-level tasks, and insert buffers.</p>
             {renderSimpleEvents()}
           </div>
        </div>
      )}

      {loading && (
        <div className="space-y-4 animate-pulse">
           {[1, 2, 3, 4].map(i => (
             <div key={i} className="h-20 bg-gray-100 rounded-xl w-full"></div>
           ))}
        </div>
      )}

      {scheduleData && !loading && (
        <div className="space-y-6">
          <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-indigo-900 text-sm">
            <span className="font-semibold">AI Strategy:</span> {scheduleData.rationale}
          </div>

          <div className="relative border-l-2 border-gray-200 ml-4 space-y-8 pl-8 py-2">
            {scheduleData.schedule.map((item, idx) => (
              <div key={idx} className="relative group">
                {/* Timeline Dot */}
                <div className={`absolute -left-[39px] w-5 h-5 rounded-full border-4 border-white shadow-sm ${
                  item.type === 'meeting' ? 'bg-indigo-500' : 
                  item.type === 'break' ? 'bg-green-400' : 
                  item.type === 'review' ? 'bg-purple-500' : 'bg-rose-500'
                }`}></div>
                
                <div className={`p-4 rounded-xl shadow-sm border transition-all hover:shadow-md flex justify-between items-center ${
                  item.type === 'meeting' ? 'bg-white border-indigo-100' :
                  item.type === 'break' ? 'bg-green-50 border-green-100' :
                  item.type === 'review' ? 'bg-purple-50 border-purple-100' :
                  'bg-white border-rose-50'
                }`}>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-gray-800 text-lg">{item.time}</span>
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-gray-100 text-gray-600 uppercase tracking-wide">
                        {item.duration} min
                        </span>
                    </div>
                    
                    <h4 className={`font-medium text-lg ${
                        item.type === 'break' ? 'text-green-700' : 
                        item.type === 'review' ? 'text-purple-700' : 'text-gray-800'
                    }`}>
                        {item.taskTitle}
                    </h4>
                    
                    {item.quadrant && (
                        <div className="mt-2 inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-gray-100 text-gray-500">
                        <span className={`w-2 h-2 rounded-full ${
                            item.quadrant === 'Do' ? 'bg-rose-500' :
                            item.quadrant === 'Schedule' ? 'bg-sky-500' :
                            item.quadrant === 'Delegate' ? 'bg-amber-500' : 'bg-slate-500'
                        }`}></span>
                        {item.quadrant}
                        </div>
                    )}
                  </div>

                  {item.type === 'task' && (
                      <button 
                        onClick={() => onStartFocus(item.taskId || '', item.taskTitle, item.duration)}
                        className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity bg-indigo-100 hover:bg-indigo-200 text-indigo-700 p-2 rounded-full"
                        title="Start Focus Mode"
                      >
                          <Maximize size={20} />
                      </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleView;