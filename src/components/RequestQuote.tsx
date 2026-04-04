import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, CheckCircle, ArrowRight, Wrench, Factory, Truck, Shield, ArrowLeft, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { useLanguage } from '../contexts/LanguageContext';
import { getTranslations } from '../translations';

export default function RequestQuote() {
  const { language } = useLanguage();
  const t = getTranslations(language);
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialProduct = queryParams.get('product') || '';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    product: initialProduct,
    quantity: '',
    message: '',
    urgency: 'standard'
  });

  const products = [
    'Half Dala Machine',
    'Bhoosi Tank Model', 
    'Balwan Tank Model',
    'Balwan Half Dala',
    'Bran Expert',
    'Custom Manufacturing',
    'Spare Parts',
    'Technical Support'
  ];

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Map urgency to priority
      const priorityMap: Record<string, string> = {
        standard: 'medium',
        urgent: 'high',
        express: 'urgent'
      };

      const payload = {
        type: 'quote',
        subject: `Quote Request for ${formData.product || 'General Product'}`,
        message: `Product: ${formData.product}\nQuantity: ${formData.quantity}\nUrgency: ${formData.urgency}\n\nAdditional Requirements:\n${formData.message}`,
        priority: priorityMap[formData.urgency] || 'medium',
        contactInfo: {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          company: formData.company
        }
      };

      const response = await axios.post('http://localhost:5000/api/inquiries', payload);
      
      if (response.data.success) {
        setIsSubmitted(true);
        setFormData({
          name: '',
          email: '',
          phone: '',
          company: '',
          product: '',
          quantity: '',
          message: '',
          urgency: 'standard'
        });
        setTimeout(() => setIsSubmitted(false), 5000);
      } else {
        setError(response.data.message || t.errorMessage);
      }
    } catch (err: any) {
      const apiErrors = err.response?.data?.errors;
      if (apiErrors && apiErrors.length > 0) {
        setError(apiErrors[0].msg);
      } else {
        setError(err.response?.data?.message || t.networkError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50">
      {/* Header Section */}
          <div className="bg-gradient-to-r from-amber-900 via-orange-800 to-red-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-16">
          {/* Back Button */}
          <div className="mb-6">
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 text-amber-200 hover:text-white transition-colors duration-200 font-medium"
            >
              <ArrowLeft className="h-5 w-5" />
              {t.home}
            </Link>
          </div>
          
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">{t.quotePageTitle}</h1>
            <p className="text-xl text-amber-100 max-w-3xl mx-auto">
              {t.quotePageSubtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          
          {/* Quote Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">{t.quoteFormTitle}</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t.fullName} *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Enter your full name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t.emailAddress} *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="your@email.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t.phoneNumber} *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t.companyNameLabel}
                    </label>
                    <input
                      type="text"
                      name="company"
                      value={formData.company}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder="Your company name"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t.productInterestedLabel}
                    </label>
                    <select
                      name="product"
                      required
                      value={formData.product}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    >
                      <option value="">{t.whatsappProductSelectPlaceholder}</option>
                      {Array.from(new Set([...products, initialProduct])).filter(Boolean).map(product => (
                        <option key={product} value={product}>{product}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {t.quantityLabel}
                    </label>
                    <input
                      type="text"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      placeholder={t.quantityPlaceholder}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t.urgencyLabel}
                  </label>
                  <select
                    name="urgency"
                    value={formData.urgency}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  >
                    <option value="standard">{t.urgencyStandard}</option>
                    <option value="urgent">{t.urgencyUrgent}</option>
                    <option value="express">{t.urgencyExpress}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t.additionalRequirementsLabel}
                  </label>
                  <textarea
                    name="message"
                    rows={4}
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    placeholder={t.additionalRequirementsPlaceholder}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-amber-600 to-orange-600 text-white py-4 rounded-lg font-semibold hover:from-amber-700 hover:to-orange-700 transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>{t.sending || 'Sending...'}</span>
                    </>
                  ) : (
                    <>
                      {t.submitQuoteButton}
                      <ArrowRight className="h-5 w-5" />
                    </>
                  )}
                </button>
              </form>

              {/* Error Message */}
              {error && (
                <div className="mt-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
                  <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                  <span>{error.includes('Network') ? t.networkError : error}</span>
                </div>
              )}

              {/* Success Message */}
              {isSubmitted && (
                <div className="mt-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                  <span>Thank you! Your quote request has been sent successfully. We will contact you shortly.</span>
                </div>
              )}
            </div>
          </div>

          {/* Information Sidebar */}
          <div className="space-y-8">
            {/* Why Choose Us */}
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">{t.whyChooseVishwakarmaTitle}</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.whyPremiumQualityTitle}</h4>
                    <p className="text-sm text-gray-600">{t.whyPremiumQualityDesc}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.whyCompetitivePricingTitle}</h4>
                    <p className="text-sm text-gray-600">{t.whyCompetitivePricingDesc}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.whyExpertSupportTitle}</h4>
                    <p className="text-sm text-gray-600">{t.whyExpertSupportDesc}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.whyFastDeliveryTitle}</h4>
                    <p className="text-sm text-gray-600">{t.whyFastDeliveryDesc}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Product Information */}
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">{t.productSpecsTitle}</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Wrench className="h-5 w-5 text-amber-600" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.productSpecsMaterialTitle}</h4>
                    <p className="text-sm text-gray-600">{t.productSpecsMaterialDesc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Factory className="h-5 w-5 text-amber-600" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.productSpecsCapacityTitle}</h4>
                    <p className="text-sm text-gray-600">1 Ton/Hour processing</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Truck className="h-5 w-5 text-amber-600" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.productSpecsPowerOptionsTitle}</h4>
                    <p className="text-sm text-gray-600">39 HP Tractor / 30 HP Electric</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-amber-600" />
                  <div>
                    <h4 className="font-semibold text-gray-900">{t.productSpecsWarrantyTitle}</h4>
                    <p className="text-sm text-gray-600">1 year manufacturer warranty</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-2xl shadow-xl p-6">
              <h3 className="text-xl font-bold mb-4">{t.needHelpTitle}</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5" />
                  <div>
                    <p className="font-semibold">{t.callUs}</p>
                    <p className="text-sm">+91 7860686213</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5" />
                  <div>
                    <p className="font-semibold">{t.contactEmailLabel}</p>
                    <p className="text-sm">info@vishwakarmafoundry.com</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5" />
                  <div>
                    <p className="font-semibold">{t.responseTimeHeading}</p>
                    <p className="text-sm">{t.responseTime24h}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
