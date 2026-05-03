import { useState } from 'react';
import { Shield, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { config } from '../utils/config';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const configRes = await fetch(`${config.AURA_AUTH_URL}/.well-known/openid-configuration`);
      if (!configRes.ok) {
        throw new Error("Failed to fetch OIDC configuration");
      }
      const oidcConfig = await configRes.json();

      if (!oidcConfig.authorization_endpoint) {
        throw new Error("authorization_endpoint missing from well-known config");
      }

      const authUrl = new URL(oidcConfig.authorization_endpoint);
      authUrl.searchParams.set("client_id", config.CLIENT_ID);
      authUrl.searchParams.set("redirect_uri", config.REDIRECT_URI);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("scope", "openid profile email");

      window.location.href = authUrl.toString();
    } catch (err) {
      setError(err.message || "An error occurred during login initialization");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] text-white p-4 font-sans selection:bg-purple-500/30 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-900/10 via-black to-black pointer-events-none" />

      <div className="w-full max-w-md z-10">
        <div className="bg-[#111] border border-white/5 rounded-3xl p-8 shadow-2xl backdrop-blur-sm relative overflow-hidden group">
          {/* Subtle light streak */}
          <div className="absolute -top-[50%] -left-[50%] w-[200%] h-[200%] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_120deg,rgba(168,85,247,0.05)_180deg,transparent_240deg)] pointer-events-none group-hover:animate-spin-slow" />

          {/* Logo Area */}
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div className="absolute inset-0 bg-purple-500 blur-2xl opacity-20 animate-pulse" />
              <div className="bg-gradient-to-br from-purple-500 to-blue-600 p-4 rounded-2xl relative shadow-lg">
                <Shield className="w-8 h-8 text-white" />
              </div>
            </div>
          </div>

          {/* Text Content */}
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold tracking-tight mb-2 bg-gradient-to-r from-white via-white to-white/60 bg-clip-text text-transparent">
              Lively
            </h1>
            <p className="text-white/40 text-sm font-medium uppercase tracking-[0.2em]">
              Authorized Access Only
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="bg-red-500/20 p-1 rounded-md mt-0.5">
                <Lock className="w-3.5 h-3.5 text-red-400" />
              </div>
              <p className="text-sm text-red-400/90 leading-relaxed">{error}</p>
            </div>
          )}

          {/* Button Area */}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full relative group/btn overflow-hidden rounded-2xl p-[1px] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-blue-500 to-purple-600 bg-[length:200%_100%] animate-gradient-x" />
            <div className="relative bg-[#111] group-hover/btn:bg-transparent transition-colors py-4 px-6 rounded-[15px] flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
                  <span className="font-semibold text-purple-400">Connecting to Aura...</span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-white group-hover/btn:text-white transition-colors">
                    Sign in with Aura Auth
                  </span>
                  <ArrowRight className="w-4 h-4 text-white/50 group-hover/btn:translate-x-1 group-hover/btn:text-white transition-all" />
                </>
              )}
            </div>
          </button>

          <div className="mt-8 pt-8 border-t border-white/5 flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 text-white/20 text-xs">
              <Lock className="w-3 h-3" />
              <span>Secure OIDC Protocol 2.0</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <p className="text-center mt-8 text-white/20 text-xs">
          &copy; 2026 Lively. Powered by Aura Authentication.
        </p>
      </div>
    </div>
  );
}
