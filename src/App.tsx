/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { 
  Activity, 
  Heart, 
  Moon, 
  Flame, 
  Watch, 
  Settings, 
  Bell, 
  User, 
  ChevronRight,
  Sparkles,
  RefreshCw,
  Bluetooth
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getHealthAdvice } from "./lib/gemini";
import ReactMarkdown from "react-markdown";

const MOCK_CHART_DATA = [
  { time: "06:00", steps: 200, hr: 65 },
  { time: "09:00", steps: 1200, hr: 85 },
  { time: "12:00", steps: 4500, hr: 95 },
  { time: "15:00", steps: 6800, hr: 110 },
  { time: "18:00", steps: 8200, hr: 90 },
  { time: "21:00", steps: 9500, hr: 75 },
  { time: "23:00", steps: 10240, hr: 68 },
];

export default function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [device, setDevice] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);
  const [realHeartRate, setRealHeartRate] = useState<number | null>(null);

  const stats = {
    steps: 10240,
    heartRate: realHeartRate || 72,
    sleepHours: 7.5,
    calories: 450,
    battery: 85
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    setError(null);
    
    try {
      const nav = navigator as any;
      
      // Check if Bluetooth is supported
      if (!nav.bluetooth) {
        const isIframe = window.self !== window.top;
        if (isIframe) {
          throw new Error("Bluetooth diblokir di jendela pratinjau. Silakan buka aplikasi di TAB BARU (klik ikon di pojok kanan atas) untuk menghubungkan jam.");
        } else {
          throw new Error("Browser Anda tidak mendukung Web Bluetooth. Gunakan Chrome atau Edge versi terbaru.");
        }
      }

      // Request Bluetooth Device
      const device = await nav.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'HUAWEI Band 8' },
          { services: ['heart_rate'] }
        ],
        optionalServices: ['battery_service', 'device_information']
      });

      setDevice(device);
      
      // Connect to GATT Server
      const server = await device.gatt?.connect();
      
      try {
        // Try to get Heart Rate Service
        const service = await server?.getPrimaryService('heart_rate');
        const characteristic = await service?.getCharacteristic('heart_rate_measurement');
        
        // Start Notifications
        await characteristic?.startNotifications();
        characteristic?.addEventListener('characteristicvaluechanged', (event: any) => {
          const value = event.target.value;
          const heartRate = value.getUint8(1);
          setRealHeartRate(heartRate);
        });
      } catch (serviceErr: any) {
        console.warn("Heart Rate Service not found:", serviceErr);
        setError("Jam terhubung, tapi data detak jantung terkunci. Aktifkan 'Broadcast Heart Rate' di aplikasi Huawei Health.");
      }

      setIsConnected(true);
      
      device.addEventListener('gattserverdisconnected', () => {
        setIsConnected(false);
        setDevice(null);
        setRealHeartRate(null);
      });

    } catch (err: any) {
      console.error("Bluetooth Error:", err);
      setError(err.message || "Gagal menghubungkan ke perangkat.");
      // Fallback to demo mode if user cancels or error occurs
      if (err.name === 'NotFoundError' || err.name === 'NotSupportedError') {
        // Keep as demo if they just want to see the UI
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDemoMode = () => {
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnected(true);
      setIsConnecting(false);
    }, 1500);
  };

  const fetchAiAdvice = async () => {
    setIsLoadingAdvice(true);
    const advice = await getHealthAdvice(stats);
    setAiAdvice(advice);
    setIsLoadingAdvice(false);
  };

  useEffect(() => {
    if (isConnected && !aiAdvice) {
      fetchAiAdvice();
    }
  }, [isConnected]);

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] font-sans selection:bg-orange-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-orange-200">
            <Watch size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">FitConnect</h1>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Huawei Band 8 Edition</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="rounded-full text-gray-500">
            <Bell size={20} />
          </Button>
          <Avatar className="h-9 w-9 border-2 border-white shadow-sm">
            <AvatarImage src="https://picsum.photos/seed/user/100/100" />
            <AvatarFallback>JD</AvatarFallback>
          </Avatar>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Connection Status */}
        {!isConnected ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-gray-100 rounded-3xl p-8 text-center space-y-6 shadow-sm"
          >
            <div className="relative inline-block">
              <div className="w-24 h-24 bg-orange-50 rounded-full flex items-center justify-center mx-auto">
                <Bluetooth className="text-orange-500 w-10 h-10" />
              </div>
              <motion.div 
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute -top-1 -right-1 w-6 h-6 bg-orange-500 rounded-full border-4 border-white"
              />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight">Hubungkan Huawei Band 8 Anda</h2>
              <p className="text-gray-500 max-w-md mx-auto">
                Sinkronkan data kesehatan Anda secara real-time untuk mendapatkan wawasan kesehatan yang dipersonalisasi.
              </p>
            </div>
            <div className="space-y-4">
              <Button 
                onClick={handleConnect} 
                disabled={isConnecting}
                className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-6 rounded-2xl text-lg font-semibold transition-all shadow-xl shadow-orange-200 active:scale-95 w-full md:w-auto"
              >
                {isConnecting ? (
                  <>
                    <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
                    Mencari Perangkat...
                  </>
                ) : (
                  <>
                    <Bluetooth className="mr-2 h-5 w-5" />
                    Hubungkan Jam Asli
                  </>
                )}
              </Button>
              
              <div className="flex flex-col items-center gap-2">
                <Button 
                  variant="ghost" 
                  onClick={handleDemoMode}
                  className="text-gray-400 hover:text-orange-500 font-medium"
                >
                  Gunakan Mode Demo
                </Button>
                
                {error && (
                  <div className="space-y-3">
                    <p className="text-red-500 text-xs bg-red-50 px-4 py-2 rounded-lg border border-red-100 animate-shake">
                      {error.includes('User cancelled') ? 'Pencarian dibatalkan.' : error}
                    </p>
                    
                    <div className="bg-blue-50 p-4 rounded-2xl text-left border border-blue-100 max-w-sm mx-auto">
                      <p className="text-blue-700 text-xs font-bold mb-2 flex items-center gap-1">
                        <Settings size={14} /> Tips Jika Jam Tidak Terdeteksi:
                      </p>
                      <ul className="text-[10px] text-blue-600 space-y-1 list-disc pl-3 font-medium">
                        <li>Matikan Bluetooth di HP Anda sementara (agar jam tidak sibuk).</li>
                        <li>Buka menu <strong>Settings &gt; Bluetooth</strong> di jam tangan, matikan lalu nyalakan lagi.</li>
                        <li>Refresh halaman browser ini (tekan F5).</li>
                        <li>Pastikan jam tangan berada sangat dekat dengan Laptop/PC.</li>
                      </ul>
                    </div>
                  </div>
                )}
                
                <p className="text-[10px] text-gray-400 max-w-xs leading-relaxed">
                  Catatan: Untuk koneksi Bluetooth asli, pastikan Bluetooth aktif dan buka aplikasi ini di <strong>Tab Baru</strong> jika tombol tidak merespon.
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Stats */}
            <div className="lg:col-span-2 space-y-8">
              {/* Quick Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard 
                  icon={<Activity className="text-orange-500" />} 
                  label="Langkah" 
                  value={stats.steps.toLocaleString()} 
                  unit="Langkah"
                  color="bg-orange-50"
                />
                <StatCard 
                  icon={<Heart className="text-red-500" />} 
                  label="Detak Jantung" 
                  value={stats.heartRate} 
                  unit="BPM"
                  color="bg-red-50"
                />
                <StatCard 
                  icon={<Moon className="text-indigo-500" />} 
                  label="Tidur" 
                  value={stats.sleepHours} 
                  unit="Jam"
                  color="bg-indigo-50"
                />
                <StatCard 
                  icon={<Flame className="text-amber-500" />} 
                  label="Kalori" 
                  value={stats.calories} 
                  unit="Kcal"
                  color="bg-amber-50"
                />
              </div>

              {/* Main Chart */}
              <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div>
                    <CardTitle className="text-xl font-bold">Aktivitas Hari Ini</CardTitle>
                    <CardDescription>Tren langkah dan detak jantung</CardDescription>
                  </div>
                  <Tabs defaultValue="steps" className="w-[200px]">
                    <TabsList className="grid w-full grid-cols-2 bg-gray-50 rounded-xl p-1">
                      <TabsTrigger value="steps" className="rounded-lg text-xs">Langkah</TabsTrigger>
                      <TabsTrigger value="hr" className="rounded-lg text-xs">Detak Jantung</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </CardHeader>
                <CardContent className="h-[350px] pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={MOCK_CHART_DATA}>
                      <defs>
                        <linearGradient id="colorSteps" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#F97316" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#F97316" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                      <XAxis 
                        dataKey="time" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 12, fill: '#9CA3AF' }}
                        dy={10}
                      />
                      <YAxis 
                        hide 
                      />
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="steps" 
                        stroke="#F97316" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorSteps)" 
                        animationDuration={1500}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: AI & Device */}
            <div className="space-y-8">
              {/* AI Advice Card */}
              <Card className="border-none shadow-lg shadow-orange-100 rounded-3xl bg-gradient-to-br from-orange-500 to-orange-600 text-white overflow-hidden relative">
                <div className="absolute top-0 right-0 p-4 opacity-20">
                  <Sparkles size={80} />
                </div>
                <CardHeader>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="bg-white/20 text-white border-none backdrop-blur-sm">
                      AI Coach
                    </Badge>
                  </div>
                  <CardTitle className="text-2xl font-bold">Saran Kesehatan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 relative z-10">
                  {isLoadingAdvice ? (
                    <div className="space-y-3 py-4">
                      <div className="h-4 bg-white/20 rounded-full w-full animate-pulse" />
                      <div className="h-4 bg-white/20 rounded-full w-3/4 animate-pulse" />
                      <div className="h-4 bg-white/20 rounded-full w-5/6 animate-pulse" />
                    </div>
                  ) : (
                    <div className="text-orange-50 text-sm leading-relaxed prose prose-invert max-w-none">
                      <ReactMarkdown>{aiAdvice || "Menunggu data..."}</ReactMarkdown>
                    </div>
                  )}
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    onClick={fetchAiAdvice}
                    className="w-full bg-white text-orange-600 hover:bg-orange-50 rounded-xl font-bold py-5"
                  >
                    <RefreshCw className={`mr-2 h-4 w-4 ${isLoadingAdvice ? 'animate-spin' : ''}`} />
                    Perbarui Saran
                  </Button>
                </CardContent>
              </Card>

              {/* Device Status */}
              <Card className="border-none shadow-sm rounded-3xl bg-white">
                <CardHeader>
                  <CardTitle className="text-lg font-bold">Status Perangkat</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400">
                        <Watch size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-sm">Huawei Band 8</p>
                        <p className="text-xs text-green-500 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                          Terhubung
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm">{stats.battery}%</p>
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Baterai</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <Button variant="outline" className="w-full rounded-xl border-gray-100 text-gray-600 font-semibold py-5">
                      <Settings className="mr-2 h-4 w-4" />
                      Pengaturan Perangkat
                    </Button>
                    <Button variant="ghost" className="w-full rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50 font-semibold py-5">
                      Putuskan Koneksi
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      {/* Navigation Bar (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-100 px-8 py-4 flex items-center justify-between md:hidden">
        <NavIcon icon={<Activity size={24} />} active />
        <NavIcon icon={<Heart size={24} />} />
        <NavIcon icon={<Sparkles size={24} />} />
        <NavIcon icon={<User size={24} />} />
      </nav>
    </div>
  );
}

function StatCard({ icon, label, value, unit, color }: { icon: React.ReactNode, label: string, value: string | number, unit: string, color: string }) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white p-5 rounded-3xl shadow-sm border border-gray-50 space-y-3"
    >
      <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">{label}</p>
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-bold tracking-tight">{value}</span>
          <span className="text-[10px] text-gray-500 font-bold uppercase">{unit}</span>
        </div>
      </div>
    </motion.div>
  );
}

function NavIcon({ icon, active = false }: { icon: React.ReactNode, active?: boolean }) {
  return (
    <div className={`p-2 rounded-2xl transition-all ${active ? 'text-orange-500 bg-orange-50' : 'text-gray-400 hover:text-gray-600'}`}>
      {icon}
    </div>
  );
}
