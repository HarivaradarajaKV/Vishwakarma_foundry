import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import {
  LayoutDashboard, Package, MessageSquare, Users, ShieldCheck,
  LogOut, Menu, X, TrendingUp, Clock, CheckCircle, AlertCircle,
  Eye, Settings, Bell, ChevronRight, BarChart3, Factory, Star,
  Plus, Pencil, Trash2, Upload, Image as ImageIcon, Search,
  ToggleLeft, ToggleRight, Save, XCircle, ChevronDown,
  Mail, Phone, User as UserIcon, Calendar, Tag, Send, RefreshCw, FileText
} from 'lucide-react';

const API = 'http://localhost:5000/api';

// ─── Interfaces ─────────────────────────────────────────────────────────────

interface InquiryResponse {
  _id: string;
  message: string;
  responderRole: string;
  createdAt: string;
}

interface Inquiry {
  _id: string;
  type: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  contactInfo: { name: string; email: string; phone: string; company?: string };
  responses: InquiryResponse[];
  createdAt: string;
}

interface Order {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  pricing: { subtotal: number; tax: number; shipping: number; total: number };
  shippingAddress: { name: string; phone: string; address: { street: string; city: string; state: string; pincode: string } };
  items: { quantity: number; price: number; total: number }[];
  createdAt: string;
}

interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  company?: string;
  businessType: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastLogin?: string;
}

interface ProductImage {
  url: string;
  alt?: string;
  isPrimary?: boolean;
}

interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  category: string;
  subcategory?: string;
  status: 'draft' | 'active' | 'discontinued';
  featured: boolean;
  popular: boolean;
  pricing: { basePrice: number; discountPrice?: number; currency: string };
  specifications: { capacity: string; power: string; size: string; material?: string; weight?: string };
  images: ProductImage[];
  createdAt: string;
}

interface Review {
  _id: string;
  type: string;
  productName?: string;
  rating: number;
  comment: string;
  createdAt: string;
  user?: { name: string; email: string; phone: string };
  guestInfo?: { name: string; email: string; phone: string };
  status: string;
}

const EMPTY_PRODUCT: Omit<Product, '_id' | 'slug' | 'createdAt'> = {
  name: '',
  description: '',
  shortDescription: '',
  category: 'grain-processor',
  subcategory: '',
  status: 'draft',
  featured: false,
  popular: false,
  pricing: { basePrice: 0, discountPrice: undefined, currency: 'INR' },
  specifications: { capacity: '', power: '', size: '', material: 'Heavy Iron & Steel', weight: '' },
  images: [],
};

// ─── Helpers ────────────────────────────────────────────────────────────────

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
  draft: 'bg-gray-100 text-gray-700',
  active: 'bg-green-100 text-green-800',
  discontinued: 'bg-red-100 text-red-700',
};

type Section = 'dashboard' | 'inquiries' | 'orders' | 'products' | 'users' | 'settings' | 'quotes' | 'brand-ratings' | 'product-ratings';

