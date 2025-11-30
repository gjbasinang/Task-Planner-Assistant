import React, { useState, useEffect, useRef } from 'react';
import MatrixView from './components/MatrixView';
import ScheduleView from './components/ScheduleView';
import CalendarView from './components/CalendarView';
import StatusBoard from './components/StatusBoard';
import GroupedView from './components/GroupedView';
import DashboardView from './components/DashboardView';
import TaskModal from './components/TaskModal';
import { Task, CalendarEvent, Quadrant, TaskStatus, UserStats, Badge } from './types';
import { LayoutGrid, Calendar, Plus, Sparkles, Kanban, Folder, Tag, List, LayoutDashboard, Link2, CheckCircle, StopCircle, Maximize, Volume2, X } from './components/ui/Icons';

// --- MOCK DATA ---
const INITIAL_MOCK_EVENTS: CalendarEvent[] = [
  { id: '1', title: 'Team Standup', startTime: new Date().setHours(9, 30, 0, 0).toString(), endTime: new Date().setHours(10, 0, 0, 0).toString(), isMeeting: true },
  { id: '2', title: 'Client Call', startTime: new Date().setHours(14, 0, 0, 0).toString(), endTime: new Date().setHours(15, 0, 0, 0).toString(), isMeeting: true },
];

const SYNCED_EVENTS: CalendarEvent[] = [
  ...INITIAL_MOCK_EVENTS,
  { id: '3', title: 'Lunch with Sarah', startTime: new Date().setHours(12, 0, 0, 0).toString(), endTime: new Date().setHours(13, 0, 0, 0).toString(), isMeeting: true },
  { id: '4', title: 'Project Review', startTime: new Date().setHours(16, 0, 0, 0).toString(), endTime: new Date().setHours(17, 0, 0, 0).toString(), isMeeting: true },
];

// --- GAMIFICATION BADGES ---
const INITIAL_BADGES: Badge[] = [
    { id: 'first_blood', name: 'First Task', description: 'Complete your first task', icon: 'Medal', unlocked: false, condition: (s) => s.totalTasksCompleted >= 1 },
    { id: 'on_fire', name: 'On Fire', description: 'Reach a 3-day streak', icon: 'Flame', unlocked: false, condition: (s) => s.streakDays >= 3 },
    { id: 'productive', name: 'Productive', description: 'Complete 10 tasks', icon: 'Award', unlocked: false, condition: (s) => s.totalTasksCompleted >= 10 },
    { id: 'master', name: 'Task Master', description: 'Reach Level 5', icon: 'Trophy', unlocked: false, condition: (s) => s.level >= 5 },
    { id: 'centurion', name: 'Centurion', description: 'Complete 100 tasks', icon: 'Target', unlocked: false, condition: (s) => s.totalTasksCompleted >= 100 },
];

