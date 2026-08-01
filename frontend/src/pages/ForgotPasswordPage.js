import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { ArrowLeft, Loader2, Mail, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${BACKEND_URL}/api/auth/forgot-password`, { email });
      setSent(true);
      toast.success('Reset link sent!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/auth" className="inline-flex items-center gap-2 text-sm text-bark-400 hover:text-bark-800 transition-colors mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to sign in
        </Link>

        <Card className="bg-white rounded-3xl shadow-soft border border-cream-200/60 overflow-hidden">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-bark-800">Reset your password</CardTitle>
            <CardDescription className="text-bark-400">
              Enter your email and we'll send you a reset link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sent ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-14 h-14 bg-cream-100 rounded-2xl flex items-center justify-center mx-auto">
                  <Mail className="w-6 h-6 text-bark-600" />
                </div>
                <p className="text-sm text-bark-500">Check your inbox for the reset link.</p>
                <Link to="/auth" className="inline-flex items-center gap-1.5 text-sm font-medium text-bark-800 hover:text-bark-600 transition-colors">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label className="text-bark-600 text-sm">Email</Label>
                  <Input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1.5 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20" />
                </div>
                <Button type="submit" disabled={loading} className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl h-11 shadow-soft hover:shadow-soft-md transition-all active:scale-[0.99]">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Reset Link'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