// ─── Main Component ──────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Data
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState({
    totalInquiries: 0,
    pendingInquiries: 0,
    resolvedInquiries: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalUsers: 0,
  });
  const [loading, setLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  // Inquiry detail modal state
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [inquiryReply, setInquiryReply] = useState('');
  const [inquiryReplyLoading, setInquiryReplyLoading] = useState(false);
  const [inquiryReplySuccess, setInquiryReplySuccess] = useState(false);
  const [inquiryReplyError, setInquiryReplyError] = useState('');
  const [inquirySearch, setInquirySearch] = useState('');
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState('all');
  
  // Quote detail modal state (reusing InquiryDetailModal but separate lists)
  const [quoteSearch, setQuoteSearch] = useState('');
  const [quoteStatusFilter, setQuoteStatusFilter] = useState('all');

  // Product management state
  const [productSearch, setProductSearch] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState<string>('all');
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<typeof EMPTY_PRODUCT>({ ...EMPTY_PRODUCT });
  const [productFormError, setProductFormError] = useState('');
  const [productFormLoading, setProductFormLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (user && user.role !== 'admin') navigate('/');
    if (!user) navigate('/');
  }, [user, navigate]);

  useEffect(() => {
    if (user?.role === 'admin') fetchData();
  }, [user]);

  // ── Fetch all data ──────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };

      const [inqRes, ordRes, prodRes, userRes, revRes] = await Promise.all([
        axios.get(`${API}/inquiries`, { headers }).catch(() => ({ data: { inquiries: [] } })),
        axios.get(`${API}/orders?limit=200`, { headers }).catch(() => ({ data: { orders: [] } })),
        axios.get(`${API}/products/admin/all`, { headers }).catch(() => ({ data: { products: [] } })),
        axios.get(`${API}/users?limit=200`, { headers }).catch(() => ({ data: { users: [] } })),
        axios.get(`${API}/reviews`, { headers }).catch(() => ({ data: { data: [] } })),
      ]);

      const inqList: Inquiry[] = inqRes.data.inquiries || [];
      const orderList: Order[] = ordRes.data.orders || [];
      const prodList: Product[] = prodRes.data.products || [];
      const userList: User[] = userRes.data.users || [];
      const revList: Review[] = revRes.data.data || [];

      setInquiries(inqList);
      setOrders(orderList);
      setProducts(prodList);
      setUsers(userList);
      setReviews(revList);

      setStats({
        totalInquiries: inqRes.data.total || inqList.length,
        pendingInquiries: inqList.filter(i => i.status === 'pending').length,
        resolvedInquiries: inqList.filter(i => i.status === 'resolved').length,
        totalOrders: ordRes.data.total || orderList.length,
        totalProducts: prodRes.data.total || prodList.length,
        totalUsers: userRes.data.total || userList.length,
      });
    } catch (e) {
      console.error('Failed to fetch admin data', e);
    }
    setLoading(false);
  };

  const toggleUserActive = async (u: User) => {
    try {
      await axios.put(`${API}/users/${u._id}`, { isActive: !u.isActive }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchData();
    } catch { /* silent */ }
  };

  const updateUserRole = async (id: string, role: string) => {
    try {
      await axios.put(`${API}/users/${id}`, { role }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(prev => prev.map(u => u._id === id ? { ...u, role } : u));
    } catch { /* silent */ }
  };

  const updateOrderStatus = async (id: string, status: string) => {
    try {
      await axios.put(`${API}/orders/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(prev => prev.map(o => o._id === id ? { ...o, status } : o));
    } catch { /* silent */ }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  const deleteReview = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      await axios.delete(`${API}/reviews/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReviews(prev => prev.filter(r => r._id !== id));
    } catch (err) {
      console.error('Failed to delete review', err);
    }
  };

  // ── Product helpers ─────────────────────────────────────────────────────────

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({ ...EMPTY_PRODUCT, images: [] });
    setProductFormError('');
    setShowProductModal(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      description: p.description,
      shortDescription: p.shortDescription || '',
      category: p.category,
      subcategory: p.subcategory || '',
      status: p.status,
      featured: p.featured,
      popular: p.popular,
      pricing: { ...p.pricing },
      specifications: { ...p.specifications },
      images: [...p.images],
    });
    setProductFormError('');
    setShowProductModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setImageUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach(f => formData.append('images', f));
      const res = await axios.post(`${API}/upload/images`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      const uploaded: ProductImage[] = res.data.images.map((img: any, i: number) => ({
        url: img.url,
        alt: productForm.name || 'Product image',
        isPrimary: productForm.images.length === 0 && i === 0,
      }));
      setProductForm(prev => ({ ...prev, images: [...prev.images, ...uploaded] }));
    } catch (err) {
      setProductFormError('Image upload failed. Please try again.');
    }
    setImageUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (idx: number) => {
    setProductForm(prev => {
      const imgs = prev.images.filter((_, i) => i !== idx);
      // Ensure first image is primary
      if (imgs.length > 0) imgs[0].isPrimary = true;
      return { ...prev, images: imgs };
    });
  };

  const setPrimaryImage = (idx: number) => {
    setProductForm(prev => ({
      ...prev,
      images: prev.images.map((img, i) => ({ ...img, isPrimary: i === idx }))
    }));
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductFormError('');
    const { name, description, category, pricing, specifications } = productForm;
    if (!name.trim()) return setProductFormError('Product name is required.');
    if (!description.trim()) return setProductFormError('Description is required.');
    if (!specifications.capacity) return setProductFormError('Capacity is required.');
    if (!specifications.power) return setProductFormError('Power is required.');
    if (!specifications.size) return setProductFormError('Size is required.');
    if (!pricing.basePrice || pricing.basePrice <= 0) return setProductFormError('A valid base price is required.');

    setProductFormLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const payload = { ...productForm };
      if (!payload.subcategory) delete (payload as any).subcategory;
      if (!payload.pricing.discountPrice) delete payload.pricing.discountPrice;

      if (editingProduct) {
        await axios.put(`${API}/products/${editingProduct._id}`, payload, { headers });
      } else {
        await axios.post(`${API}/products`, payload, { headers });
      }
      setShowProductModal(false);
      await fetchData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.response?.data?.errors?.[0]?.msg || 'Failed to save product.';
      setProductFormError(msg);
    }
    setProductFormLoading(false);
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await axios.delete(`${API}/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeleteConfirm(null);
      await fetchData();
    } catch {
      alert('Failed to delete product.');
    }
  };

  const toggleProductStatus = async (p: Product) => {
    const next = p.status === 'active' ? 'draft' : 'active';
    try {
      await axios.put(`${API}/products/${p._id}`, { status: next }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchData();
    } catch { /* silent */ }
  };

  const updateInquiryStatus = async (id: string, status: string) => {
    try {
      await axios.put(`${API}/inquiries/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInquiries(prev => prev.map(inq => inq._id === id ? { ...inq, status } : inq));
      // Also update the selected inquiry if it's the same one
      setSelectedInquiry(prev => prev && prev._id === id ? { ...prev, status } : prev);
    } catch (e) {
      console.error('Failed to update inquiry status');
    }
  };

  const openInquiryDetail = (inq: Inquiry) => {
    setSelectedInquiry(inq);
    setInquiryReply('');
    setInquiryReplySuccess(false);
    setInquiryReplyError('');
    // Pre-fill a category-based email template
    setInquiryReply(getEmailTemplate(inq.type, inq.contactInfo.name, inq.subject));
  };

  const getEmailTemplate = (type: string, customerName: string, subject: string): string => {
    const greeting = `Dear ${customerName},\n\nThank you for reaching out to Vishwakarma Foundry Works.\n\n`;
    const footer = `\n\nIf you have any further questions, please don't hesitate to contact us.\n\nWarm regards,\nVishwakarma Foundry Works Team\nPhone: +91 7860686213, 9415139283\nEmail: info@vishwakarmafoundry.com`;

    const templates: Record<string, string> = {
      product: `${greeting}We have received your inquiry regarding "${subject}".\n\nOur product specialists have reviewed your requirements and we are pleased to provide you with the following information:\n\n[ADD PRODUCT DETAILS HERE]\n\nWe also offer customization options to meet your specific agricultural needs. Our products come with a comprehensive warranty and full after-sales support.${footer}`,
      technical: `${greeting}We have received your technical support request regarding "${subject}".\n\nOur technical team is reviewing your issue and we will provide you with a solution as soon as possible.\n\n[ADD TECHNICAL SUPPORT DETAILS HERE]\n\nFor urgent technical issues, you can also reach us directly on our helpline.${footer}`,
      warranty: `${greeting}We have received your warranty-related inquiry regarding "${subject}".\n\nWe would like to assure you that your warranty claim is being processed. Please keep the following information handy:\n\n- Purchase date and invoice number\n- Product serial number\n- Description of the issue\n\n[ADD WARRANTY DETAILS HERE]${footer}`,
      'factory-visit': `${greeting}Thank you for your interest in visiting the Vishwakarma Foundry Works factory!\n\nWe would be delighted to arrange a factory visit for you. Please find the details below:\n\nFactory Location: Kashmiria Chauraha NTPC Bypass Road Tanda, Ambedkar Nagar, Uttar Pradesh 224190\nVisit Hours: Monday–Saturday, 10:00 AM – 4:00 PM\n\n[CONFIRM DATE & TIME HERE]\n\nPlease bring a valid ID proof for entry.${footer}`,
      complaint: `${greeting}We sincerely apologize for the inconvenience caused and take your feedback very seriously.\n\nYour complaint regarding "${subject}" has been escalated to our quality team and we are investigating the matter on priority.\n\n[ADD RESOLUTION DETAILS HERE]\n\nWe are committed to resolving this for you within 48 hours.${footer}`,
      feedback: `${greeting}Thank you for taking the time to share your feedback with us.\n\nYour inputs are extremely valuable and help us continuously improve our products and services.\n\n[ACKNOWLEDGE FEEDBACK HERE]\n\nWe truly appreciate your support and look forward to serving you better.${footer}`,
      general: `${greeting}We have received your message regarding "${subject}".\n\n[ADD RESPONSE HERE]\n\nPlease feel free to reach out with any further questions.${footer}`,
      quote: `${greeting}Thank you for your interest in our products and for requesting a quote for "${subject}".\n\nOur team has reviewed your requirements and we are pleased to offer you the following quotation:\n\n[ADD QUOTATION DETAILS AND PRICING HERE]\n\nPlease let us know if you need any further clarifications or wish to proceed with the order.${footer}`,
    };

    return templates[type] || templates.general;
  };

  const sendInquiryReply = async () => {
    if (!selectedInquiry || !inquiryReply.trim()) return;
    setInquiryReplyLoading(true);
    setInquiryReplyError('');
    try {
      await axios.post(
        `${API}/inquiries/${selectedInquiry._id}/responses`,
        { message: inquiryReply.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setInquiryReplySuccess(true);
      // Auto-mark as in-progress if still pending
      if (selectedInquiry.status === 'pending') {
        await updateInquiryStatus(selectedInquiry._id, 'in-progress');
      }
      // Refresh the inquiry list
      await fetchData();
      // Update selected inquiry with the new response
      setSelectedInquiry(prev => prev ? {
        ...prev,
        status: prev.status === 'pending' ? 'in-progress' : prev.status,
        responses: [...(prev.responses || []), {
          _id: Date.now().toString(),
          message: inquiryReply.trim(),
          responderRole: 'admin',
          createdAt: new Date().toISOString()
        }]
      } : prev);
      setTimeout(() => setInquiryReplySuccess(false), 4000);
    } catch (e: any) {
      setInquiryReplyError(e?.response?.data?.message || 'Failed to send reply. Please try again.');
    }
    setInquiryReplyLoading(false);
  };

  // ── Filtered products ───────────────────────────────────────────────────────
  const filteredProducts = products.filter(p => {
    const matchSearch = !productSearch || p.name.toLowerCase().includes(productSearch.toLowerCase());
    const matchStatus = productStatusFilter === 'all' || p.status === productStatusFilter;
    return matchSearch && matchStatus;
  });

  // ── Filtered inquiries ──────────────────────────────────────────────────────
  const filteredInquiries = inquiries.filter(inq => {
    if (inq.type === 'quote') return false; // Exclude quotes from regular inquiries
    const matchSearch = !inquirySearch ||
      inq.contactInfo?.name?.toLowerCase().includes(inquirySearch.toLowerCase()) ||
      inq.contactInfo?.email?.toLowerCase().includes(inquirySearch.toLowerCase()) ||
      inq.subject?.toLowerCase().includes(inquirySearch.toLowerCase());
    const matchStatus = inquiryStatusFilter === 'all' || inq.status === inquiryStatusFilter;
    return matchSearch && matchStatus;
  });

  // ── Filtered quotes ─────────────────────────────────────────────────────────
  const filteredQuotes = inquiries.filter(inq => {
    if (inq.type !== 'quote') return false; // Only include quotes
    const matchSearch = !quoteSearch ||
      inq.contactInfo?.name?.toLowerCase().includes(quoteSearch.toLowerCase()) ||
      inq.contactInfo?.email?.toLowerCase().includes(quoteSearch.toLowerCase()) ||
      inq.subject?.toLowerCase().includes(quoteSearch.toLowerCase());
    const matchStatus = quoteStatusFilter === 'all' || inq.status === quoteStatusFilter;
    return matchSearch && matchStatus;
  });

  // ── Nav items ───────────────────────────────────────────────────────────────
  const navItems = [
    { id: 'dashboard' as Section, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inquiries' as Section, label: 'Inquiries', icon: MessageSquare },
    { id: 'quotes' as Section, label: 'Quotes', icon: FileText },
    { id: 'orders' as Section, label: 'Orders', icon: Package },
    { id: 'products' as Section, label: 'Products', icon: Factory },
    { id: 'brand-ratings' as Section, label: 'Brand Ratings', icon: Star },
    { id: 'product-ratings' as Section, label: 'Product Ratings', icon: Star },
    { id: 'users' as Section, label: 'Users', icon: Users },
    { id: 'settings' as Section, label: 'Settings', icon: Settings },
  ];

  // ── StatCard ────────────────────────────────────────────────────────────────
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

  // ── Inquiry Detail Modal ────────────────────────────────────────────────────
  const InquiryDetailModal = () => {
    if (!selectedInquiry) return null;
    const inq = selectedInquiry;

    const typeColors: Record<string, string> = {
      general: 'bg-blue-100 text-blue-700',
      product: 'bg-amber-100 text-amber-700',
      technical: 'bg-purple-100 text-purple-700',
      warranty: 'bg-orange-100 text-orange-700',
      'factory-visit': 'bg-green-100 text-green-700',
      complaint: 'bg-red-100 text-red-700',
      feedback: 'bg-cyan-100 text-cyan-700',
      quote: 'bg-pink-100 text-pink-700',
    };

    const priorityColors: Record<string, string> = {
      low: 'bg-gray-100 text-gray-600',
      medium: 'bg-yellow-100 text-yellow-700',
      high: 'bg-orange-100 text-orange-700',
      urgent: 'bg-red-100 text-red-700',
    };

    const templateOptions = [
      { value: 'product', label: '📦 Product Inquiry' },
      { value: 'technical', label: '🔧 Technical Support' },
      { value: 'warranty', label: '🛡️ Warranty' },
      { value: 'factory-visit', label: '🏭 Factory Visit' },
      { value: 'complaint', label: '⚠️ Complaint' },
      { value: 'feedback', label: '💬 Feedback' },
      { value: 'general', label: '📝 General' },
      { value: 'quote', label: '💵 Quote' },
    ];

    return (
      <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm overflow-y-auto py-6 px-4" onClick={(e) => e.target === e.currentTarget && setSelectedInquiry(null)}>
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl my-auto overflow-hidden">
          {/* Modal Header */}
          <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-8 py-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Inquiry Detail
              </h2>
              <p className="text-amber-100 text-xs mt-0.5">#{inq._id.slice(-8).toUpperCase()}</p>
            </div>
            <button onClick={() => setSelectedInquiry(null)} className="p-2 hover:bg-white/20 rounded-xl transition-colors text-white">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Status & Controls Row */}
            <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-gray-100">
              <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${statusColors[inq.status] || 'bg-gray-100 text-gray-600'}`}>
                ● {inq.status.replace('-', ' ').toUpperCase()}
              </span>
              <span className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize ${typeColors[inq.type] || 'bg-gray-100 text-gray-600'}`}>
                {inq.type.replace('-', ' ')}
              </span>
              {inq.priority && (
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize ${priorityColors[inq.priority] || 'bg-gray-100 text-gray-600'}`}>
                  {inq.priority} priority
                </span>
              )}
              <div className="ml-auto flex items-center gap-2">
                <label className="text-xs font-semibold text-gray-500">Change Status:</label>
                <select
                  value={inq.status}
                  onChange={(e) => updateInquiryStatus(inq._id, e.target.value)}
                  className="text-xs border border-amber-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 bg-amber-50 font-semibold"
                >
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left: Contact Info */}
              <div className="lg:col-span-1 space-y-4">
                <div className="bg-gray-50 rounded-2xl p-5 space-y-4">
                  <h3 className="text-xs font-black text-gray-500 uppercase tracking-wider">Contact Information</h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <UserIcon className="h-4 w-4 text-amber-600" />
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Name</div>
                        <div className="text-sm font-bold text-gray-900">{inq.contactInfo?.name}</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Mail className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Email</div>
                        <a href={`mailto:${inq.contactInfo?.email}`} className="text-sm font-bold text-blue-600 hover:underline break-all">{inq.contactInfo?.email}</a>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Phone className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Phone</div>
                        <a href={`tel:${inq.contactInfo?.phone}`} className="text-sm font-bold text-green-700">{inq.contactInfo?.phone}</a>
                      </div>
                    </div>
                    {inq.contactInfo?.company && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Factory className="h-4 w-4 text-purple-600" />
                        </div>
                        <div>
                          <div className="text-xs text-gray-400">Company</div>
                          <div className="text-sm font-bold text-gray-900">{inq.contactInfo.company}</div>
                        </div>
                      </div>
                    )}
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Calendar className="h-4 w-4 text-gray-500" />
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Received</div>
                        <div className="text-sm font-bold text-gray-700">{new Date(inq.createdAt).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
                  <h3 className="text-xs font-black text-amber-700 uppercase tracking-wider mb-3">Quick Actions</h3>
                  <div className="space-y-2">
                    <a
                      href={`mailto:${inq.contactInfo?.email}?subject=Re: ${encodeURIComponent(inq.subject)}`}
                      className="flex items-center gap-2 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-white px-3 py-2 rounded-lg border border-blue-200 hover:bg-blue-50 transition-colors"
                    >
                      <Mail className="h-3.5 w-3.5" /> Open in Mail Client
                    </a>
                    <a
                      href={`tel:${inq.contactInfo?.phone}`}
                      className="flex items-center gap-2 text-xs font-semibold text-green-600 hover:text-green-700 bg-white px-3 py-2 rounded-lg border border-green-200 hover:bg-green-50 transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call Customer
                    </a>
                  </div>
                </div>
              </div>

              {/* Right: Message + Reply */}
              <div className="lg:col-span-2 space-y-4">
                {/* Original Message */}
                <div className="bg-gray-50 rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Tag className="h-4 w-4 text-gray-400" />
                    <span className="text-xs font-black text-gray-500 uppercase tracking-wider">Subject</span>
                  </div>
                  <p className="text-base font-bold text-gray-900 mb-4">{inq.subject}</p>
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-4 w-4 text-gray-400" />
                    <span className="text-xs font-black text-gray-500 uppercase tracking-wider">Message</span>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-gray-200 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {inq.message}
                  </div>
                </div>

                {/* Response History */}
                {inq.responses && inq.responses.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-black text-gray-500 uppercase tracking-wider flex items-center gap-2">
                      <RefreshCw className="h-3.5 w-3.5" /> Response History ({inq.responses.length})
                    </h3>
                    {inq.responses.map((resp) => (
                      <div key={resp._id} className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full capitalize">{resp.responderRole}</span>
                          <span className="text-xs text-gray-400">{new Date(resp.createdAt).toLocaleString('en-IN')}</span>
                        </div>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{resp.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Email Reply Section */}
                <div className="bg-white rounded-2xl border-2 border-amber-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-black text-gray-800 flex items-center gap-2">
                      <Send className="h-4 w-4 text-amber-600" /> Reply to Customer
                    </h3>
                    {/* Template Selector */}
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-gray-500 font-semibold">Template:</label>
                      <select
                        onChange={(e) => setInquiryReply(getEmailTemplate(e.target.value, inq.contactInfo.name, inq.subject))}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 bg-gray-50"
                        defaultValue={inq.type}
                      >
                        {templateOptions.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                    <Mail className="h-3 w-3" /> Sending to: <span className="font-semibold text-gray-600">{inq.contactInfo?.email}</span>
                  </div>

                  <textarea
                    value={inquiryReply}
                    onChange={(e) => setInquiryReply(e.target.value)}
                    rows={10}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none font-mono leading-relaxed"
                    placeholder="Type your reply here..."
                  />

                  {inquiryReplyError && (
                    <div className="mt-3 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-2.5 text-xs font-semibold">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      {inquiryReplyError}
                    </div>
                  )}

                  {inquiryReplySuccess && (
                    <div className="mt-3 flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-2.5 text-xs font-semibold">
                      <CheckCircle className="h-4 w-4 flex-shrink-0" />
                      ✅ Reply sent successfully! Customer will receive an email notification.
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-4">
                    <p className="text-xs text-gray-400">This reply will be sent as an email to the customer and saved in the inquiry history.</p>
                    <button
                      onClick={sendInquiryReply}
                      disabled={inquiryReplyLoading || !inquiryReply.trim()}
                      className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl text-sm font-bold hover:from-amber-700 hover:to-orange-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-amber-200"
                    >
                      {inquiryReplyLoading ? (
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {inquiryReplyLoading ? 'Sending…' : 'Send Reply'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ── Product Form Modal ──────────────────────────────────────────────────────
  const ProductModal = () => (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm overflow-y-auto py-8 px-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100">
          <h2 className="text-xl font-black text-gray-900">
            {editingProduct ? '✏️ Edit Product' : '➕ Add New Product'}
          </h2>
          <button onClick={() => setShowProductModal(false)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleProductSubmit} className="px-8 py-6 space-y-6">
          {productFormError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {productFormError}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Product Name *</label>
              <input
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent"
                value={productForm.name}
                onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. VFW Half Dala Machine"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Category *</label>
              <select
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                value={productForm.category}
                onChange={e => setProductForm(p => ({ ...p, category: e.target.value }))}
              >
                <option value="grain-processor">Grain Processor</option>
                <option value="storage-tank">Storage Tank</option>
                <option value="threshing-machine">Threshing Machine</option>
                <option value="spare-parts">Spare Parts</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Subcategory</label>
              <select
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                value={productForm.subcategory}
                onChange={e => setProductForm(p => ({ ...p, subcategory: e.target.value }))}
              >
                <option value="">None</option>
                <option value="half-dala">Half Dala</option>
                <option value="balwan-bhoosi">Balwan Bhoosi</option>
                <option value="vfw-half-dala">VFW Half Dala</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Description *</label>
              <textarea
                rows={3}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
                value={productForm.description}
                onChange={e => setProductForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Detailed product description..."
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Short Description</label>
              <input
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                value={productForm.shortDescription}
                onChange={e => setProductForm(p => ({ ...p, shortDescription: e.target.value }))}
                placeholder="One-liner summary shown in listings"
              />
            </div>
          </div>

          {/* Pricing */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-100 pb-2">Pricing</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Base Price (₹) *</label>
                <input
                  type="number"
                  min={0}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  value={productForm.pricing.basePrice || ''}
                  onChange={e => setProductForm(p => ({ ...p, pricing: { ...p.pricing, basePrice: parseFloat(e.target.value) || 0 } }))}
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Discount Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  value={productForm.pricing.discountPrice || ''}
                  onChange={e => setProductForm(p => ({ ...p, pricing: { ...p.pricing, discountPrice: parseFloat(e.target.value) || undefined } }))}
                  placeholder="Optional"
                />
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-100 pb-2">Specifications</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { key: 'capacity', label: 'Capacity *', placeholder: 'e.g. 500 kg/hr' },
                { key: 'power', label: 'Power *', placeholder: 'e.g. 5 HP' },
                { key: 'size', label: 'Size *', placeholder: 'e.g. 4×2×3 ft' },
                { key: 'material', label: 'Material', placeholder: 'Heavy Iron & Steel' },
                { key: 'weight', label: 'Weight', placeholder: 'e.g. 120 kg' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">{label}</label>
                  <input
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    value={(productForm.specifications as any)[key] || ''}
                    onChange={e => setProductForm(p => ({ ...p, specifications: { ...p.specifications, [key]: e.target.value } }))}
                    placeholder={placeholder}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Images */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-100 pb-2">Product Images</h3>
            <div className="flex flex-wrap gap-3 mb-3">
              {productForm.images.map((img, i) => (
                <div key={i} className="relative group w-24 h-24">
                  <img src={img.url} alt={img.alt || 'Product'} className="w-24 h-24 object-cover rounded-xl border-2 border-gray-200" />
                  {img.isPrimary && (
                    <span className="absolute top-1 left-1 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">PRIMARY</span>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center gap-1">
                    {!img.isPrimary && (
                      <button type="button" onClick={() => setPrimaryImage(i)}
                        className="bg-amber-500 text-white text-xs px-2 py-1 rounded-lg font-semibold">
                        Set Primary
                      </button>
                    )}
                    <button type="button" onClick={() => removeImage(i)}
                      className="bg-red-500 text-white p-1 rounded-lg">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {/* Upload button */}
              <label className="w-24 h-24 border-2 border-dashed border-amber-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-amber-50 transition-colors">
                {imageUploading ? (
                  <div className="animate-spin h-6 w-6 border-2 border-amber-500 border-t-transparent rounded-full" />
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-amber-500 mb-1" />
                    <span className="text-[10px] text-amber-600 font-semibold">Upload</span>
                  </>
                )}
                <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
            <p className="text-xs text-gray-400">Upload up to 10 images. First image will be marked as primary. Max 5MB each.</p>
          </div>

          {/* Status & Flags */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 border-b border-gray-100 pb-2">Visibility & Status</h3>
            <div className="flex flex-wrap gap-4 items-center">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5">Status</label>
                <select
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  value={productForm.status}
                  onChange={e => setProductForm(p => ({ ...p, status: e.target.value as any }))}
                >
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="discontinued">Discontinued</option>
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <div
                  onClick={() => setProductForm(p => ({ ...p, featured: !p.featured }))}
                  className={`w-10 h-6 rounded-full transition-colors flex items-center px-0.5 ${productForm.featured ? 'bg-amber-500' : 'bg-gray-300'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${productForm.featured ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
                <span className="text-sm font-semibold text-gray-700">Featured</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <div
                  onClick={() => setProductForm(p => ({ ...p, popular: !p.popular }))}
                  className={`w-10 h-6 rounded-full transition-colors flex items-center px-0.5 ${productForm.popular ? 'bg-orange-500' : 'bg-gray-300'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${productForm.popular ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
                <span className="text-sm font-semibold text-gray-700">Popular</span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setShowProductModal(false)}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={productFormLoading || imageUploading}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl text-sm font-bold hover:from-amber-700 hover:to-orange-700 transition-all disabled:opacity-50"
            >
              {productFormLoading ? (
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 flex font-sans">
      {/* Inquiry Detail Modal */}
      {selectedInquiry && InquiryDetailModal()}

      {/* Product Modal */}
      {showProductModal && ProductModal()}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="h-8 w-8 text-red-500" />
            </div>
            <h3 className="text-xl font-black text-gray-900 mb-2">Delete Product?</h3>
            <p className="text-sm text-gray-500 mb-6">This will mark the product as discontinued. It won't be visible to customers.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={() => handleDeleteProduct(deleteConfirm)} className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gradient-to-b from-amber-900 via-amber-800 to-orange-900 text-white flex flex-col transition-all duration-300 shadow-2xl flex-shrink-0`}>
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
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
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

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-amber-500 border-t-transparent"></div>
            </div>
          ) : (
            <>
              {/* ── DASHBOARD ─────────────────────────────────────────────── */}
              {activeSection === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                    <StatCard title="Total Inquiries" value={stats.totalInquiries} icon={MessageSquare} color="bg-gradient-to-br from-blue-500 to-blue-600" subtitle="All time" />
                    <StatCard title="Pending" value={stats.pendingInquiries} icon={Clock} color="bg-gradient-to-br from-yellow-500 to-orange-500" subtitle="Awaiting response" />
                    <StatCard title="Resolved" value={stats.resolvedInquiries} icon={CheckCircle} color="bg-gradient-to-br from-green-500 to-emerald-600" subtitle="Completed" />
                    <StatCard title="Total Orders" value={stats.totalOrders} icon={Package} color="bg-gradient-to-br from-amber-700 to-orange-800" subtitle="All orders" />
                    <StatCard title="Products" value={stats.totalProducts} icon={Factory} color="bg-gradient-to-br from-purple-500 to-violet-600" subtitle="In catalogue" />
                    <StatCard title="Users" value={stats.totalUsers} icon={Users} color="bg-gradient-to-br from-cyan-500 to-teal-600" subtitle="Registered" />
                  </div>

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
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColors[inq.status] || 'bg-gray-100 text-gray-700'}`}>
                            {inq.status}
                          </span>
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

              {/* ── INQUIRIES ─────────────────────────────────────────────── */}
              {activeSection === 'inquiries' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <h2 className="text-lg font-black text-gray-900">All Inquiries ({filteredInquiries.length})</h2>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative">
                        <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search inquiries..."
                          className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 w-full sm:w-64"
                          value={inquirySearch}
                          onChange={(e) => setInquirySearch(e.target.value)}
                        />
                      </div>
                      <select
                        className="px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                        value={inquiryStatusFilter}
                        onChange={(e) => setInquiryStatusFilter(e.target.value)}
                      >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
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
                        {filteredInquiries.map(inq => (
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
                            <td className="px-4 py-4 text-xs text-gray-500">{new Date(inq.createdAt).toLocaleDateString('en-IN')}</td>
                            <td className="px-4 py-4">
                              <button
                                onClick={() => openInquiryDetail(inq)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-700 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 transition-colors shadow-sm"
                              >
                                <Eye className="h-3.5 w-3.5" /> View
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredInquiries.length === 0 && (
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

              {/* ── QUOTES ─────────────────────────────────────────────── */}
              {activeSection === 'quotes' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <h2 className="text-lg font-black text-gray-900">Quote Enquiries ({filteredQuotes.length})</h2>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative">
                        <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search quotes..."
                          className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 w-full sm:w-64"
                          value={quoteSearch}
                          onChange={(e) => setQuoteSearch(e.target.value)}
                        />
                      </div>
                      <select
                        className="px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                        value={quoteStatusFilter}
                        onChange={(e) => setQuoteStatusFilter(e.target.value)}
                      >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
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
                        {filteredQuotes.map(inq => (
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
                            <td className="px-4 py-4 text-xs text-gray-500">{new Date(inq.createdAt).toLocaleDateString('en-IN')}</td>
                            <td className="px-4 py-4">
                              <button
                                onClick={() => openInquiryDetail(inq)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-700 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 transition-colors shadow-sm"
                              >
                                <Eye className="h-3.5 w-3.5" /> View
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredQuotes.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-6 py-16 text-center text-gray-400">
                              <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
                              <p>No quote requests found</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── ORDERS ────────────────────────────────────────────────── */}
              {activeSection === 'orders' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-lg font-black text-gray-900">All Orders ({orders.length})</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-amber-50">
                        <tr>
                          {['Order #', 'Customer', 'Shipping Address', 'Items', 'Payment', 'Total', 'Status', 'Date'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-bold text-amber-800 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {orders.map(order => (
                          <tr key={order._id} className="hover:bg-gray-50">
                            <td className="px-4 py-4 font-mono text-sm font-bold text-gray-900">{order.orderNumber}</td>
                            <td className="px-4 py-4">
                              <div className="font-semibold text-sm text-gray-900">{order.shippingAddress?.name || '—'}</div>
                              <div className="text-xs text-gray-500">{order.shippingAddress?.phone || '—'}</div>
                              <div className="text-xs text-gray-400 capitalize">{order.paymentMethod?.replace(/-/g, ' ')}</div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-xs text-gray-700">{order.shippingAddress?.address?.street}, {order.shippingAddress?.address?.city}</div>
                              <div className="text-xs text-gray-500">{order.shippingAddress?.address?.state} — {order.shippingAddress?.address?.pincode}</div>
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-700">
                              {order.items?.reduce((acc, i) => acc + i.quantity, 0) || 0} item(s)
                            </td>
                            <td className="px-4 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${statusColors[order.paymentStatus] || 'bg-gray-100 text-gray-700'}`}>
                                {order.paymentStatus}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <div className="font-bold text-sm text-gray-900">₹{order.pricing?.total?.toLocaleString('en-IN')}</div>
                              {order.pricing?.tax > 0 && <div className="text-xs text-gray-400">+₹{order.pricing.tax.toLocaleString('en-IN')} tax</div>}
                            </td>
                            <td className="px-4 py-4">
                              <select
                                value={order.status}
                                onChange={e => updateOrderStatus(order._id, e.target.value)}
                                className={`text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 font-semibold ${statusColors[order.status] || 'bg-gray-100 text-gray-700'}`}
                              >
                                {['pending','confirmed','manufacturing','quality-check','ready','shipped','delivered','installed','completed','cancelled'].map(s => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-4 text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
                          </tr>
                        ))}
                        {orders.length === 0 && (
                          <tr>
                            <td colSpan={8} className="px-6 py-16 text-center text-gray-400">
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

              {/* ── PRODUCTS ──────────────────────────────────────────────── */}
              {activeSection === 'products' && (
                <div className="space-y-4">
                  {/* Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      {/* Search */}
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          className="pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white w-64"
                          placeholder="Search products..."
                          value={productSearch}
                          onChange={e => setProductSearch(e.target.value)}
                        />
                      </div>
                      {/* Status filter */}
                      <select
                        className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                        value={productStatusFilter}
                        onChange={e => setProductStatusFilter(e.target.value)}
                      >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="discontinued">Discontinued</option>
                      </select>
                      <span className="text-sm text-gray-500">{filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}</span>
                    </div>
                    <button
                      onClick={openAddProduct}
                      className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl text-sm font-bold hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg shadow-amber-200"
                    >
                      <Plus className="h-4 w-4" />
                      Add Product
                    </button>
                  </div>

                  {/* Product Table */}
                  <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-amber-50">
                          <tr>
                            {['Product', 'Category', 'Price', 'Status', 'Flags', 'Created', 'Actions'].map(h => (
                              <th key={h} className="px-4 py-3 text-left text-xs font-bold text-amber-800 uppercase tracking-wider">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {filteredProducts.map(p => (
                            <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                              {/* Product */}
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-3">
                                  {p.images?.[0]?.url ? (
                                    <img src={p.images[0].url} alt={p.name} className="w-12 h-12 object-cover rounded-xl border border-gray-100 flex-shrink-0" />
                                  ) : (
                                    <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                      <ImageIcon className="h-5 w-5 text-amber-400" />
                                    </div>
                                  )}
                                  <div>
                                    <div className="font-bold text-sm text-gray-900 max-w-[200px] truncate">{p.name}</div>
                                    <div className="text-xs text-gray-400 font-mono">{p.slug}</div>
                                  </div>
                                </div>
                              </td>
                              {/* Category */}
                              <td className="px-4 py-4">
                                <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-semibold capitalize">
                                  {p.category?.replace(/-/g, ' ')}
                                </span>
                                {p.subcategory && (
                                  <div className="text-xs text-gray-400 mt-1 capitalize">{p.subcategory.replace(/-/g, ' ')}</div>
                                )}
                              </td>
                              {/* Price */}
                              <td className="px-4 py-4">
                                <div className="font-bold text-sm text-gray-900">₹{p.pricing?.basePrice?.toLocaleString('en-IN')}</div>
                                {p.pricing?.discountPrice && (
                                  <div className="text-xs text-green-600 font-semibold">₹{p.pricing.discountPrice.toLocaleString('en-IN')} (disc.)</div>
                                )}
                              </td>
                              {/* Status */}
                              <td className="px-4 py-4">
                                <button
                                  onClick={() => toggleProductStatus(p)}
                                  title="Click to toggle active/draft"
                                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${statusColors[p.status] || 'bg-gray-100 text-gray-700'}`}
                                >
                                  {p.status}
                                </button>
                              </td>
                              {/* Flags */}
                              <td className="px-4 py-4">
                                <div className="flex gap-1.5 flex-wrap">
                                  {p.featured && <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold">⭐ Featured</span>}
                                  {p.popular && <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold">🔥 Popular</span>}
                                  {!p.featured && !p.popular && <span className="text-xs text-gray-300">—</span>}
                                </div>
                              </td>
                              {/* Date */}
                              <td className="px-4 py-4 text-xs text-gray-500">
                                {new Date(p.createdAt).toLocaleDateString('en-IN')}
                              </td>
                              {/* Actions */}
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => openEditProduct(p)}
                                    className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                                    title="Edit"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => setDeleteConfirm(p._id)}
                                    className="p-2 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg transition-colors"
                                    title="Delete"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredProducts.length === 0 && (
                            <tr>
                              <td colSpan={7} className="px-6 py-20 text-center text-gray-400">
                                <Factory className="h-14 w-14 mx-auto mb-4 opacity-30" />
                                <p className="font-semibold text-gray-500 mb-1">No products found</p>
                                <p className="text-sm">
                                  {productSearch || productStatusFilter !== 'all'
                                    ? 'Try adjusting your search or filter.'
                                    : 'Click "Add Product" to create your first product.'}
                                </p>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── BRAND RATINGS ────────────────────────────────────────── */}
              {activeSection === 'brand-ratings' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-lg font-black text-gray-900">Brand Feedback ({reviews.filter(r => r.type === 'brand').length})</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-amber-50">
                        <tr>
                          {['User', 'Rating', 'Comment', 'Date', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-bold text-amber-800 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {reviews.filter(r => r.type === 'brand').map(rev => (
                          <tr key={rev._id} className="hover:bg-gray-50">
                            <td className="px-4 py-4">
                              <div className="font-semibold text-sm text-gray-900">{rev.user?.name || rev.guestInfo?.name}</div>
                              <div className="text-xs text-gray-500">{rev.user?.email || rev.guestInfo?.email || 'No email'}</div>
                              <div className="text-xs text-gray-400">{rev.user?.phone || rev.guestInfo?.phone}</div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex text-amber-500">
                                {[1, 2, 3, 4, 5].map(s => (
                                  <Star key={s} className={`h-4 w-4 ${s <= rev.rating ? 'fill-current' : 'text-gray-200'}`} />
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-700 max-w-xs truncate">{rev.comment}</td>
                            <td className="px-4 py-4 text-xs text-gray-500">{new Date(rev.createdAt).toLocaleDateString('en-IN')}</td>
                            <td className="px-4 py-4">
                              <button
                                onClick={() => deleteReview(rev._id)}
                                className="p-2 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {reviews.filter(r => r.type === 'brand').length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-6 py-16 text-center text-gray-400">
                              <Star className="h-10 w-10 mx-auto mb-3 opacity-40" />
                              <p>No brand reviews found</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── PRODUCT RATINGS ─────────────────────────────────────── */}
              {activeSection === 'product-ratings' && (
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-lg font-black text-gray-900">Product Feedback ({reviews.filter(r => r.type === 'product').length})</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-amber-50">
                        <tr>
                          {['Product', 'User', 'Rating', 'Comment', 'Date', 'Actions'].map(h => (
                            <th key={h} className="px-4 py-3 text-left text-xs font-bold text-amber-800 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {reviews.filter(r => r.type === 'product').map(rev => (
                          <tr key={rev._id} className="hover:bg-gray-50">
                            <td className="px-4 py-4 font-bold text-sm text-amber-700 max-w-[150px] truncate">{rev.productName}</td>
                            <td className="px-4 py-4">
                              <div className="font-semibold text-sm text-gray-900">{rev.user?.name || rev.guestInfo?.name}</div>
                              <div className="text-xs text-gray-500">{rev.user?.email || rev.guestInfo?.email || 'No email'}</div>
                              <div className="text-xs text-gray-400">{rev.user?.phone || rev.guestInfo?.phone}</div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex text-amber-500">
                                {[1, 2, 3, 4, 5].map(s => (
                                  <Star key={s} className={`h-4 w-4 ${s <= rev.rating ? 'fill-current' : 'text-gray-200'}`} />
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-700 max-w-xs truncate">{rev.comment}</td>
                            <td className="px-4 py-4 text-xs text-gray-500">{new Date(rev.createdAt).toLocaleDateString('en-IN')}</td>
                            <td className="px-4 py-4">
                              <button
                                onClick={() => deleteReview(rev._id)}
                                className="p-2 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {reviews.filter(r => r.type === 'product').length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-6 py-16 text-center text-gray-400">
                              <Star className="h-10 w-10 mx-auto mb-3 opacity-40" />
                              <p>No product reviews found</p>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── USERS ─────────────────────────────────────────────────── */}
              {activeSection === 'users' && (() => {
                const filteredUsers = users.filter(u => {
                  const matchSearch = !userSearch ||
                    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                    u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                    (u.phone || '').includes(userSearch) ||
                    (u.company || '').toLowerCase().includes(userSearch.toLowerCase());
                  const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;
                  return matchSearch && matchRole;
                });
                return (
                  <div className="space-y-4">
                    {/* Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            className="pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white w-64"
                            placeholder="Search users..."
                            value={userSearch}
                            onChange={e => setUserSearch(e.target.value)}
                          />
                        </div>
                        <select
                          className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white"
                          value={userRoleFilter}
                          onChange={e => setUserRoleFilter(e.target.value)}
                        >
                          <option value="all">All Roles</option>
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                        </select>
                        <span className="text-sm text-gray-500">{filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}</span>
                      </div>
                    </div>

                    {/* Users Table */}
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-amber-50">
                            <tr>
                              {['User', 'Contact', 'Company / Type', 'Role', 'Status', 'Verified', 'Joined', 'Actions'].map(h => (
                                <th key={h} className="px-4 py-3 text-left text-xs font-bold text-amber-800 uppercase tracking-wider">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {filteredUsers.map(u => (
                              <tr key={u._id} className="hover:bg-gray-50 transition-colors">
                                {/* Name + Avatar */}
                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center font-black text-white text-sm flex-shrink-0">
                                      {u.name?.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <div className="font-bold text-sm text-gray-900">{u.name}</div>
                                      <div className="text-xs text-gray-400 font-mono">{u._id.slice(-6)}</div>
                                    </div>
                                  </div>
                                </td>
                                {/* Contact */}
                                <td className="px-4 py-4">
                                  <div className="text-sm text-gray-700">{u.email}</div>
                                  <div className="text-xs text-gray-500">{u.phone}</div>
                                </td>
                                {/* Company / Type */}
                                <td className="px-4 py-4">
                                  <div className="text-sm text-gray-700">{u.company || '—'}</div>
                                  <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-lg text-xs font-semibold capitalize">{u.businessType?.replace(/-/g, ' ')}</span>
                                </td>
                                {/* Role */}
                                <td className="px-4 py-4">
                                  <select
                                    value={u.role}
                                    onChange={e => updateUserRole(u._id, e.target.value)}
                                    disabled={u._id === (user as any)?._id || u.email === user?.email}
                                    className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    <option value="user">User</option>
                                    <option value="manager">Manager</option>
                                    <option value="admin">Admin</option>
                                  </select>
                                </td>
                                {/* Active Status */}
                                <td className="px-4 py-4">
                                  <button
                                    onClick={() => toggleUserActive(u)}
                                    disabled={u._id === (user as any)?._id || u.email === user?.email}
                                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                      u.isActive ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'
                                    }`}
                                  >
                                    {u.isActive ? '● Active' : '● Inactive'}
                                  </button>
                                </td>
                                {/* Email Verified */}
                                <td className="px-4 py-4">
                                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                    u.emailVerified ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                  }`}>
                                    {u.emailVerified ? '✓ Verified' : '⚠ Unverified'}
                                  </span>
                                </td>
                                {/* Joined */}
                                <td className="px-4 py-4 text-xs text-gray-500">
                                  {new Date(u.createdAt).toLocaleDateString('en-IN')}
                                  {u.lastLogin && (
                                    <div className="text-gray-400">Last: {new Date(u.lastLogin).toLocaleDateString('en-IN')}</div>
                                  )}
                                </td>
                                {/* Actions */}
                                <td className="px-4 py-4">
                                  <button
                                    onClick={() => toggleUserActive(u)}
                                    disabled={u._id === (user as any)?._id || u.email === user?.email}
                                    title={u.isActive ? 'Deactivate' : 'Activate'}
                                    className={`p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                      u.isActive
                                        ? 'bg-red-50 text-red-500 hover:bg-red-100'
                                        : 'bg-green-50 text-green-600 hover:bg-green-100'
                                    }`}
                                  >
                                    {u.isActive ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {filteredUsers.length === 0 && (
                              <tr>
                                <td colSpan={8} className="px-6 py-20 text-center text-gray-400">
                                  <Users className="h-14 w-14 mx-auto mb-4 opacity-30" />
                                  <p className="font-semibold text-gray-500 mb-1">No users found</p>
                                  <p className="text-sm">{userSearch || userRoleFilter !== 'all' ? 'Try adjusting the search or filter.' : 'No registered users yet.'}</p>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ── SETTINGS ──────────────────────────────────────────────── */}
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
