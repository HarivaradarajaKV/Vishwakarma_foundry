import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, CheckCircle, Users, Info, AlertCircle, Zap 
} from 'lucide-react';
import ProductReviews from './ProductReviews';
import Header from './Header';
import Footer from './Footer';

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
  pricing: { basePrice: number; discountPrice?: number; currency: string };
  specifications: { capacity: string; power: string; size: string; material?: string; weight?: string };
  images: ProductImage[];
  status: string;
  features?: { title: string; description: string; icon?: string }[];
  benefits?: { title: string; description: string }[];
}

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`http://localhost:5000/api/products/${slug}`);
        if (res.data.success) {
          setProduct(res.data.product);
        } else {
          setError('Product not found');
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load product details');
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff7e6]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-600"></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fff7e6] p-4 text-center">
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Oops!</h1>
        <p className="text-gray-600 mb-6">{error || 'Product not found'}</p>
        <Link to="/" className="bg-amber-600 text-white px-6 py-2 rounded-xl font-semibold shadow-lg hover:bg-amber-700 transition-all">
          Go Back Home
        </Link>
      </div>
    );
  }

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % product.images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length);
  };

  const specifications = [
    { label: "Processing Capacity", value: product.specifications.capacity },
    { label: "Power Requirement", value: product.specifications.power },
    { label: "Available Sizes", value: product.specifications.size },
    { label: "Material", value: product.specifications.material || "Heavy Iron & Steel" },
    { label: "Category", value: product.category.replace('-', ' ').toUpperCase() },
  ];

  return (
    <div className="min-h-screen bg-[#fff7e6]">
      <Header />
      <div className="pt-48 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-8">
            <button 
              onClick={() => window.history.back()}
              className="flex items-center space-x-2 text-neutral-600 hover:text-amber-600 transition-colors duration-200"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="font-medium">Back to Products</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Product Images */}
            <div className="space-y-4">
              <div className="relative rounded-3xl overflow-hidden shadow-premium bg-white border border-amber-100">
                <img 
                  src={product.images[currentImageIndex]?.url} 
                  alt={product.name}
                  className="w-full h-[500px] object-contain p-4"
                />
                
                {product.images.length > 1 && (
                  <>
                    <button 
                      onClick={prevImage}
                      className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm p-3 rounded-full hover:bg-white transition-all duration-300 hover:scale-110 shadow-premium"
                    >
                      <ArrowLeft className="h-6 w-6 text-neutral-600" />
                    </button>
                    <button 
                      onClick={nextImage}
                      className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm p-3 rounded-full hover:bg-white transition-all duration-300 hover:scale-110 shadow-premium"
                    >
                      <ArrowLeft className="h-6 w-6 text-neutral-600 rotate-180" />
                    </button>
                  </>
                )}
                
                {/* Image Indicators */}
                {product.images.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
                    {product.images.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${
                          index === currentImageIndex 
                            ? 'bg-amber-600 w-8' 
                            : 'bg-amber-200 hover:bg-amber-300'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
              
              {/* Thumbnail Gallery */}
              {product.images.length > 1 && (
                <div className="grid grid-cols-5 gap-2">
                  {product.images.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`rounded-xl overflow-hidden border-2 transition-all duration-300 bg-white ${
                        index === currentImageIndex 
                          ? 'border-amber-600 shadow-lg scale-105' 
                          : 'border-transparent hover:border-amber-200'
                      }`}
                    >
                      <img 
                        src={image.url} 
                        alt={`${product.name} ${index + 1}`}
                        className="w-full h-20 object-contain p-1"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Information */}
            <div className="space-y-8">
              <div>
                <div className="flex items-center space-x-3 mb-4">
                  <span className="bg-gradient-to-r from-amber-600 to-orange-600 text-white px-4 py-2 rounded-xl text-sm font-semibold capitalize">
                    {product.category.replace('-', ' ')}
                  </span>
                </div>
                <h1 className="text-4xl font-black text-neutral-900 mb-4">{product.name}</h1>
                <p className="text-lg text-neutral-600 leading-relaxed font-medium">
                  {product.shortDescription || product.description.slice(0, 200) + '...'}
                </p>
              </div>

              {/* Pricing Section */}
              <div className="bg-white rounded-2xl p-6 shadow-premium border border-amber-100 flex items-center justify-between">
                <div>
                   <p className="text-sm font-bold text-gray-500 uppercase">Estimated Price</p>
                   <div className="flex items-baseline gap-2">
                     <span className="text-3xl font-black text-amber-600">₹{product.pricing.basePrice.toLocaleString('en-IN')}</span>
                     {product.pricing.discountPrice && (
                       <span className="text-lg text-gray-400 line-through">₹{product.pricing.discountPrice.toLocaleString('en-IN')}</span>
                     )}
                   </div>
                </div>
                <Link 
                  to={`/request-quote?product=${encodeURIComponent(product.name)}`}
                  className="bg-amber-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-amber-700 transition-all transform hover:scale-105"
                >
                  Request Official Quote
                </Link>
              </div>

              {/* Key Specifications */}
              <div className="bg-white rounded-2xl p-6 shadow-premium border border-amber-100">
                <h3 className="text-xl font-bold text-neutral-900 mb-4 flex items-center gap-2">
                  <Info className="h-5 w-5 text-amber-600" />
                  Technical Specifications
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  {specifications.map((spec, index) => (
                    <div key={index} className="flex justify-between py-2 border-b border-amber-50 last:border-0">
                      <span className="text-neutral-500 font-semibold">{spec.label}</span>
                      <span className="font-bold text-neutral-900">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-4">
                <h3 className="text-2xl font-bold text-neutral-900 flex items-center">
                  <span className="text-2xl mr-2">📄</span>
                  Description
                </h3>
                <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-6 border border-amber-100/50 text-neutral-700 leading-relaxed whitespace-pre-wrap">
                  {product.description}
                </div>
              </div>

              {/* Static Features (since the current form doesn't handle them fully dynamic yet) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start space-x-3 bg-white p-4 rounded-xl shadow-premium border border-amber-100">
                    <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0" />
                    <div>
                      <h4 className="font-bold text-neutral-900">Heavy Duty Build</h4>
                      <p className="text-sm text-neutral-600 mt-1">Constructed with premium heavy iron for maximum durability.</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 bg-white p-4 rounded-xl shadow-premium border border-amber-100">
                    <Zap className="h-6 w-6 text-amber-600 flex-shrink-0" />
                    <div>
                      <h4 className="font-bold text-neutral-900">High Efficiency</h4>
                      <p className="text-sm text-neutral-600 mt-1">Optimized for maximum output with minimal power consumption.</p>
                    </div>
                  </div>
              </div>

              {/* Warranty Section */}
              <div className="bg-gradient-to-r from-amber-600 to-orange-600 rounded-2xl p-6 text-white shadow-xl">
                 <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                   <Users className="h-6 w-6" />
                   Farmer Support & Warranty
                 </h3>
                 <p className="text-amber-50 mb-4 font-medium italic">"Quality that stands the test of seasons."</p>
                 <ul className="space-y-2 text-sm font-semibold">
                   <li className="flex items-center gap-2">✅ 1 Year Warranty on Main Structure</li>
                   <li className="flex items-center gap-2">✅ Lifetime Technical Support</li>
                   <li className="flex items-center gap-2">✅ Original Spare Parts Availability</li>
                 </ul>
              </div>
            </div>
          </div>
          
          <div className="mt-20">
            <ProductReviews productName={product.name} />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
