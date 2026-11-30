import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Loader2, CheckCircle2, GraduationCap, Eye, EyeOff, Send, ExternalLink, Camera, Image as ImageIcon, Clock } from 'lucide-react';

// --- Visual Effect Component: Green Fireworks ---
const GreenFireworks = () => {
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0 pointer-events-none z-50">
      <style>
        {`
          @keyframes firework-burst {
            0% { transform: translate(0, 0) scale(1); opacity: 1; }
            50% { opacity: 1; }
            100% { transform: translate(var(--tx), var(--ty)) scale(0.5); opacity: 0; }
          }
        `}
      </style>
      {[...Array(24)].map((_, i) => {
        const angle = (i / 24) * 360;
        const velocity = 60 + Math.random() * 60; 
        const rad = angle * Math.PI / 180;
        const tx = Math.cos(rad) * velocity + 'px';
        const ty = Math.sin(rad) * velocity + 'px';
        const delay = Math.random() * 0.2;
        const color = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#bbf7d0' : '#86efac';
        const size = 4 + Math.random() * 4;
        
        return (
          <div
            key={i}
            className="absolute rounded-full shadow-sm"
            style={{
              width: size,
              height: size,
              backgroundColor: color,
              '--tx': tx,
              '--ty': ty,
              animation: `firework-burst 1s cubic-bezier(0, 0.9, 0.57, 1) forwards`,
              animationDelay: `${delay}s`,
            } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
};

interface AuthProps {
  onLogin: () => void;
  onContinueAsGuest?: () => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin, onContinueAsGuest }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [step, setStep] = useState<'form' | 'email-sent' | 'permissions'>('form'); 
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [identifier, setIdentifier] = useState(''); // Handles both Email or Full Name for login
  const [email, setEmail] = useState(''); // Specific for signup
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // --- Validation & Logic ---
    
    if (mode === 'signup') {
      if (!email || !password || !name) {
        setError("Please fill in all fields.");
        return;
      }
      
      setIsLoading(true);
      
      // Simulate API Call for Signup
      setTimeout(() => {
        setIsLoading(false);
        setIsSuccess(true);

        // Store User Data (Mock DB)
        // Note: We do NOT set the auth token here yet, to ensure they see the "Success" screen.
        localStorage.setItem('ek_settings_name', name);
        localStorage.setItem('ek_settings_email', email);
        localStorage.setItem('ek_settings_password', password); 

        // Show Email Sent Screen
        setTimeout(() => {
          setStep('email-sent');
          setIsSuccess(false); 
        }, 1200);
      }, 1500);

    } else {
      // Login Mode
      if (!identifier || !password) {
        setError("Please enter your credentials.");
        return;
      }

      setIsLoading(true);

      // Simulate API Call for Login
      setTimeout(() => {
        const storedName = localStorage.getItem('ek_settings_name');
        const storedEmail = localStorage.getItem('ek_settings_email');
        const storedPass = localStorage.getItem('ek_settings_password');

        // Verify Credentials
        // Strict Check: Ensure user data exists first
        if (!storedPass) {
          setIsLoading(false);
          setError("Account does not exist. Please create an account.");
          return;
        }

        const isNameMatch = storedName && identifier.trim().toLowerCase() === storedName.trim().toLowerCase();
        const isEmailMatch = storedEmail && identifier.trim().toLowerCase() === storedEmail.trim().toLowerCase();
        const isPassMatch = password === storedPass;

        if ((isNameMatch || isEmailMatch) && isPassMatch) {
             // Success
             finishLogin();
        } else {
             setIsLoading(false);
             setError("Invalid username or password.");
        }
      }, 1500);
    }
  };

  const finishLogin = () => {
    setIsLoading(false);
    setIsSuccess(true);
    // Set token here to officially log in
    localStorage.setItem('ek_auth_token', 'mock-token-' + Date.now());
    
    // Instead of calling onLogin immediately, move to Permissions step
    setTimeout(() => {
      setStep('permissions');
      setIsSuccess(false);
    }, 1000);
  };

  const handleEmailContinue = () => {
    // Treat the continue button as a login action
    finishLogin();
  };

  const handleManualEmail = () => {
    const subject = encodeURIComponent("Welcome to Studigo - Registration Details");
    const body = encodeURIComponent(`Hi ${name},\n\nThank you for registering with Studigo!\n\nHere are your login details:\nUsername: ${name}\nPassword: ${password}\n\nPlease keep this safe.\n\nBest,\nStudigo Team`);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  };

  const handleGrantPermissions = async () => {
    setIsLoading(true);
    
    // UX Simulation: We do NOT trigger actual hardware requests here to avoid the green light turning on immediately.
    // Instead, we just assume the user has conceptually agreed.
    await new Promise(resolve => setTimeout(resolve, 800));

    // Store consent flag for future use (optional logic, but good practice)
    localStorage.setItem('ek_permissions_consent', 'true');

    setIsLoading(false);
    onLogin();
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'signup' : 'login');
    setError(null);
    setIsSuccess(false);
    // Reset fields
    setIdentifier('');
    setEmail('');
    setName('');
    setPassword('');
  };

  // --- Render: Permissions Request ---
  if (step === 'permissions') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 relative overflow-hidden">
        {/* Background Decor */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[10%] left-[20%] w-[60%] h-[60%] rounded-full bg-indigo-200/20 blur-3xl animate-pulse"></div>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden relative z-10 animate-in zoom-in-95 duration-500 p-8">
           <div className="text-center mb-8">
             <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-600 shadow-sm">
               <Lock size={28} />
             </div>
             <h2 className="text-2xl font-bold text-slate-800 mb-2">Enable Access</h2>
             <p className="text-sm text-slate-500 leading-relaxed px-4">
               To provide the best experience, Studigo needs access to a few device features.
             </p>
           </div>

           <div className="space-y-4 mb-8">
             {/* Camera */}
             <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
               <div className="p-2 bg-white rounded-lg shadow-sm text-indigo-600 shrink-0">
                 <Camera size={20} />
               </div>
               <div>
                 <h4 className="text-sm font-bold text-slate-800">Camera</h4>
                 <p className="text-xs text-slate-500 mt-0.5">To scan handwritten notes and textbooks for the Visual Aids and Mistake Notebook features.</p>
               </div>
             </div>

             {/* Album */}
             <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
               <div className="p-2 bg-white rounded-lg shadow-sm text-purple-600 shrink-0">
                 <ImageIcon size={20} />
               </div>
               <div>
                 <h4 className="text-sm font-bold text-slate-800">Photo Library</h4>
                 <p className="text-xs text-slate-500 mt-0.5">To upload existing screenshots of questions or past assignments.</p>
               </div>
             </div>

             {/* Time/Notifications */}
             <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
               <div className="p-2 bg-white rounded-lg shadow-sm text-amber-600 shrink-0">
                 <Clock size={20} />
               </div>
               <div>
                 <h4 className="text-sm font-bold text-slate-800">Device Time & Alerts</h4>
                 <p className="text-xs text-slate-500 mt-0.5">To sync deadlines and send smart reminders for your Task Planner.</p>
               </div>
             </div>
           </div>

           <button 
             onClick={handleGrantPermissions}
             className="w-full py-3.5 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
           >
             {isLoading ? (
                <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Verifying...</span>
                </>
             ) : (
                <span>Allow & Continue</span>
             )}
           </button>
           
           <p className="text-[10px] text-slate-400 text-center mt-4 px-2 leading-relaxed opacity-80">
             By clicking "Allow & Continue", you verify that you agree to grant these permissions automatically when specific features (like the camera or notifications) are used in the app later.
           </p>
        </div>
        
        <div className="mt-6 text-center text-[10px] text-slate-300 opacity-80">
          © 2026 Studigo. All rights reserved.
        </div>
      </div>
    );
  }

  // --- Render: Email Sent Confirmation ---
  if (step === 'email-sent') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 relative overflow-hidden">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden relative z-10 animate-in zoom-in-95 duration-500 p-8 text-center">
           <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600 shadow-sm">
             <Send size={32} />
           </div>
           <h2 className="text-2xl font-bold text-slate-800 mb-2">Registration Successful!</h2>
           <p className="text-slate-500 text-sm mb-6 leading-relaxed">
             Welcome aboard, <span className="font-bold text-slate-800">{name}</span>.
           </p>
           
           <div className="bg-slate-50 rounded-xl p-4 mb-4 text-left border border-slate-100 relative">
             <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-2">Your Credentials</p>
             <div className="space-y-1 text-sm">
               <div className="flex justify-between">
                 <span className="text-slate-500">Username:</span>
                 <span className="font-medium text-slate-800">{name}</span>
               </div>
               <div className="flex justify-between">
                 <span className="text-slate-500">Password:</span>
                 <span className="font-medium text-slate-800">{showPassword ? password : '••••••••'}</span>
               </div>
             </div>
             <button 
               onClick={() => setShowPassword(!showPassword)}
               className="absolute top-4 right-4 text-slate-400 hover:text-indigo-600"
             >
               {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
             </button>
           </div>

           <div className="mb-8">
              <button 
                onClick={handleManualEmail}
                className="text-xs font-bold text-indigo-600 flex items-center justify-center gap-1 hover:underline mx-auto"
              >
                <ExternalLink size={12} />
                Send these details to my email app
              </button>
              <p className="text-[10px] text-slate-400 mt-2 italic px-4">
                (Note: As this is a demo application without a backend server, we cannot send automatic emails. Please click above to save manually or take a screenshot.)
              </p>
           </div>

           <button 
             onClick={handleEmailContinue}
             className="w-full py-3.5 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
           >
             {isLoading || isSuccess ? (
                <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Processing...</span>
                </>
             ) : (
                <span>Continue</span>
             )}
           </button>
        </div>
        <GreenFireworks />
        
        {/* Footer in Email Step */}
        <div className="mt-6 text-center text-[10px] text-slate-300 opacity-80">
          © 2026 Studigo. All rights reserved.
        </div>
      </div>
    );
  }

  // --- Render: Login / Signup Form ---
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-indigo-200/20 blur-3xl"></div>
        <div className="absolute top-[20%] -right-[10%] w-[40%] h-[40%] rounded-full bg-blue-200/20 blur-3xl"></div>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-500">
        
        {/* Header */}
        <div className="px-8 pt-8 pb-6 text-center">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-lg shadow-indigo-200 mb-6">
            <GraduationCap size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-slate-500 text-sm">
            {mode === 'login' 
              ? 'Enter your details to access your dashboard.' 
              : 'Start your journey to better grades today.'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 pb-8 space-y-4">
          
          {/* Name Field (Signup Only) */}
          {mode === 'signup' && (
            <div className="space-y-1.5 animate-in slide-in-from-bottom-2 fade-in duration-300">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Full Name</label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm font-medium text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>
          )}

          {/* Email Field (Signup Mode) */}
          {mode === 'signup' && (
            <div className="space-y-1.5 animate-in slide-in-from-bottom-2 fade-in duration-300">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Email Address</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm font-medium text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>
          )}

          {/* Login Identifier (Full Name or Email) */}
          {mode === 'login' && (
            <div className="space-y-1.5 animate-in slide-in-from-bottom-2 fade-in duration-300">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Full Name or Email</label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                <input 
                  type="text" 
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="John Doe"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm font-medium text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>
          )}

          {/* Password Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Password</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
              <input 
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm font-medium text-slate-800 placeholder:text-slate-400"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-red-600 text-xs font-medium flex items-center gap-2 animate-in slide-in-from-top-1">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button 
            type="submit" 
            disabled={isLoading || isSuccess}
            className={`w-full py-3.5 rounded-xl font-bold text-white shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-2 relative overflow-hidden
              ${isSuccess ? 'bg-green-600 hover:bg-green-700' : 'bg-indigo-600 hover:bg-indigo-700'}
            `}
          >
            {isLoading ? (
              <Loader2 size={20} className="animate-spin" />
            ) : isSuccess ? (
              <>
                <CheckCircle2 size={20} />
                <span>Success!</span>
                <GreenFireworks />
              </>
            ) : (
              <>
                <span>{mode === 'login' ? 'Log In' : 'Create Account'}</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Footer Toggle */}
        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 text-center space-y-3">
          <p className="text-sm text-slate-500">
            {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
            <button 
              onClick={toggleMode}
              className="font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
            >
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </p>
          {onContinueAsGuest && (
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
            >
              ← Return to Guest Demo Workspace
            </button>
          )}
        </div>
      </div>
      
      {/* Footer Copyright - Updated Style */}
      <div className="mt-6 text-center text-[10px] text-slate-300 opacity-80">
        © 2026 Studigo. All rights reserved.
      </div>
    </div>
  );
};

export default Auth;