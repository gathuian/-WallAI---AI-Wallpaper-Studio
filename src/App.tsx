import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Heart, 
  Download, 
  User as UserIcon, 
  CreditCard, 
  Smartphone, 
  Monitor, 
  Watch, 
  Tv, 
  Plus,
  Lock,
  Globe,
  ChevronRight,
  Loader2,
  Zap,
  MessageSquare,
  Search,
  Edit3,
  Upload,
  Send,
  Crown,
  Info,
  Share2,
  Trash2
} from 'lucide-react';
import { 
  generateWallpaper, 
  generateProWallpaper, 
  enhancePrompt, 
  editWallpaper, 
  analyzeImage, 
  getStudioAdvice 
} from './services/gemini';
import { User, Wallpaper, DEVICE_TYPES } from './types';

export default function App() {
  const [view, setView] = useState<'feed' | 'generate' | 'profile' | 'pricing' | 'chat'>('feed');
  const [user, setUser] = useState<User | null>(null);
  const [feed, setFeed] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  
  // Generator State
  const [prompt, setPrompt] = useState('');
  const [deviceType, setDeviceType] = useState(DEVICE_TYPES[0]);
  const [isPublic, setIsPublic] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [proSize, setProSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [enhancement, setEnhancement] = useState<{ enhancedPrompt: string; styleRecommendation: string; suggestedAspectRatio: string } | null>(null);

  // Feed State
  const [searchQuery, setSearchQuery] = useState('');

  // Edit State
  const [editMode, setEditMode] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Chat State
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model', parts: { text: string }[] }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Profile/History
  const [downloadHistory, setDownloadHistory] = useState<Wallpaper[]>([]);

  // Analysis State
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchUser();
    fetchFeed();
    fetchDownloadHistory();
  }, []);

  const fetchUser = async () => {
    const res = await fetch('/api/user');
    const data = await res.json();
    setUser(data);
  };

  const fetchFeed = async (q?: string) => {
    const res = await fetch(`/api/feed${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    const data = await res.json();
    setFeed(data);
  };

  const fetchDownloadHistory = async () => {
    const res = await fetch('/api/download-history');
    const data = await res.json();
    setDownloadHistory(data);
  };

  const recordDownload = async (id: string) => {
    await fetch('/api/record-download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': user?.id || 'default-user' },
      body: JSON.stringify({ wallpaperId: id })
    });
    fetchDownloadHistory();
  };

  const handleEnhance = async () => {
    if (!prompt) return;
    setLoading(true);
    try {
      const result = await enhancePrompt(prompt, deviceType.name);
      setEnhancement(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt || !user) return;
    const cost = isPro ? 10 : 4;
    if (user.credits < cost) {
      setView('pricing');
      return;
    }

    setGenerating(true);
    try {
      const finalPrompt = enhancement?.enhancedPrompt || prompt;
      const ratio = (enhancement?.suggestedAspectRatio || deviceType.ratio) as any;
      
      let imageData;
      if (isPro) {
        imageData = await generateProWallpaper(finalPrompt, ratio, proSize);
      } else {
        imageData = await generateWallpaper(finalPrompt, ratio);
      }
      
      setGeneratedImage(imageData);

      await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({
          prompt: finalPrompt,
          imageData,
          deviceType: deviceType.id,
          isPublic,
          cost
        })
      });

      fetchUser();
      fetchFeed();
    } catch (e) {
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  const handleEdit = async () => {
    if (!generatedImage || !editPrompt) return;
    setGenerating(true);
    try {
      const maskBase64 = canvasRef.current?.toDataURL('image/png');
      const editedData = await editWallpaper(generatedImage, editPrompt, maskBase64);
      setGeneratedImage(editedData);
      setEditMode(false);
      setEditPrompt('');
      clearCanvas();
    } catch (e) {
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.beginPath();
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : (e as React.MouseEvent).clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : (e as React.MouseEvent).clientY - rect.top;

    ctx.lineWidth = 40;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'white';

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      setLoading(true);
      try {
        const analysis = await analyzeImage(base64);
        setPrompt(analysis.prompt);
        setGeneratedImage(base64);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const newMessage = { role: 'user' as const, parts: [{ text: chatInput }] };
    const newHistory = [...chatMessages, newMessage];
    setChatMessages(newHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const response = await getStudioAdvice(newHistory);
      setChatMessages([...newHistory, { role: 'model', parts: [{ text: response }] }]);
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  };

  const handleLike = async (id: string) => {
    if (!user) return;
    await fetch('/api/like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
      body: JSON.stringify({ wallpaperId: id })
    });
    fetchFeed();
  };

  const handleSubscribe = async (tier: string) => {
    if (!user) return;
    await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
      body: JSON.stringify({ tier })
    });
    fetchUser();
    setView('generate');
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-emerald-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-black/50 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer group"
            onClick={() => setView('feed')}
          >
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform">
              <Sparkles className="text-black w-6 h-6" />
            </div>
            <span className="text-2xl font-bold tracking-tighter">WALL<span className="text-emerald-500">AI</span></span>
          </div>

          <div className="flex items-center gap-8">
            <button onClick={() => setView('feed')} className={`text-sm font-medium transition-colors ${view === 'feed' ? 'text-emerald-500' : 'text-white/60 hover:text-white'}`} title="Explore public community creations">Feed</button>
            <button onClick={() => setView('generate')} className={`text-sm font-medium transition-colors ${view === 'generate' ? 'text-emerald-500' : 'text-white/60 hover:text-white'}`} title="Create your own custom AI wallpaper">Create</button>
            <button onClick={() => setView('chat')} className={`text-sm font-medium transition-colors ${view === 'chat' ? 'text-emerald-500' : 'text-white/60 hover:text-white'}`} title="Chat with WallAI expert for design tips">Studio Chat</button>
            <button onClick={() => setView('pricing')} className={`text-sm font-medium transition-colors ${view === 'pricing' ? 'text-emerald-500' : 'text-white/60 hover:text-white'}`} title="Upgrade plan for more credits and Pro features">Pricing</button>
            
            <div className="h-6 w-px bg-white/10" />
            
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Credits</span>
                <span className="text-sm font-mono text-emerald-400">{user?.credits || 0}</span>
              </div>
              <button 
                onClick={() => setView('profile')}
                className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors"
                title="View your account, creations, and history"
              >
                <UserIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'feed' && (
            <motion.div
              key="feed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                <div className="flex flex-col gap-4">
                  <h1 className="text-7xl font-bold tracking-tighter leading-none">PUBLIC<br />EXPLORER</h1>
                  <p className="text-white/40 max-w-md">Discover what the community is creating with Gemini Nano Banana.</p>
                </div>
                
                <div className="relative group w-full lg:w-96">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      fetchFeed(e.target.value);
                    }}
                    placeholder="Search wallpapers..."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-emerald-500/50 transition-colors"
                    title="Search the public feed by keywords in the prompt"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => { setSearchQuery(''); fetchFeed(); }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-white/20 hover:text-white"
                      title="Clear search"
                    >
                      CLEAR
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {feed.map((wp) => (
                  <motion.div 
                    key={wp.id}
                    layoutId={wp.id}
                    className="group relative aspect-[3/4] rounded-3xl overflow-hidden bg-white/5 border border-white/10"
                  >
                    <img 
                      src={wp.image_data} 
                      alt={wp.prompt}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-6 flex flex-col justify-end gap-4">
                      <p className="text-xs line-clamp-2 text-white/80 italic">"{wp.prompt}"</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-[10px] text-black font-bold">
                            {wp.username?.[0]}
                          </div>
                          <span className="text-xs font-medium">{wp.username}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleLike(wp.id)}
                            className="p-2 text-xs hover:text-emerald-400 transition-colors flex items-center gap-1"
                            title="Like this wallpaper"
                          >
                            <Heart className="w-4 h-4" />
                            {wp.likes_count}
                          </button>
                          <button 
                            onClick={() => {
                              const shareUrl = `${window.location.origin}/share/${wp.id}`;
                              navigator.clipboard.writeText(shareUrl);
                              alert('Link copied to clipboard!');
                            }}
                            className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                            title="Copy share link"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          <a 
                            href={wp.image_data} 
                            download={`wallai-${wp.id}.png`}
                            onClick={() => recordDownload(wp.id)}
                            className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                            title="Download wallpaper"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {view === 'generate' && (
            <motion.div
              key="generate"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
            >
              <div className="lg:col-span-5 space-y-8">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <h2 className="text-5xl font-bold tracking-tighter">STUDIO</h2>
                    <p className="text-white/40 text-sm">Craft perfection with Gemini Nano Banana Pro.</p>
                  </div>
                  <button 
                    onClick={() => setIsPro(!isPro)}
                    className={`px-4 py-2 rounded-xl border flex items-center gap-2 transition-all ${isPro ? 'bg-emerald-500 border-emerald-500 text-black' : 'bg-white/5 border-white/10 text-white/40'}`}
                    title="Toggle high-quality Pro generation mode (10 credits)"
                  >
                    <Crown className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">Pro Mode</span>
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-white/30">Your Prompt</label>
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[10px] uppercase tracking-widest font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                        title="Upload an image to reverse-engineer its prompt"
                      >
                        <Upload className="w-3 h-3" />
                        Analyze Image
                      </button>
                      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
                    </div>
                    <textarea 
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g. Cyberpunk city in rain, neon lights, cinematic..."
                      className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-emerald-500/50 transition-colors resize-none"
                    />
                  </div>

                  {isPro && (
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest font-bold text-white/30">Resolution (Pro Only)</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['1K', '2K', '4K'].map((size) => (
                          <button
                            key={size}
                            onClick={() => setProSize(size as any)}
                            className={`p-2 rounded-xl border text-[10px] font-bold transition-all ${proSize === size ? 'bg-emerald-500 border-emerald-500 text-black' : 'bg-white/5 border-white/10 text-white/40'}`}
                            title={`Generate in ${size} resolution`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-bold text-white/30">Target Device</label>
                    <div className="grid grid-cols-4 gap-2">
                      {DEVICE_TYPES.map((type) => (
                        <button
                          key={type.id}
                          onClick={() => setDeviceType(type)}
                          className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                            deviceType.id === type.id 
                            ? 'bg-emerald-500 border-emerald-500 text-black' 
                            : 'bg-white/5 border-white/10 text-white/60 hover:border-white/20'
                          }`}
                          title={`Set aspect ratio for ${type.name}`}
                        >
                          {type.id === 'iphone' || type.id === 'android' ? <Smartphone className="w-4 h-4" /> : 
                           type.id === 'watch' ? <Watch className="w-4 h-4" /> :
                           type.id === 'tv' ? <Tv className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
                          <span className="text-[10px] font-bold">{type.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div 
                    className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10"
                    title={isPublic ? "Your creation will be visible to everyone in the Public feed" : "Your creation will only be visible to you"}
                  >
                    <div className="flex items-center gap-3">
                      {isPublic ? <Globe className="w-4 h-4 text-emerald-400" /> : <Lock className="w-4 h-4 text-white/40" />}
                      <span className="text-sm font-medium">{isPublic ? 'Public Feed' : 'Private'}</span>
                    </div>
                    <button 
                      onClick={() => setIsPublic(!isPublic)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${isPublic ? 'bg-emerald-500' : 'bg-white/10'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isPublic ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className="flex gap-3">
                    <button 
                      onClick={handleEnhance}
                      disabled={loading || !prompt}
                      className="flex-1 h-14 bg-white/10 hover:bg-white/20 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                      title="Use AI to polish and detail your prompt for better results"
                    >
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5 text-yellow-400" />}
                      Enhance
                    </button>
                    <button 
                      onClick={handleGenerate}
                      disabled={generating || !prompt}
                      className="flex-[2] h-14 bg-emerald-500 hover:bg-emerald-400 text-black rounded-2xl font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                      title={isPro ? "Generate high-quality wallpaper (10 credits)" : "Generate standard wallpaper (4 credits)"}
                    >
                      {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                      Generate ({isPro ? 10 : 4} Credits)
                    </button>
                  </div>
                </div>

                {enhancement && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl space-y-4"
                  >
                    <div className="flex items-center gap-2 text-emerald-400">
                      <Sparkles className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-widest">AI Recommendation</span>
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed italic">"{enhancement.enhancedPrompt}"</p>
                  </motion.div>
                )}
              </div>

              <div className="lg:col-span-7 aspect-square lg:aspect-auto lg:h-[750px] rounded-[40px] bg-white/5 border border-white/10 overflow-hidden relative group">
                {generatedImage ? (
                  <>
                    <div className="absolute inset-0 z-10 pointer-events-none mix-blend-overlay opacity-50">
                      <canvas 
                        ref={canvasRef}
                        className={`w-full h-full pointer-events-auto cursor-crosshair ${editMode ? 'block' : 'hidden'}`}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                      />
                    </div>
                    <img 
                      src={generatedImage} 
                      alt="Generated" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-6 right-6 z-20 flex flex-col gap-3">
                      <button 
                        onClick={() => { setEditMode(!editMode); if(!editMode) clearCanvas(); }}
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${editMode ? 'bg-emerald-500 text-black' : 'bg-black/50 backdrop-blur-xl hover:bg-black/80 text-emerald-400'}`}
                        title="Edit specific areas (Select area on image to edit only that part)"
                      >
                        <Edit3 className="w-5 h-5" />
                      </button>
                      {editMode && (
                        <button 
                          onClick={clearCanvas}
                          className="w-12 h-12 bg-red-500/20 backdrop-blur-xl border border-red-500/30 rounded-2xl flex items-center justify-center hover:bg-red-500/40 transition-colors text-red-400"
                          title="Clear drawing mask"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                      <a 
                        href={generatedImage} 
                        download="wallai-creation.png"
                        onClick={() => {
                          const id = Math.random().toString(36).substring(7); // Simple local ref or fetch from storage
                          recordDownload(id);
                        }}
                        className="w-12 h-12 bg-black/50 backdrop-blur-xl rounded-2xl flex items-center justify-center hover:bg-black/80 transition-colors"
                        title="Download generation"
                      >
                        <Download className="w-5 h-5" />
                      </a>
                    </div>

                    {editMode && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute bottom-6 left-6 right-6 z-20 p-6 bg-black/80 backdrop-blur-2xl rounded-3xl border border-white/10 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-emerald-400">
                            <Edit3 className="w-4 h-4" />
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Mask Edit Mode - Draw on image to select edit area</span>
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <input 
                            value={editPrompt}
                            onChange={(e) => setEditPrompt(e.target.value)}
                            placeholder="Describe changes for the selected area..."
                            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 text-sm focus:outline-none focus:border-emerald-500/50"
                            title="Enter what you want to change in the drawn area"
                          />
                          <button 
                            onClick={handleEdit}
                            disabled={generating || !editPrompt}
                            className="px-6 py-3 bg-emerald-500 text-black rounded-xl font-bold text-sm hover:bg-emerald-400 transition-colors disabled:opacity-50"
                            title="Apply changes to the selected area"
                          >
                            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-6 text-white/20">
                    <div className="w-24 h-24 rounded-full border-4 border-dashed border-white/10 flex items-center justify-center">
                      <ImageIcon className="w-10 h-10" />
                    </div>
                    <p className="text-sm font-medium tracking-widest uppercase">Preview Canvas</p>
                    {generating && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
                        <p className="text-lg font-bold tracking-tighter">Crafting your masterpiece...</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'chat' && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-4xl mx-auto h-[700px] flex flex-col bg-white/5 border border-white/10 rounded-[40px] overflow-hidden"
            >
              <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center">
                    <MessageSquare className="text-black w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold tracking-tighter">STUDIO CHAT</h2>
                    <p className="text-white/40 text-xs font-medium uppercase tracking-widest">Powered by Gemini 3.1 Pro</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Expert Online</span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-hide">
                {chatMessages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                    <Info className="w-12 h-12" />
                    <p className="text-sm max-w-xs">Ask for design tips, color palette suggestions, or how to refine your prompts.</p>
                  </div>
                )}
                {chatMessages.map((msg, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-emerald-500 text-black font-medium' : 'bg-white/10 text-white/90'}`}>
                      <p className="text-sm leading-relaxed">{msg.parts[0].text}</p>
                    </div>
                  </motion.div>
                ))}
                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white/10 p-4 rounded-2xl flex gap-2">
                      <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                )}
              </div>

              <div className="p-8 bg-white/5 border-t border-white/5">
                <div className="flex gap-4">
                  <input 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Ask WallAI anything..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 focus:outline-none focus:border-emerald-500/50 transition-colors"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={chatLoading || !chatInput.trim()}
                    className="w-14 h-14 bg-emerald-500 text-black rounded-2xl flex items-center justify-center hover:bg-emerald-400 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'pricing' && (
            <motion.div
              key="pricing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl mx-auto space-y-16 py-12"
            >
              <div className="text-center space-y-4">
                <h2 className="text-6xl font-bold tracking-tighter">UPGRADE YOUR STUDIO</h2>
                <p className="text-white/40">Get more credits and unlock premium generation features.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Free */}
                <div className="p-8 rounded-[32px] bg-white/5 border border-white/10 space-y-8">
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">Explorer</h3>
                    <div className="text-4xl font-bold">$0<span className="text-sm text-white/40 font-normal">/mo</span></div>
                  </div>
                  <ul className="space-y-4 text-sm text-white/60">
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> 50 Initial Credits</li>
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> Public Feed Access</li>
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> Standard Generation</li>
                  </ul>
                  <button className="w-full py-4 rounded-2xl bg-white/10 font-bold text-sm cursor-default opacity-50">Current Plan</button>
                </div>

                {/* Basic */}
                <div className="p-8 rounded-[32px] bg-white/5 border border-emerald-500/30 space-y-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 px-4 py-1 bg-emerald-500 text-black text-[10px] font-bold uppercase tracking-widest">Popular</div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">Creator</h3>
                    <div className="text-4xl font-bold">$2<span className="text-sm text-white/40 font-normal">/mo</span></div>
                  </div>
                  <ul className="space-y-4 text-sm text-white/60">
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> 200 Monthly Credits</li>
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> Private Mode</li>
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> Priority Generation</li>
                  </ul>
                  <button 
                    onClick={() => handleSubscribe('basic')}
                    className="w-full py-4 rounded-2xl bg-emerald-500 text-black font-bold text-sm hover:bg-emerald-400 transition-colors"
                  >
                    Subscribe via PayPal
                  </button>
                </div>

                {/* Pro */}
                <div className="p-8 rounded-[32px] bg-white/5 border border-white/10 space-y-8">
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">Studio Pro</h3>
                    <div className="text-4xl font-bold">$5<span className="text-sm text-white/40 font-normal">/mo</span></div>
                  </div>
                  <ul className="space-y-4 text-sm text-white/60">
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> 500 Monthly Credits</li>
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> 4K Upscaling</li>
                    <li className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-emerald-500" /> Custom Aspect Ratios</li>
                  </ul>
                  <button 
                    onClick={() => handleSubscribe('pro')}
                    className="w-full py-4 rounded-2xl bg-white text-black font-bold text-sm hover:bg-white/90 transition-colors"
                  >
                    Subscribe via PayPal
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-12"
            >
              <div className="flex items-center gap-8">
                <div className="w-32 h-32 rounded-full bg-emerald-500 flex items-center justify-center text-4xl text-black font-bold">
                  {user?.username?.[0]}
                </div>
                <div className="space-y-2">
                  <h2 className="text-5xl font-bold tracking-tighter">{user?.username}</h2>
                  <div className="flex gap-4">
                    <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                      {user?.subscription_tier} tier
                    </div>
                    <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10 text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Member since {new Date(user?.created_at || '').toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-white/30">Available Credits</span>
                  <div className="text-4xl font-mono text-emerald-400">{user?.credits}</div>
                </div>
                <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-white/30">Total Creations</span>
                  <div className="text-4xl font-mono">12</div>
                </div>
                <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                  <span className="text-[10px] uppercase tracking-widest font-bold text-white/30">Total Likes Received</span>
                  <div className="text-4xl font-mono">142</div>
                </div>
              </div>

              <div className="space-y-8">
                <div className="flex flex-col gap-2">
                  <h3 className="text-3xl font-bold tracking-tighter">DOWNLOAD HISTORY</h3>
                  <p className="text-sm text-white/40">Previously downloaded wallpapers for your devices.</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {downloadHistory.map((wp, i) => (
                    <motion.div 
                      key={`${wp.id}-${i}`}
                      className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-white/5 border border-white/10"
                    >
                      <img 
                        src={wp.image_data} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <a 
                          href={wp.image_data} 
                          download={`wallai-${wp.id}.png`}
                          className="p-3 bg-emerald-500 text-black rounded-xl hover:scale-110 transition-transform"
                          title="Re-download wallpaper"
                        >
                          <Download className="w-5 h-5" />
                        </a>
                      </div>
                    </motion.div>
                  ))}
                  {downloadHistory.length === 0 && (
                    <div className="col-span-full py-12 text-center text-white/20 border border-dashed border-white/10 rounded-3xl">
                      No downloads yet.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Stats */}
      <footer className="fixed bottom-0 w-full bg-black/80 backdrop-blur-md border-t border-white/5 py-4 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">
          <div className="flex gap-8">
            <span>System: Online</span>
            <span>Model: Gemini Nano Banana Pro</span>
            <span>Latency: 180ms</span>
          </div>
          <div className="flex gap-8">
            <span className="text-emerald-500/50">© 2026 WallAI Studio</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
