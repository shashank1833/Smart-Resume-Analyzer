import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export const AuthPage = () => {
  const { login, register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ email: '', password: '', name: '' });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(loginData.email, loginData.password);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(registerData.email, registerData.password, registerData.name);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    try {
      await googleLogin(credentialResponse.credential);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    toast.error('Google sign-in was cancelled');
  };

  return (
    <div className="min-h-screen bg-cream-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-bark-400 hover:text-bark-800 transition-colors mb-8">
          <ArrowLeft className="w-4 h-4" /> Back home
        </Link>

        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-soft border border-cream-200/60">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-bark-800 mb-1">Welcome back</h1>
            <p className="text-sm text-bark-400">Sign in to your account or create a new one.</p>
          </div>

          <div className="mb-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-cream-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-3 bg-white text-bark-400">or continue with</span>
              </div>
            </div>
            <div className="mt-4 flex justify-center">
              {loading ? (
                <div className="w-full h-11 flex items-center justify-center bg-cream-50 rounded-xl border border-cream-200">
                  <Loader2 className="w-4 h-4 animate-spin text-bark-400" />
                </div>
              ) : (
                <div className="w-full">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    useOneTap
                    theme="outline"
                    shape="rectangular"
                    width="100%"
                    text="continue_with"
                    logo_alignment="left"
                  />
                </div>
              )}
            </div>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-cream-100 rounded-xl p-1 mb-6">
              <TabsTrigger value="login" className="rounded-lg text-sm data-[state=active]:bg-white data-[state=active]:shadow-soft data-[state=active]:text-bark-800">Sign In</TabsTrigger>
              <TabsTrigger value="register" className="rounded-lg text-sm data-[state=active]:bg-white data-[state=active]:shadow-soft data-[state=active]:text-bark-800">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label className="text-bark-600 text-sm">Email</Label>
                  <Input type="email" placeholder="you@example.com" value={loginData.email} onChange={(e) => setLoginData({ ...loginData, email: e.target.value })} required className="mt-1.5 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20" />
                </div>
                <div>
                  <Label className="text-bark-600 text-sm">Password</Label>
                  <Input type="password" placeholder="••••••••" value={loginData.password} onChange={(e) => setLoginData({ ...loginData, password: e.target.value })} required className="mt-1.5 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20" />
                </div>
                <Button type="submit" disabled={loading} className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl h-11 shadow-soft hover:shadow-soft-md transition-all active:scale-[0.99]">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign In'}
                </Button>
                <Link to="/forgot-password" className="block text-center text-sm text-bark-400 hover:text-bark-800 transition-colors">
                  Forgot password?
                </Link>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label className="text-bark-600 text-sm">Name</Label>
                  <Input type="text" placeholder="Your name" value={registerData.name} onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })} required className="mt-1.5 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20" />
                </div>
                <div>
                  <Label className="text-bark-600 text-sm">Email</Label>
                  <Input type="email" placeholder="you@example.com" value={registerData.email} onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })} required className="mt-1.5 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20" />
                </div>
                <div>
                  <Label className="text-bark-600 text-sm">Password</Label>
                  <Input type="password" placeholder="••••••••" value={registerData.password} onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })} required className="mt-1.5 bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20" />
                </div>
                <Button type="submit" disabled={loading} className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl h-11 shadow-soft hover:shadow-soft-md transition-all active:scale-[0.99]">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};
