import React from 'react';
import { Task, UserStats, Badge } from '../types';
import { 
  CheckCircle, Clock, PieChart, BarChart, Trophy, Folder, 
  Briefcase, User, Award, Medal, Flame, Star, Zap, Lock, Unlock, TrendingUp, AlertCircle
} from './ui/Icons';

interface DashboardViewProps {
  tasks: Task[];
  userStats: UserStats;
  badges: Badge[];
}

const DashboardView: React.FC<DashboardViewProps> = ({ tasks, userStats, badges }) => {
  // Calculations
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  const pendingTasks = tasks.filter(t => t.status !== 'Done' && t.status !== 'Cancelled').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // XP Progress
  const xpPercentage = Math.min(100, Math.round((userStats.currentXP / userStats.nextLevelXP) * 100));

  // Reality Gap Analysis
  const doneWithActuals = tasks.filter(t => t.status === 'Done' && t.actualDurationMinutes !== undefined);
  let realityGapMessage = "Track actual time on tasks to see analysis.";
  let realityGapScore = 0; // 0 to 100
  let avgDiff = 0;

  if (doneWithActuals.length > 0) {
      const totalEstimated = doneWithActuals.reduce((acc, t) => acc + t.durationMinutes, 0);
      const totalActual = doneWithActuals.reduce((acc, t) => acc + (t.actualDurationMinutes || 0), 0);
      avgDiff = Math.round((totalActual - totalEstimated) / doneWithActuals.length);
      
      // Calculate accuracy score (simple inverse of deviation percent)
      const deviation = Math.abs(totalActual - totalEstimated) / totalEstimated;
      realityGapScore = Math.max(0, Math.round(100 - (deviation * 100)));

      if (avgDiff > 10) realityGapMessage = `You tend to underestimate tasks by ~${avgDiff} mins.`;
      else if (avgDiff < -10) realityGapMessage = `You tend to overestimate tasks by ~${Math.abs(avgDiff)} mins.`;
      else realityGapMessage = "Your time estimation is spot on!";
  }

  // Projects logic for Analytics
  const projects = Array.from(new Set(tasks.map(t => t.project))).filter(p => p !== 'Inbox');
  const projectStats = projects.map(p => {
    const pTasks = tasks.filter(t => t.project === p);
    const pDone = pTasks.filter(t => t.status === 'Done').length;
    const pTotal = pTasks.length;
    return {
      name: p,
      done: pDone,
      total: pTotal,
      percent: pTotal > 0 ? Math.round((pDone / pTotal) * 100) : 0,
      remaining: pTotal - pDone
    };
  }).sort((a, b) => b.percent - a.percent);

  // Motivational Quote
  const getMotivation = () => {
    if (completionRate > 80) return "You are absolutely crushing it! Keep this momentum!";
    if (userStats.streakDays > 3) return `You're on fire! ${userStats.streakDays} day streak!`;
    if (pendingTasks > 5) return "One step at a time. Pick the easiest task and start there.";
    return "Small progress is still progress. Let's get something done today.";
  };

  return (
    <div className="p-6 h-full overflow-y-auto max-w-6xl mx-auto space-y-8">
      
      {/* 1. Gamification Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Trophy size={120} />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row gap-6 items-center">
          {/* Level Badge */}
          <div className="relative">
             <div className="w-24 h-24 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center border-4 border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.5)]">
               <span className="text-4xl font-black text-white">{userStats.level}</span>
             </div>
             <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
               Level
             </div>
          </div>

          {/* XP & Stats */}
          <div className="flex-1 w-full">
            <h2 className="text-2xl font-bold mb-1 flex items-center gap-2">
              Productivity Master 
              {userStats.streakDays > 0 && <span className="text-sm font-normal bg-orange-500/80 px-2 py-0.5 rounded-full flex items-center gap-1"><Flame size={12} fill="white"/> {userStats.streakDays} Day Streak</span>}
            </h2>
            <p className="text-indigo-100 text-sm mb-3 opacity-90">{getMotivation()}</p>
            
            <div className="w-full h-4 bg-black/20 rounded-full overflow-hidden backdrop-blur-sm">
               <div 
                 className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(250,204,21,0.5)]" 
                 style={{ width: `${xpPercentage}%` }}
               ></div>
            </div>
            <div className="flex justify-between text-xs mt-1 font-mono text-indigo-200">
              <span>{userStats.currentXP} XP</span>
              <span>{userStats.nextLevelXP} XP (Next Level)</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-2">
             <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><CheckCircle size={20} /></div>
             <span className="text-xs font-bold text-green-500 flex items-center gap-1">+{userStats.totalTasksCompleted * 10} XP</span>
          </div>
          <div>
             <span className="text-2xl font-bold text-gray-800">{userStats.totalTasksCompleted}</span>
             <p className="text-xs text-gray-500">Lifetime Tasks Done</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-2">
             <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Trophy size={20} /></div>
             <span className="text-xs text-purple-400 font-bold">{badges.filter(b => b.unlocked).length}/{badges.length}</span>
          </div>
          <div>
             <span className="text-2xl font-bold text-gray-800">{badges.filter(b => b.unlocked).length}</span>
             <p className="text-xs text-gray-500">Badges Earned</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between hover:shadow-md transition-shadow">
           <div className="flex justify-between items-start mb-2">
             <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Clock size={20} /></div>
           </div>
           <div>
             <span className="text-2xl font-bold text-gray-800">{pendingTasks}</span>
             <p className="text-xs text-gray-500">Tasks Remaining</p>
           </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between hover:shadow-md transition-shadow">
           <div className="flex justify-between items-start mb-2">
             <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><PieChart size={20} /></div>
           </div>
           <div>
             <span className="text-2xl font-bold text-gray-800">{completionRate}%</span>
             <p className="text-xs text-gray-500">Current Completion Rate</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Reality Gap Analysis (New) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
           <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
             <TrendingUp className="text-pink-500" size={20}/> Reality Gap Analysis
           </h3>
           <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-xl mb-6">
              <div className="text-4xl font-black text-gray-800 mb-1">{realityGapScore}<span className="text-lg text-gray-400 font-normal">/100</span></div>
              <div className="text-sm text-gray-500 font-medium">Planning Accuracy Score</div>
           </div>
           
           <div className="space-y-4">
              <div className="flex items-start gap-3">
                 <AlertCircle className="text-indigo-500 mt-1" size={20}/>
                 <div>
                    <h4 className="font-bold text-gray-700 text-sm">Insight</h4>
                    <p className="text-sm text-gray-600">{realityGapMessage}</p>
                 </div>
              </div>
              <div className="text-xs text-gray-400 italic text-center pt-2">
                 Based on {doneWithActuals.length} completed tasks with logged times.
              </div>
           </div>
        </div>

        {/* 4. Trophy Case */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
            <Award className="text-yellow-500" size={20}/> Trophy Case
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
            {badges.map(badge => (
              <div key={badge.id} className="flex flex-col items-center text-center group relative">
                <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-2 transition-transform group-hover:scale-110 ${
                    badge.unlocked 
                    ? 'bg-gradient-to-br from-yellow-100 to-orange-100 border border-orange-200 text-orange-500 shadow-sm' 
                    : 'bg-gray-50 border border-gray-100 text-gray-300'
                }`}>
                    {badge.unlocked ? <Medal size={28} /> : <Lock size={24} />}
                </div>
                <span className={`text-xs font-medium leading-tight ${badge.unlocked ? 'text-gray-800' : 'text-gray-400'}`}>
                    {badge.name}
                </span>
                
                {/* Tooltip */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity w-32 pointer-events-none z-10">
                    {badge.description}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Project Analytics */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 col-span-1 lg:col-span-2">
          <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
            <BarChart className="text-indigo-500" size={20}/> Project Analytics
          </h3>
          <div className="space-y-5">
            {projectStats.length === 0 && <p className="text-gray-400 text-sm">No active projects yet.</p>}
            {projectStats.map(stat => (
              <div key={stat.name}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-semibold text-gray-700">{stat.name}</span>
                  <div className="text-xs">
                    {stat.remaining === 0 ? (
                        <span className="text-green-600 font-bold flex items-center gap-1"><CheckCircle size={10}/> Complete</span>
                    ) : (
                        <span className="text-gray-500">{stat.remaining} tasks to go</span>
                    )}
                  </div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                        stat.percent === 100 ? 'bg-green-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${stat.percent}%` }}
                  ></div>
                </div>
                <div className="text-[10px] text-gray-400 mt-1 text-right">{stat.percent}% Completed</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;