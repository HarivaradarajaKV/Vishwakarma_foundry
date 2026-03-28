import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import {
  LayoutDashboard, Package, MessageSquare, Users, ShieldCheck,
  LogOut, Menu, X, TrendingUp, Clock, CheckCircle, AlertCircle,
  Eye, Settings, Bell, ChevronRight, BarChart3, Factory, Star
} from 'lucide-react';

const API = 'http://localhost:5000/api';

interface Inquiry {
  _id: string;
  type: string;
  subject: string;
  message: string;
  status: string;
  contactInfo: { name: string; email: string; phone: string };
  createdAt: string;
}

interface Order {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  pricing: { total: number };
  createdAt: string;
}


const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  'in-progress': 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800',
  closed: 'bg-gray-100 text-gray-800',
  confirmed: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  paid: 'bg-green-100 text-green-800',
  unpaid: 'bg-red-100 text-red-800',
};

type Section = 'dashboard' | 'inquiries' | 'orders' | 'products' | 'users' | 'settings';

export default function AdminDashboard() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState({
    totalInquiries: 0,
    pendingInquiries: 0,
    resolvedInquiries: 0,
    totalOrders: 0,
  });
  const [loading, setLoading] = useState(false);

  // Redirect if not admin
  useEffect(() => {
    if (user && user.role !== 'admin') {
      navigate('/');
    }
    if (!user) {
      navigate('/');
    }
  }, [user, navigate]);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch inquiries
      const inqRes = await axios.get(`${API}/inquiries`, { headers }).catch(() => ({ data: { inquiries: [] } }));
      const inqList: Inquiry[] = inqRes.data.inquiries || [];
      setInquiries(inqList);
      setStats(prev => ({
        ...prev,
        totalInquiries: inqRes.data.total || inqList.length,
        pendingInquiries: inqList.filter(i => i.status === 'pending').length,
        resolvedInquiries: inqList.filter(i => i.status === 'resolved').length,
      }));

      // Fetch orders
      const ordRes = await axios.get(`${API}/orders`, { headers }).catch(() => ({ data: { orders: [] } }));
      const orderList: Order[] = ordRes.data.orders || [];
      setOrders(orderList);
      setStats(prev => ({
        ...prev,
        totalOrders: ordRes.data.total || orderList.length,
      }));
    } catch (e) {
      console.error('Failed to fetch admin data', e);
    }
    setLoading(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { id: 'dashboard' as Section, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inquiries' as Section, label: 'Inquiries', icon: MessageSquare },
    { id: 'orders' as Section, label: 'Orders', icon: Package },
    { id: 'products' as Section, label: 'Products', icon: Factory },
    { id: 'users' as Section, label: 'Users', icon: Users },
    { id: 'settings' as Section, label: 'Settings', icon: Settings },
  ];

  const StatCard = ({ title, value, icon: Icon, color, subtitle }: any) => (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-amber-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <TrendingUp className="h-4 w-4 text-green-500" />
      </div>
      <div className="text-3xl font-black text-gray-900 mb-1">{value}</div>
      <div className="text-sm font-semibold text-gray-600">{title}</div>
      {subtitle && <div className="text-xs text-gray-400 mt-1">{subtitle}</div>}
    </div>
  );

  const updateInquiryStatus = async (id: string, status: string) => {
    try {
      await axios.put(`${API}/inquiries/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInquiries(prev => prev.map(inq => inq._id === id ? { ...inq, status } : inq));
    } catch (e) {
      console.error('Failed to update inquiry status');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex font-sans">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gradient-to-b from-amber-900 via-amber-800 to-orange-900 text-white flex flex-col transition-all duration-300 shadow-2xl`}>
        {/* Sidebar Header */}
        <div className="p-5 border-b border-amber-700 flex items-center justify-between">
          {sidebarOpen && (
            <div className="flex items-center gap-3">
              <img src="/images/logo/logo.png" alt="VFW" className="h-10 w-10 object-contain rounded-lg" />
              <div>
                <div className="font-black text-sm text-amber-200">VFW Admin</div>
                <div className="text-xs text-amber-400">Control Panel</div>
              </div>
            </div>
          )}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-amber-700 transition-colors">
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Admin Info */}
        {sidebarOpen && (
          <div className="p-4 mx-3 my-3 bg-amber-700/50 rounded-xl border border-amber-600">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-full flex items-center justify-center font-black text-lg">
                {user?.name?.charAt(0) || 'A'}
              </div>
              <div>
                <div className="font-bold text-sm text-white">{user?.name || 'Admin'}</div>
                <div className="text-xs text-amber-300 flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Administrator
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-3 py-2 space-y-1">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left ${
                activeSection === id
                  ? 'bg-white/20 text-white font-bold shadow-lg border border-white/30'
                  : 'text-amber-200 hover:bg-amber-700/50 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {sidebarOpen && <span className="text-sm">{label}</span>}
              {sidebarOpen && activeSection === id && <ChevronRight className="h-4 w-4 ml-auto" />}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-amber-700">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-amber-200 hover:bg-red-600/30 hover:text-white transition-all duration-200"
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && <span className="text-sm">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
          <div>
            <h1 className="text-2xl font-black text-gray-900 capitalize">{activeSection}</h1>
            <p className="text-xs text-gray-500">Vishwakarma Foundry Works — Admin Panel</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={fetchData} className="bg-amber-100 text-amber-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-200 transition-colors">
              🔄 Refresh
            </button>
            <button className="relative p-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
              <Bell className="h-5 w-5 text-gray-600" />
              {stats.pendingInquiries > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                  {stats.pendingInquiries}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-500 border-t-transparent"></div>
            </div>
          ) : (
            <>
              {/* DASHBOARD */}
              {activeSection === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard title="Total Inquiries" value={stats.totalInquiries} icon={MessageSquare} color="bg-gradient-to-br from-blue-500 to-blue-600" subtitle="All time" />
                    <StatCard title="Pending Inquiries" value={stats.pendingInquiries} icon={Clock} color="bg-gradient-to-br from-yellow-500 to-orange-500" subtitle="Awaiting response" />
                    <StatCard title="Resolved" value={stats.resolvedInquiries} icon={CheckCircle} color="bg-gradient-to-br from-green-500 to-emerald-600" subtitle="Completed" />
                    <StatCard title="Total Orders" value={stats.totalOrders} icon={Package} color="bg-gradient-to-br from-amber-700 to-orange-800" subtitle="All orders" />
                  </div>

                  {/* Recent Inquiries */}
                  <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                      <h2 className="text-lg font-black text-gray-900">Recent Inquiries</h2>
                      <button onClick={() => setActiveSection('inquiries')} className="text-sm text-amber-600 font-semibold hover:underline">View All</button>
                    </div>
                    <div className="divide-y divide-gray-50">
                      {inquiries.slice(0, 5).map(inq => (
                        <div key={inq._id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                          <div>
                            <div className="font-semibold text-gray-900 text-sm">{inq.contactInfo?.name}</div>
                            <div className="text-xs text-gray-500 mt-0.5">{inq.subject}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColors[inq.status] || 'bg-gray-100 text-gray-700'}`}>
                              {inq.status}
                            </span>
                          </div>
                        </div>
                      ))}
                      {inquiries.length === 0 && (
                        <div className="px-6 py-12 text-center text-gray-400">
                          <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-40" />
                          <p>No inquiries yet</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* INQUIRIES */}
              {activeSection === 'inquiries' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-lg font-black text-gray-900">All Inquiries ({inquiries.length})</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-amber-50">
                        <tr>
                          {['Customer', 'Type', 'Subject', 'Message', 'Status', 'Date', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-bold text-amber-800 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {inquiries.map(inq => (
                          <tr key={inq._id} className="hover:bg-gray-50">
                            <td className="px-4 py-4">
                              <div className="font-semibold text-sm text-gray-900">{inq.contactInfo?.name}</div>
                              <div className="text-xs text-gray-500">{inq.contactInfo?.email}</div>
                              <div className="text-xs text-gray-400">{inq.contactInfo?.phone}</div>
                            </td>
                            <td className="px-4 py-4">
                              <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-semibold capitalize">{inq.type}</span>
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-700 max-w-[150px] truncate">{inq.subject}</td>
                            <td className="px-4 py-4 text-xs text-gray-500 max-w-[200px] truncate">{inq.message}</td>
                            <td className="px-4 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColors[inq.status] || 'bg-gray-100 text-gray-700'}`}>
                                {inq.status}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-xs text-gray-500">
                              {new Date(inq.createdAt).toLocaleDateString('en-IN')}
                            </td>
                            <td className="px-4 py-4">
                              <select
                                value={inq.status}
                                onChange={(e) => updateInquiryStatus(inq._id, e.target.value)}
                                className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                              >
                                <option value="pending">Pending</option>
                                <option value="in-progress">In Progress</option>
                                <option value="resolved">Resolved</option>
                                <option value="closed">Closed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                        {inquiries.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-6 py-16 text-center text-gray-400">
                              <MessageSquare className="h-10 w-10 mx-auto mb-3 opacity-40" />
                              <p>No inquiries found</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ORDERS */}
              {activeSection === 'orders' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-lg font-black text-gray-900">All Orders ({orders.length})</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-amber-50">
                        <tr>
                          {['Order #', 'Status', 'Payment', 'Total', 'Date'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-bold text-amber-800 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {orders.map(order => (
                          <tr key={order._id} className="hover:bg-gray-50">
                            <td className="px-4 py-4 font-mono text-sm font-bold text-gray-900">{order.orderNumber}</td>
                            <td className="px-4 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${statusColors[order.status] || 'bg-gray-100 text-gray-700'}`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${statusColors[order.paymentStatus] || 'bg-gray-100 text-gray-700'}`}>
                                {order.paymentStatus}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-sm font-bold text-gray-900">₹{order.pricing?.total?.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-4 text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
                          </tr>
                        ))}
                        {orders.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-6 py-16 text-center text-gray-400">
                              <Package className="h-10 w-10 mx-auto mb-3 opacity-40" />
                              <p>No orders yet</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PRODUCTS placeholder */}
              {activeSection === 'products' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center">
                  <Factory className="h-16 w-16 mx-auto mb-4 text-amber-400" />
                  <h3 className="text-xl font-black text-gray-900 mb-2">Product Management</h3>
                  <p className="text-gray-500 text-sm">Product management features coming soon. You can add, edit, and manage your products here.</p>
                </div>
              )}

              {/* USERS placeholder */}
              {activeSection === 'users' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center">
                  <Users className="h-16 w-16 mx-auto mb-4 text-amber-400" />
                  <h3 className="text-xl font-black text-gray-900 mb-2">User Management</h3>
                  <p className="text-gray-500 text-sm">User management features including role assignment and account control will be available here.</p>
                </div>
              )}

              {/* SETTINGS */}
              {activeSection === 'settings' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 space-y-6">
                  <h2 className="text-lg font-black text-gray-900">Settings</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 bg-amber-50 rounded-xl border border-amber-200">
                      <h3 className="font-bold text-amber-900 mb-2">Admin Account</h3>
                      <p className="text-sm text-amber-700">Email: {user?.email}</p>
                      <p className="text-sm text-amber-700">Role: {user?.role}</p>
                    </div>
                    <div className="p-6 bg-green-50 rounded-xl border border-green-200">
                      <h3 className="font-bold text-green-900 mb-2">Backend Status</h3>
                      <p className="text-sm text-green-700 flex items-center gap-2">
                        <span className="w-2 h-2 bg-green-500 rounded-full inline-block"></span>
                        Connected to localhost:5000
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
