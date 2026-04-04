import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Star, MessageSquare, CheckCircle, AlertCircle, User as UserIcon } from 'lucide-react';

interface Review {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user?: { name: string };
  guestInfo?: { name: string };
}

export default function ProductReviews({ productName }: { productName: string }) {
  const { user, token } = useAuth();
  
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [guestInfo, setGuestInfo] = useState({ name: '', email: '', phone: '' });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const fetchReviews = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/reviews?type=product&productName=${encodeURIComponent(productName)}`);
      setReviews(res.data.data);
    } catch (err) {
      console.error('Failed to fetch reviews', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [productName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      setError('Please select a rating from 1 to 5 stars.');
      return;
    }
    
    setIsSubmitting(true);
    setError('');

    try {
      const payload: any = {
        type: 'product',
        productName,
        rating,
        comment
      };
      
      const config: any = {};
      
      if (user && token) {
        config.headers = { Authorization: `Bearer ${token}` };
      } else {
        payload.guestInfo = guestInfo;
      }

      await axios.post('http://localhost:5000/api/reviews', payload, config);
      setIsSuccess(true);
      setRating(0);
      setComment('');
      setGuestInfo({ name: '', email: '', phone: '' });
      setShowForm(false);
      fetchReviews(); // Refresh the list
      
      setTimeout(() => setIsSuccess(false), 5000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit feedback. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1) 
    : '0.0';

  return (
    <div className="bg-white rounded-2xl p-8 shadow-xl mt-8 border border-gray-100">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <Star className="h-6 w-6 text-amber-500 mr-2" />
            Product Reviews
          </h2>
          <div className="flex items-center mt-2">
            <div className="flex text-amber-500">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className={`h-5 w-5 ${s <= Number(averageRating) ? 'fill-current' : 'text-gray-300'}`} />
              ))}
            </div>
            <span className="ml-2 font-bold text-gray-700">{averageRating} out of 5</span>
            <span className="ml-2 text-gray-500">({reviews.length} reviews)</span>
          </div>
        </div>
        
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-amber-600 to-orange-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all"
        >
          {showForm ? 'Cancel Review' : 'Write a Review'}
        </button>
      </div>

      {isSuccess && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center">
          <CheckCircle className="h-5 w-5 mr-2 flex-shrink-0" />
          <span>Thank you! Your product review has been submitted successfully.</span>
        </div>
      )}

      {showForm && (
        <div className="mb-10 bg-gray-50 p-6 rounded-2xl border border-gray-200">
          <h3 className="text-xl font-bold mb-4">Rate & Review {productName}</h3>
          
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center">
              <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Rating */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">Your Rating <span className="text-red-500">*</span></label>
              <div className="flex space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="focus:outline-none transition-transform hover:scale-110"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= (hoverRating || rating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-gray-300'
                      } transition-colors duration-200`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Guest Info */}
            {!user && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={guestInfo.name}
                    onChange={(e) => setGuestInfo({ ...guestInfo, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Phone <span className="text-red-500">*</span></label>
                  <input
                    type="tel"
                    required
                    value={guestInfo.phone}
                    onChange={(e) => setGuestInfo({ ...guestInfo, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                    placeholder="Your phone number"
                  />
                </div>
              </div>
            )}

            {/* Comment */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Your Review <span className="text-red-500">*</span></label>
              <textarea
                required
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500"
                placeholder="What did you like or dislike about this product?"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-gray-900 text-white font-bold py-3 px-8 rounded-xl hover:bg-black transition-all disabled:opacity-50 flex items-center"
            >
              {isSubmitting ? 'Submitting...' : 'Post Review'}
            </button>
          </form>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-6">
        {isLoading ? (
          <p className="text-gray-500">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-100 p-8">
            <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-gray-900">No reviews yet</h3>
            <p className="text-gray-500 mb-4">Be the first to share your experience with this product!</p>
            {!showForm && (
              <button 
                onClick={() => setShowForm(true)}
                className="text-amber-600 font-semibold hover:text-amber-700"
              >
                Write a Review
              </button>
            )}
          </div>
        ) : (
          reviews.map((rev) => (
            <div key={rev._id} className="border-b border-gray-100 pb-6 last:border-0 last:pb-0">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center">
                  <div className="bg-gray-100 p-2 rounded-full mr-3">
                    <UserIcon className="h-5 w-5 text-gray-500" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">
                      {rev.user?.name || rev.guestInfo?.name || 'Anonymous User'}
                    </h4>
                    <p className="text-xs text-gray-500">
                      {new Date(rev.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'long', day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className={`h-4 w-4 ${s <= rev.rating ? 'fill-current' : 'text-gray-200'}`} />
                  ))}
                </div>
              </div>
              <p className="text-gray-700 mt-3 pl-12">{rev.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
