import React, { useEffect, useState } from 'react';
import { UserRole, User, AttendanceRecord, PayrollEntry, LeaveRequest } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, IndianRupee, Clock, CheckCircle, ShieldAlert, Edit2, Save, X, Pencil, Mail, User as UserIcon } from 'lucide-react';
import { getDashboardInsights } from '../services/geminiService';

interface DashboardProps {
  currentRole: UserRole;
  user: User;
  users: User[];
  attendanceRecords: AttendanceRecord[];
  payrollEntries: PayrollEntry[];
  leaveRequests: LeaveRequest[];
  setCurrentUser: (user: User) => void;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export const Dashboard: React.FC<DashboardProps> = ({ 
  currentRole, 
  user,
  users,
  attendanceRecords,
  payrollEntries,
  leaveRequests,
  setCurrentUser,
  setUsers
}) => {
  const [insight, setInsight] = useState<string>("");
  const [loadingInsight, setLoadingInsight] = useState(false);
  
  // Profile Editing State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: user.name, email: user.email });

  // Sync form data if user prop changes
  useEffect(() => {
      setEditForm({ name: user.name, email: user.email });
  }, [user]);

  // Helper to determine if user has High Level Privileges (CEO, Admin, Manager, HR)
  const isManagement = [UserRole.CEO, UserRole.ADMIN, UserRole.MANAGER, UserRole.HR].includes(currentRole);
  
  // Access control for editing profile
  const canEditProfile = !([UserRole.EXECUTIVE, UserRole.TEAM_LEADER].includes(currentRole));

  // --- Company Wide Stats (Restricted) ---
  const totalEmployees = users.length; 
  const totalPayroll = payrollEntries.reduce((acc, curr) => acc + curr.netSalary, 0);
  
  const todayStr = new Date().toISOString().split('T')[0];
  const presentToday = attendanceRecords.filter(a => a.date === todayStr && a.status === 'Present').length;
  const pendingLeaves = leaveRequests.filter(l => l.status === 'Pending').length;

  // --- Personal Stats (Employee/TL View) ---
  const myPendingLeaves = leaveRequests.filter(l => l.userId === user.id && l.status === 'Pending').length;
  const myTodayRecord = attendanceRecords.find(a => a.userId === user.id && a.date === todayStr);
  const myStatus = myTodayRecord ? myTodayRecord.status : 'Absent';

  // Chart Data Preparation
  const getWeeklyAttendance = () => {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const data = [];
      for (let i = 4; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          const dayName = days[d.getDay()];
          
          const presentCount = attendanceRecords.filter(a => a.date === dateStr && ['Present', 'Late', 'Half-Day'].includes(a.status)).length;
          const absentCount = Math.max(0, users.length - presentCount);
          
          data.push({ name: dayName, present: presentCount, absent: absentCount });
      }
      return data;
  };
  const attendanceData = getWeeklyAttendance();

  const getPayrollByDept = () => {
      const deptMap: Record<string, number> = {};
      payrollEntries.forEach(p => {
          const u = users.find(user => user.id === p.userId);
          if (u && u.department) {
              deptMap[u.department] = (deptMap[u.department] || 0) + p.netSalary;
          }
      });
      return Object.keys(deptMap).map(dept => ({ name: dept, value: deptMap[dept] }));
  };
  
  const payrollDataRaw = getPayrollByDept();
  const payrollData = payrollDataRaw.length > 0 ? payrollDataRaw : [{ name: 'No Data', value: 1 }]; 
  const isPayrollEmpty = payrollDataRaw.length === 0;

  useEffect(() => {
    if (isManagement && (presentToday > 0 || totalPayroll > 0)) {
      setLoadingInsight(true);
      const attendanceSummary = `Avg attendance calculated from ${attendanceRecords.length} records. ${presentToday} present today.`;
      const payrollSummary = `Total monthly payroll ₹${totalPayroll}.`;
      
      getDashboardInsights(attendanceSummary, payrollSummary)
        .then(setInsight)
        .catch(() => setInsight("Unable to load insights."))
        .finally(() => setLoadingInsight(false));
    } else {
        setInsight("Not enough data generated for AI insights.");
    }
  }, [isManagement, presentToday, totalPayroll, attendanceRecords.length]);

  const handleSaveProfile = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editForm.name.trim() || !editForm.email.trim()) return;

      const updatedUser = { ...user, name: editForm.name, email: editForm.email };
      
      // Update local session state
      setCurrentUser(updatedUser);
      
      // Update global user list (persist to DB)
      setUsers(prev => prev.map(u => u.id === user.id ? updatedUser : u));
      
      setIsEditModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
           <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
           <div className="flex items-center gap-2 mt-1 min-h-[40px]">
              <span className="text-gray-500">Welcome back,</span>
              <div className="flex items-center gap-2 group relative">
                  <div 
                    className={`flex items-center gap-2 ${canEditProfile ? 'cursor-pointer hover:bg-gray-100 px-2 py-1 rounded-lg transition-colors' : ''}`}
                    onClick={() => canEditProfile && setIsEditModalOpen(true)}
                    title={canEditProfile ? "Click to edit your profile" : ""}
                  >
                      <span className="font-bold text-xl text-gray-800">{user.name}</span>
                      {canEditProfile && (
                         <Pencil className="w-3.5 h-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                  </div>
                  <span className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded-full uppercase font-bold tracking-wider">{currentRole}</span>
              </div>
           </div>
        </div>
        {isManagement && (
            <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white p-4 rounded-xl shadow-lg max-w-md hidden md:block w-full md:w-auto relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white opacity-5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150 duration-700"></div>
                <p className="text-xs font-semibold uppercase tracking-wider mb-1 opacity-80 flex items-center gap-1">
                    ✨ AI Executive Insight
                </p>
                <p className="text-sm font-medium leading-relaxed">
                    {loadingInsight ? "Analyzing company data..." : insight}
                </p>
            </div>
        )}
      </div>

      {/* Statistics Section - Strictly Role Based */}
      {isManagement ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Total Employees" value={totalEmployees} icon={Users} color="blue" />
            <StatCard title="Total Payroll" value={`₹${totalPayroll.toLocaleString()}`} icon={IndianRupee} color="green" />
            <StatCard title="Present Today" value={presentToday} icon={CheckCircle} color="indigo" />
            <StatCard title="Pending Approvals" value={pendingLeaves} icon={Clock} color="orange" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard title="My Current Status" value={myStatus} icon={CheckCircle} color="indigo" />
            <StatCard title="My Pending Requests" value={myPendingLeaves} icon={Clock} color="orange" />
            <div className="bg-blue-50 p-6 rounded-xl shadow-sm border border-blue-100 flex items-center">
                <div className="p-3 rounded-full mr-4 bg-blue-100 text-blue-600">
                    <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                    <p className="text-sm text-gray-500 font-medium">Access Level</p>
                    <p className="text-sm font-bold text-gray-800">{currentRole}</p>
                    <p className="text-xs text-gray-400">Company stats are restricted.</p>
                </div>
            </div>
        </div>
      )}

      {/* Charts Section - Hidden for Employee/TL */}
      {isManagement ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Weekly Attendance Trends</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip cursor={{fill: 'transparent'}} />
                  <Bar dataKey="present" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Payroll Distribution by Dept</h3>
            <div className="h-64 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={payrollData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {payrollData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={isPayrollEmpty ? '#e5e7eb' : COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  {!isPayrollEmpty && <Tooltip />}
                </PieChart>
              </ResponsiveContainer>
              {isPayrollEmpty && (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400 font-medium">
                      No Data
                  </div>
              )}
            </div>
            <div className="flex justify-center gap-4 text-sm text-gray-600 mt-2">
                {!isPayrollEmpty && payrollData.map((d, i) => (
                    <div key={i} className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{backgroundColor: COLORS[i % COLORS.length]}}></div>
                        {d.name}
                    </div>
                ))}
            </div>
          </div>
        </div>
      ) : (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">My Recent Attendance</h3>
              <div className="space-y-3">
                  {attendanceRecords.filter(a => a.userId === user.id).slice(0, 5).map(record => (
                      <div key={record.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                          <span className="font-medium text-gray-700">{record.date}</span>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${record.status === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {record.status}
                          </span>
                      </div>
                  ))}
                  {attendanceRecords.filter(a => a.userId === user.id).length === 0 && <p className="text-gray-500 italic">No recent attendance records found.</p>}
              </div>
          </div>
      )}

      {/* Quick Profile Update Modal */}
      {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
                  <div className="bg-indigo-600 p-6 flex justify-between items-center text-white">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                          <Edit2 className="w-5 h-5" /> Quick Profile Update
                      </h3>
                      <button onClick={() => setIsEditModalOpen(false)} className="text-white/80 hover:text-white hover:bg-white/10 p-1 rounded-full transition-colors">
                          <X className="w-5 h-5" />
                      </button>
                  </div>

                  <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
                      <div className="text-center mb-4">
                          <div className="w-20 h-20 bg-indigo-100 rounded-full mx-auto mb-2 p-1 border-2 border-indigo-200">
                                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover rounded-full" />
                          </div>
                          <p className="text-xs text-gray-500 font-medium">Profile Picture</p>
                      </div>

                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                          <div className="relative">
                              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                              <input 
                                  required
                                  type="text" 
                                  className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900"
                                  value={editForm.name}
                                  onChange={e => setEditForm({...editForm, name: e.target.value})}
                              />
                          </div>
                      </div>

                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                          <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                              <input 
                                  required
                                  type="email" 
                                  className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900"
                                  value={editForm.email}
                                  onChange={e => setEditForm({...editForm, email: e.target.value})}
                              />
                          </div>
                      </div>

                      <div className="pt-2 flex gap-3">
                          <button 
                              type="button" 
                              onClick={() => setIsEditModalOpen(false)}
                              className="flex-1 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors border border-gray-200"
                          >
                              Cancel
                          </button>
                          <button 
                              type="submit" 
                              className="flex-1 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all flex justify-center items-center gap-2"
                          >
                              <Save className="w-4 h-4" /> Save Changes
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }: any) => {
    const colorClasses: any = {
        blue: 'bg-blue-100 text-blue-600',
        green: 'bg-green-100 text-green-600',
        indigo: 'bg-indigo-100 text-indigo-600',
        orange: 'bg-orange-100 text-orange-600'
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center transition-transform hover:-translate-y-1 duration-200">
            <div className={`p-3 rounded-full mr-4 ${colorClasses[color]}`}>
                <Icon className="w-6 h-6" />
            </div>
            <div>
                <p className="text-sm text-gray-500 font-medium">{title}</p>
                <p className="text-2xl font-bold text-gray-800">{value}</p>
            </div>
        </div>
    );
};