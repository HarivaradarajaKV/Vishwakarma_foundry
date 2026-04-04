import { useState, useEffect } from 'react';
import axios from 'axios';
import { Wrench, Zap, Gauge, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { getTranslations } from '../translations';

export default function Properties() {
  const { language } = useLanguage();
  const t = getTranslations(language);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentImageIndices, setCurrentImageIndices] = useState<{ [key: string]: number }>({});
  
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/products');
        if (res.data.success) {
          setProducts(res.data.products);
          // Initialize image indices
          const indices: { [key: string]: number } = {};
          res.data.products.forEach((p: any) => {
            indices[p._id] = 0;
          });
          setCurrentImageIndices(indices);
        }
      } catch (err) {
        console.error('Failed to fetch products', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const nextImage = (productId: string, imageCount: number) => {
    setCurrentImageIndices(prev => ({
      ...prev,
      [productId]: (prev[productId] + 1) % imageCount
    }));
  };

  const prevImage = (productId: string, imageCount: number) => {
    setCurrentImageIndices(prev => ({
      ...prev,
      [productId]: (prev[productId] - 1 + imageCount) % imageCount
    }));
  };

  const setCurrentImageIndex = (productId: string, index: number) => {
    setCurrentImageIndices(prev => ({
      ...prev,
      [productId]: index
    }));
  };

  const featuredProducts = products.filter(p => p.status === 'active');

  if (loading) {
    return (
      <div className="py-24 text-center bg-[#fff7e6]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-600 mx-auto"></div>
        <p className="mt-4 text-neutral-600 font-bold tracking-wide">Loading our latest machinery...</p>
      </div>
    );
  }

  return (
    <section id="products" className="pt-4 pb-24 md:pt-6 md:pb-32 bg-gradient-to-br from-white via-amber-50/20 to-orange-50/20">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-amber-600 font-black uppercase tracking-widest mb-4">Precision Engineering</p>
          <h2 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-neutral-900 via-amber-800 to-orange-800 bg-clip-text text-transparent mb-8">{t.ourProducts}</h2>
          <p className="text-xl md:text-2xl text-neutral-600 max-w-4xl mx-auto leading-relaxed font-medium">
            {t.productsDesc}
          </p>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {featuredProducts.map((product, index) => {
            const productImages = product.images || [];
            const currentImageIndex = currentImageIndices[product._id] || 0;
            const hasImages = productImages.length > 0;

            return (
              <div key={product._id} className="bg-white rounded-3xl shadow-premium overflow-hidden hover:shadow-premium-lg transition-all duration-300 group border border-amber-100 hover:border-amber-300 hover:scale-[1.02]" style={{animationDelay: `${index * 150}ms`}}>
                <div className="relative aspect-video">
                  {hasImages ? (
                    <img 
                      src={productImages[currentImageIndex]?.url} 
                      alt={product.name}
                      className="w-full h-full object-contain bg-neutral-50 p-4 group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-100 flex items-center justify-center">
                      <p className="text-neutral-400 font-bold italic">No Image Available</p>
                    </div>
                  )}
                  
                  {/* Image Navigation Buttons */}
                  {productImages.length > 1 && (
                    <>
                      <button 
                        onClick={(e) => { e.preventDefault(); prevImage(product._id, productImages.length); }}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm p-2 rounded-full hover:bg-white transition-all duration-300 hover:scale-110 shadow-premium"
                      >
                        <ChevronLeft className="h-5 w-5 text-amber-800" />
                      </button>
                      <button 
                        onClick={(e) => { e.preventDefault(); nextImage(product._id, productImages.length); }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm p-2 rounded-full hover:bg-white transition-all duration-300 hover:scale-110 shadow-premium"
                      >
                        <ChevronRight className="h-5 w-5 text-amber-800" />
                      </button>
                    </>
                  )}
                  
                  {/* Image Indicators */}
                  {productImages.length > 1 && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex space-x-1.5">
                      {productImages.map((_: any, idx: number) => (
                        <button
                          key={idx}
                          onClick={(e) => { e.preventDefault(); setCurrentImageIndex(product._id, idx); }}
                          className={`w-2 h-2 rounded-full transition-all duration-300 ${
                            idx === currentImageIndex 
                              ? 'bg-amber-600 w-5' 
                              : 'bg-amber-200/80 hover:bg-amber-400'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="absolute top-4 left-4">
                    <span className="bg-gradient-to-r from-amber-600 to-orange-600 text-white px-4 py-1.5 rounded-xl text-xs font-black shadow-premium uppercase tracking-wider">
                      {product.category.replace('-', ' ')}
                    </span>
                  </div>
                </div>

                <div className="p-8">
                  <h3 className="text-xl font-black text-neutral-900 mb-3 truncate group-hover:text-amber-600 transition-colors">{product.name}</h3>
                  <p className="text-sm text-neutral-600 mb-6 line-clamp-2 min-h-[40px] leading-relaxed">
                    {product.shortDescription || product.description}
                  </p>
                  
                  <div className="flex items-center justify-between mb-6 border-b border-amber-50 pb-4">
                    <div className="text-sm font-bold text-neutral-400 uppercase tracking-tighter">Capacity</div>
                    <div className="text-lg font-black text-amber-600">
                      {product.specifications?.capacity || 'Custom'}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-neutral-600 mb-8 gap-4">
                    <div className="flex flex-col items-center flex-1 bg-amber-50/50 p-2 rounded-xl">
                      <Wrench className="h-4 w-4 mb-1 text-amber-700" />
                      <span className="font-bold">{product.specifications?.size || 'N/A'}</span>
                    </div>
                    <div className="flex flex-col items-center flex-1 bg-amber-50/50 p-2 rounded-xl">
                      <Zap className="h-4 w-4 mb-1 text-amber-700" />
                      <span className="font-bold">{product.specifications?.power || 'N/A'}</span>
                    </div>
                    <div className="flex flex-col items-center flex-1 bg-amber-50/50 p-2 rounded-xl">
                      <Gauge className="h-4 w-4 mb-1 text-amber-700" />
                      <span className="font-bold">Heavy</span>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Link 
                      to={`/product/${product.slug}`}
                      className="flex-1 bg-neutral-900 text-white py-4 rounded-2xl hover:bg-black transition-all duration-300 font-black text-sm shadow-premium text-center block transform hover:-translate-y-1"
                    >
                      {t.viewDetails}
                    </Link>
                    <Link 
                      to={`/request-quote?product=${encodeURIComponent(product.name)}`}
                      className="flex-1 bg-gradient-to-r from-amber-600 to-orange-600 text-white py-4 rounded-2xl hover:from-amber-700 hover:to-orange-700 transition-all duration-300 font-black text-sm shadow-premium text-center block transform hover:-translate-y-1"
                    >
                      Get Quote
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {featuredProducts.length === 0 && (
          <div className="text-center py-20 bg-white rounded-[40px] border-4 border-dashed border-amber-100">
             <div className="text-6xl mb-6">⛏️</div>
             <h3 className="text-2xl font-black text-neutral-800 mb-2">Our workshop is busy!</h3>
             <p className="text-neutral-500 font-medium">We're updating our product lineup. Please check back shortly or contact our sales team.</p>
          </div>
        )}
      </div>
    </section>
  );
}