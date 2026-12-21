import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { SiteData } from './types';
import { fetchSiteData, type StorageMode } from './lib/api';
import { CustomerSite } from './pages/CustomerSite';
import { AdminPanel } from './pages/AdminPanel';

export function App() {
  const [route, setRoute] = useState<'customer' | 'admin'>(() =>
    window.location.pathname.startsWith('/admin') ? 'admin' : 'customer'
  );
  const [siteData, setSiteData] = useState<SiteData | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode>('local-file');
  const [error, setError] = useState('');

  useEffect(() => {
    const onPop = () => {
      setRoute(window.location.pathname.startsWith('/admin') ? 'admin' : 'customer');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    fetchSiteData()
      .then((res) => {
        setSiteData(res.site);
        setStorageMode(res.storageMode);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to connect to Reelshotulu studio server.');
      });
  }, []);

  const navigate = (next: 'customer' | 'admin') => {
    const targetPath = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#F7F4EE] text-[#14161D] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <div className="font-display text-4xl text-[#D9251A]">REELSHOTULU STUDIO</div>
        <p className="text-sm text-zinc-600 max-w-md">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 bg-[#D9251A] text-white text-xs font-mono-tech uppercase tracking-wider cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (!siteData) {
    return (
      <div className="min-h-screen bg-[#141722] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#FF5747]" />
        <span className="font-mono-tech text-xs tracking-[0.25em] text-zinc-300 uppercase">
          LOADING STUDIO...
        </span>
      </div>
    );
  }

  if (route === 'admin') {
    return (
      <AdminPanel
        siteData={siteData}
        storageMode={storageMode}
        onSiteDataUpdated={(next, mode) => {
          setSiteData(next);
          setStorageMode(mode);
        }}
        onBackToSite={() => navigate('customer')}
      />
    );
  }

  return <CustomerSite data={siteData} />;
}

export default App;