type ViewType = 'matrix' | 'schedule' | 'calendar' | 'status' | 'projects' | 'categories' | 'dashboard';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ViewType>('dashboard');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>(INITIAL_MOCK_EVENTS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  
  // Sync state
  const [isSyncing, setIsSyncing] = useState(false);
  const [isCalendarConnected, setIsCalendarConnected] = useState(false);

  // Gamification State
  const [userStats, setUserStats] = useState<UserStats>({
      level: 1,
      currentXP: 0,
      nextLevelXP: 100,
      totalTasksCompleted: 0,
      streakDays: 0,
      lastTaskDate: null,
      badges: []
  });
  const [badges, setBadges] = useState<Badge[]>(INITIAL_BADGES);
  const [showLevelUp, setShowLevelUp] = useState(false);

  // Global Focus Mode State
  const [focusTask, setFocusTask] = useState<{title: string, duration: number} | null>(null);
  const [focusTimeLeft, setFocusTimeLeft] = useState(0);
  const [isFocusAlarmPlaying, setIsFocusAlarmPlaying] = useState(false);
  const alarmAudioRef = useRef<HTMLAudioElement | null>(null);

  // Derived unique lists for dropdowns
  const uniqueProjects = Array.from(new Set(tasks.map(t => t.project || 'Inbox'))).sort();
  const uniqueCategories = Array.from(new Set(tasks.map(t => t.category || 'General'))).sort();

  // Load from local storage
  useEffect(() => {
    const saved = localStorage.getItem('eisenflow_tasks');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setTasks(parsed);
      } catch (e) {
        setTasks([]);
      }
    } else {
        setTasks([{
            id: 'init-1',
            title: 'Welcome to EisenFlow',
            description: 'Try adding a new task and let AI prioritize it for you!',
            quadrant: Quadrant.Q2,
            durationMinutes: 15,
            status: 'Todo',
            project: 'Inbox',
            category: 'General',
            tags: ['Personal'],
            priority: 'Medium',
            priorityScore: 5,
            subtasks: [],
            createdAt: Date.now(),
            goalAlignment: 1, taskValue: 1, timeFactor: 1, dependency: 1
        }]);
    }
    
    // Load Stats
    const savedStats = localStorage.getItem('eisenflow_stats');
    if (savedStats) {
        setUserStats(JSON.parse(savedStats));
    }

    // Initialize Alarm
    // Simple beep data URI
    alarmAudioRef.current = new Audio("data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU"); // Placeholder, will use actual tone below in playAlarm
  }, []);

  useEffect(() => {
    localStorage.setItem('eisenflow_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('eisenflow_stats', JSON.stringify(userStats));
  }, [userStats]);

  // --- GAMIFICATION LOGIC ---
  const handleTaskComplete = (task: Task) => {
      // 1. Calculate XP based on Priority Score and Difficulty
      const baseXP = 50;
      const scoreBonus = (task.priorityScore || 0) * 5; 
      const earnedXP = baseXP + scoreBonus;

      setUserStats(prev => {
          let newXP = prev.currentXP + earnedXP;
          let newLevel = prev.level;
          let newNextXP = prev.nextLevelXP;
          let leveledUp = false;

          // Level Up Logic
          if (newXP >= prev.nextLevelXP) {
              newLevel += 1;
              newXP = newXP - prev.nextLevelXP;
              newNextXP = Math.round(prev.nextLevelXP * 1.2);
              leveledUp = true;
          }

          // Streak Logic
          const today = new Date().toDateString();
          let newStreak = prev.streakDays;
          if (prev.lastTaskDate !== today) {
              const yesterday = new Date();
              yesterday.setDate(yesterday.getDate() - 1);
              if (prev.lastTaskDate === yesterday.toDateString()) {
                  newStreak += 1;
              } else {
                  newStreak = 1; // Reset or Start
              }
          }

          const newStats = {
              ...prev,
              level: newLevel,
              currentXP: newXP,
              nextLevelXP: newNextXP,
              totalTasksCompleted: prev.totalTasksCompleted + 1,
              streakDays: newStreak,
              lastTaskDate: today
          };

          // Check Badges
          checkBadges(newStats);

          if (leveledUp) {
              setShowLevelUp(true);
              setTimeout(() => setShowLevelUp(false), 4000);
          }

          return newStats;
      });
  };

  const checkBadges = (currentStats: UserStats) => {
      setBadges(prevBadges => {
          return prevBadges.map(b => {
              if (!b.unlocked && b.condition(currentStats)) {
                  // New badge unlocked!
                  // Could add toast here
                  return { ...b, unlocked: true };
              }
              return b;
          });
      });
  };

  const handleSaveTask = (task: Task) => {
    if (editingTask) {
      setTasks(tasks.map(t => t.id === task.id ? task : t));
    } else {
      setTasks([...tasks, task]);
    }
  };

  const handleDeleteTask = (id: string) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
        setTasks(tasks.filter(t => t.id !== id));
        setIsModalOpen(false);
    }
  };

  const handleStatusChange = (id: string, newStatus: TaskStatus) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // If changing TO Done from something else
    if (newStatus === 'Done' && task.status !== 'Done') {
        handleTaskComplete(task);
    }

    setTasks(tasks.map(t => t.id === id ? { ...t, status: newStatus } : t));
  };

  const openNewTaskModal = (quadrant?: Quadrant) => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleSyncCalendar = () => {
    if (isCalendarConnected) return; 
    setIsSyncing(true);
    setTimeout(() => {
      setEvents(SYNCED_EVENTS);
      setIsCalendarConnected(true);
      setIsSyncing(false);
    }, 1500);
  };

  // --- FOCUS MODE LOGIC ---
  const startFocusSession = (taskId: string | undefined, title: string, minutes: number) => {
    // 1. If we have a Task ID, automatically set its status to InProgress
    if (taskId) {
        const taskIdx = tasks.findIndex(t => t.id === taskId);
        if (taskIdx > -1) {
            const task = tasks[taskIdx];
            if (task.status === 'Todo') {
                const newTasks = [...tasks];
                newTasks[taskIdx] = { ...task, status: 'InProgress' };
                setTasks(newTasks);
            }
        }
    }

    // 2. Start Timer
    setFocusTask({ title, duration: minutes });
    setFocusTimeLeft(minutes * 60);
    setIsFocusAlarmPlaying(false);
  };

  const stopFocusSession = () => {
    setFocusTask(null);
    setFocusTimeLeft(0);
    if (alarmAudioRef.current) {
        alarmAudioRef.current.pause();
        alarmAudioRef.current.currentTime = 0;
    }
    setIsFocusAlarmPlaying(false);
  };

  const playAlarm = () => {
      // Simple Oscillator beep sequence if possible, or use a data URI for compatibility
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) {
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1);
          gain.gain.setValueAtTime(0.5, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1);
          osc.start();
          osc.stop(ctx.currentTime + 1);
      }
      setIsFocusAlarmPlaying(true);
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (focusTask && focusTimeLeft > 0) {
      interval = setInterval(() => {
        setFocusTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (focusTimeLeft === 0 && focusTask && !isFocusAlarmPlaying) {
        // Timer finished
        playAlarm();
    }
    return () => clearInterval(interval);
  }, [focusTask, focusTimeLeft, isFocusAlarmPlaying]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // --- RENDER ---

  const renderContent = () => {
    switch(activeTab) {
      case 'matrix':
        return <MatrixView 
          tasks={tasks}
          onAddTask={openNewTaskModal}
          onEditTask={openEditTaskModal}
          onDeleteTask={handleDeleteTask}
          onStatusChange={handleStatusChange}
          onStartFocus={startFocusSession}
        />;
      case 'schedule':
        return <ScheduleView tasks={tasks} events={events} onStartFocus={startFocusSession} />;
      case 'calendar':
        return <CalendarView tasks={tasks} onEditTask={openEditTaskModal} onStartFocus={startFocusSession} />;
      case 'status':
        return <StatusBoard 
          tasks={tasks}
          onEditTask={openEditTaskModal}
          onDeleteTask={handleDeleteTask}
          onStatusChange={handleStatusChange}
          onStartFocus={startFocusSession}
        />;
      case 'projects':
        return <GroupedView tasks={tasks} groupBy="project" onEditTask={openEditTaskModal} />;
      case 'categories':
        return <GroupedView tasks={tasks} groupBy="category" onEditTask={openEditTaskModal} />;
      case 'dashboard':
        return <DashboardView tasks={tasks} userStats={userStats} badges={badges} />;
      default:
        return null;
    }
  };

  const NavItem = ({ id, icon: Icon, label }: { id: ViewType, icon: any, label: string }) => (
    <button 
      onClick={() => setActiveTab(id)}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
        activeTab === id ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-500 hover:bg-gray-100'
      }`}
    >
      <Icon size={20} />
      <span className="hidden lg:block text-sm">{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      
      {/* Level Up Overlay */}
      {showLevelUp && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none">
              <div className="bg-white/90 backdrop-blur-md border-2 border-yellow-400 p-8 rounded-3xl shadow-2xl transform animate-bounce flex flex-col items-center">
                  <div className="text-6xl mb-2">🎉</div>
                  <h2 className="text-3xl font-black text-yellow-500 uppercase tracking-widest">Level Up!</h2>
                  <p className="text-gray-600 font-bold mt-2">You are now Level {userStats.level}</p>
              </div>
          </div>
      )}

      {/* Focus Mode Overlay */}
      {focusTask && (
        <div className="fixed inset-0 bg-gray-900 z-[70] flex flex-col items-center justify-center text-white">
            <button onClick={stopFocusSession} className="absolute top-8 right-8 text-white/50 hover:text-white p-2">
                <X size={32} />
            </button>
            <div className="text-center space-y-8 animate-in fade-in duration-500">
                <div className="animate-pulse text-indigo-400 font-bold uppercase tracking-widest text-xl flex items-center justify-center gap-2">
                    <Maximize size={20}/> Focus Mode Active
                </div>
                <h1 className="text-4xl md:text-5xl font-bold max-w-4xl leading-tight px-4">{focusTask.title}</h1>
                
                {focusTimeLeft === 0 ? (
                    <div className="space-y-4">
                        <div className="text-red-400 font-bold text-4xl animate-pulse">TIME IS UP!</div>
                        <div className="text-xl opacity-80">Take a deep breath. Stretch. Drink water.</div>
                    </div>
                ) : (
                    <div className="text-[80px] md:text-[140px] font-mono font-bold tabular-nums text-indigo-300 leading-none">
                        {formatTime(focusTimeLeft)}
                    </div>
                )}

                <div className="flex gap-4 justify-center">
                    {focusTimeLeft === 0 && (
                        <button 
                            onClick={stopFocusSession}
                            className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-full font-bold shadow-lg transition-transform hover:scale-105"
                        >
                            Complete & Rest
                        </button>
                    )}
                    <button 
                        onClick={stopFocusSession}
                        className="bg-white/10 hover:bg-white/20 text-white px-8 py-3 rounded-full flex items-center gap-3 transition-colors"
                    >
                        <StopCircle size={24} /> Stop Session
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-16 lg:w-64 bg-white border-r border-gray-200 flex flex-col items-center lg:items-stretch py-6 z-20 shadow-sm transition-all duration-300">
        <div className="mb-8 px-0 lg:px-6 flex items-center justify-center lg:justify-start gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shrink-0 shadow-indigo-200 shadow-lg">
            <Sparkles size={18} />
          </div>
          <span className="text-xl font-bold tracking-tight hidden lg:block text-gray-800">EisenFlow</span>
        </div>

        <nav className="flex-1 w-full space-y-1 px-2 lg:px-3 overflow-y-auto">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4 px-3 hidden lg:block">Overview</div>
          <NavItem id="dashboard" icon={LayoutDashboard} label="Dashboard" />
          <NavItem id="schedule" icon={List} label="Daily Plan" />
          
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-6 px-3 hidden lg:block">Task Views</div>
          <NavItem id="matrix" icon={LayoutGrid} label="Matrix View" />
          <NavItem id="calendar" icon={Calendar} label="Calendar View" />
          <NavItem id="status" icon={Kanban} label="Status View" />

          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-6 px-3 hidden lg:block">Organization</div>
          <NavItem id="projects" icon={Folder} label="Project View" />
          <NavItem id="categories" icon={Tag} label="Category View" />
        </nav>

        <div className="p-4 mt-auto space-y-4">
           {/* Mini Stats for Sidebar */}
           <div className="hidden lg:flex items-center gap-3 px-2 py-3 bg-gray-50 rounded-xl border border-gray-100">
              <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600 font-bold border-2 border-white shadow-sm">
                  {userStats.level}
              </div>
              <div className="flex-1">
                  <div className="text-xs font-bold text-gray-700">Level {userStats.level}</div>
                  <div className="w-full bg-gray-200 h-1.5 rounded-full mt-1">
                      <div className="bg-yellow-400 h-full rounded-full" style={{width: `${Math.min(100, (userStats.currentXP/userStats.nextLevelXP)*100)}%`}}></div>
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{userStats.currentXP} / {userStats.nextLevelXP} XP</div>
              </div>
           </div>

          <div className="hidden lg:block">
             <button 
               onClick={handleSyncCalendar}
               disabled={isCalendarConnected || isSyncing}
               className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-all ${
                 isCalendarConnected 
                 ? 'bg-green-50 border-green-200 text-green-700 cursor-default'
                 : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
               }`}
             >
               {isCalendarConnected ? <CheckCircle size={16}/> : <Link2 size={16}/>}
               {isSyncing ? 'Syncing...' : isCalendarConnected ? 'Calendar Synced' : 'Sync Google Calendar'}
             </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0 z-10">
          <h1 className="text-xl font-bold text-gray-800 capitalize">
            {activeTab === 'schedule' ? 'Daily Plan' : activeTab}
          </h1>
          
          <div className="flex items-center gap-3">
             <button 
               onClick={() => openNewTaskModal()}
               className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-sm active:scale-95"
             >
               <Plus size={18} />
               <span className="hidden sm:inline font-medium">New Task</span>
             </button>
          </div>
        </header>

        {/* Dynamic View */}
        <div className="flex-1 overflow-hidden relative bg-gray-50/50">
          {renderContent()}
        </div>
      </main>

      {/* Modal */}
      <TaskModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        taskToEdit={editingTask}
        existingProjects={uniqueProjects}
        existingCategories={uniqueCategories}
      />
    </div>
  );
};

export default App;