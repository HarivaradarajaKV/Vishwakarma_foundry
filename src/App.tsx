import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Properties from './components/Properties';
import InteractiveHoverSection from './components/InteractiveHoverSection';
import ExperienceInnovation from './components/ExperienceInnovation';
import Contact from './components/Contact';
import Footer from './components/Footer';
import RequestQuote from './components/RequestQuote';
import WhatsAppInquiry from './components/WhatsAppInquiry';
import ProductDetail from './components/ProductDetail';
import PrivacyPolicy from './components/PrivacyPolicy';
import TermsConditions from './components/TermsConditions';
import WarrantyPolicy from './components/WarrantyPolicy';
import AdminDashboard from './components/AdminDashboard';
import BrandFeedback from './components/BrandFeedback';
import BrandRatingsSection from './components/BrandRatingsSection';
import { AuthProvider, useAuth } from './contexts/AuthContext';

function HomePage() {
  return (
    <div className="min-h-screen bg-[#fff7e6] pt-48">

      <Header />
      <main className="relative z-10">
        <Hero />
        <About />
        <Properties />
        <InteractiveHoverSection />
        <Contact />
        <BrandRatingsSection />
      </main>
      <Footer />
    </div>
  );
}

// Redirects admin users from / to /admin automatically
function HomeOrAdminRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null; // wait for auth to restore from localStorage
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;
  return <HomePage />;
}

// Protects /admin — redirects non-admins to /
function ProtectedAdminRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null; // wait for auth to restore from localStorage
  if (!user || user.role !== 'admin') return <Navigate to="/" replace />;
  return <AdminDashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HomeOrAdminRedirect />} />
        <Route path="/request-quote" element={<RequestQuote />} />
        <Route path="/whatsapp-inquiry" element={<WhatsAppInquiry />} />
        <Route path="/product/:slug" element={<ProductDetail />} />
        {/* Legacy redirects/cleanup */}
        <Route path="/half-dala-detail" element={<Navigate to="/" replace />} />
        <Route path="/balwan-bhoosi-detail" element={<Navigate to="/" replace />} />
        <Route path="/vfw-half-dala-detail" element={<Navigate to="/" replace />} />
        <Route path="/experience-innovation" element={<ExperienceInnovation />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-conditions" element={<TermsConditions />} />
        <Route path="/warranty-policy" element={<WarrantyPolicy />} />
        <Route path="/feedback" element={<BrandFeedback />} />
        <Route path="/admin" element={<ProtectedAdminRoute />} />
      </Routes>
    </AuthProvider>
  );
}

