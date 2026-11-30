import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  GitBranch, 
  Activity, 
  FileDigit, 
  Plus, 
  Camera, 
  Upload, 
  X, 
  Check, 
  RefreshCw, 
  Lock, 
  Smartphone, 
  FileText, 
  Printer, 
  Image as ImageIcon, 
  ChevronRight, 
  Palette, 
  Settings2, 
  Download, 
  Minus, 
  PanelRightOpen, 
  PanelRightClose, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  MousePointerClick 
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

// --- Types ---

type FeatureType = 'mindmap' | 'timeline' | 'flashcards';

interface FeatureConfig {
  id: FeatureType;
  title: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  description: string;
  prompt: string;
}

interface LevelStyle {
  fontSize: number;
  color: string;
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
}

// --- Feature Configuration & Prompts ---

const FEATURES: FeatureConfig[] = [
  {
    id: 'mindmap',
    title: 'Mind Map Generator',
    icon: GitBranch,
    color: 'text-purple-600',
    bg: 'bg-purple-100',
    description: 'Visualize relationships between concepts.',
    prompt: `Analyze the attached image (notes/textbook). Extract the main topic and hierarchical sub-topics. 
    Return strictly a JSON object with this structure: 
    { "root": { "label": "Main Topic", "children": [ { "label": "Subtopic", "children": [...] } ] } }`
  },
  {
    id: 'timeline',
    title: 'History Timeline',
    icon: Activity,
    color: 'text-blue-600',
    bg: 'bg-blue-100',
    description: 'Auto-generate chronological events.',
    prompt: `Analyze the text in this image. Identify dates and events. 
    Return strictly a JSON array of objects: 
    [{ "date": "YYYY", "title": "Event Name", "description": "Short summary" }] 
    Sort chronologically.`
  },
  {
    id: 'flashcards',
    title: 'Visual Flashcards',
    icon: FileDigit,
    color: 'text-green-600',
    bg: 'bg-green-100',
    description: 'Turn notes into study cards.',
    prompt: `Analyze the image. Identify key terms and definitions. 
    Return strictly a JSON array of objects: 
    [{ "front": "Term/Question", "back": "Definition/Answer" }]`
  }
];

// --- Default Styles ---

const DEFAULT_LEVEL_STYLES: Record<number, LevelStyle> = {
  0: { fontSize: 24, color: '#ffffff', bgColor: '#4f46e5', borderColor: '#4338ca', borderWidth: 2 }, // Root
  1: { fontSize: 18, color: '#1e293b', bgColor: '#f1f5f9', borderColor: '#cbd5e1', borderWidth: 1 }, // Level 1
  2: { fontSize: 16, color: '#475569', bgColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1 }, // Level 2
  3: { fontSize: 14, color: '#64748b', bgColor: '#ffffff', borderColor: '#f1f5f9', borderWidth: 1 }, // Level 3+
};

const COLOR_PALETTE = [
  '#4f46e5', // Indigo
  '#2563eb', // Blue
  '#059669', // Emerald
  '#ea580c', // Orange
  '#db2777', // Pink
  '#7c3aed', // Violet
  '#1e293b', // Slate
  '#64748b', // Gray
  '#ffffff', // White
];

// --- Helper Functions ---

const getTreeDepth = (node: any): number => {
  if (!node || !node.children || node.children.length === 0) {
    return 1;
  }
  return 1 + Math.max(...node.children.map((child: any) => getTreeDepth(child)));
};

const VisualAids: React.FC = () => {
  const [activeFeature, setActiveFeature] = useState<FeatureConfig | null>(null);
  const [step, setStep] = useState<'idle' | 'source-select' | 'permission-check' | 'camera' | 'preview' | 'analyzing' | 'result'>('idle');
  const [sourceType, setSourceType] = useState<'camera' | 'gallery' | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null); 
  const [analysisData, setAnalysisData] = useState<any>(null); 
  const [rawText, setRawText] = useState<string>(''); 
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [exportingAction, setExportingAction] = useState<'pdf' | 'photo' | null>(null);

  const [showStylePanel, setShowStylePanel] = useState(true); 
  const [mindMapStyles, setMindMapStyles] = useState<Record<number, LevelStyle>>(DEFAULT_LEVEL_STYLES);
  const [maxDepth, setMaxDepth] = useState(3);
  const [activeStyleLevel, setActiveStyleLevel] = useState<number | null>(null);

  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [zoomInputValue, setZoomInputValue] = useState("100%");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const resultContainerRef = useRef<HTMLDivElement>(null); 
  const resultContentRef = useRef<HTMLDivElement>(null);   
  const captureTargetRef = useRef<HTMLDivElement>(null);  
  
  const handleCardClick = (feature: FeatureConfig) => {
    setActiveFeature(feature);
    setStep('source-select');
    setError(null);
    setAnalysisData(null);
    setRawText('');
    setMindMapStyles(DEFAULT_LEVEL_STYLES); 
    setShowStylePanel(true);
    setActiveStyleLevel(null);
    setTransform({ x: 0, y: 0, scale: 1 }); 
  };

  const handleSourceSelect = (type: 'camera' | 'gallery') => {
    setSourceType(type);
    setStep('permission-check');
  };

  const handlePermissionGrant = async () => {
    if (sourceType === 'camera') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
        streamRef.current = stream;
        setPermissionGranted(true);
        setStep('camera');
      } catch (err) {
        console.error(err);
        setError("Camera permission denied. Please check settings.");
      }
    } else {
      setPermissionGranted(true);
      if (fileInputRef.current) fileInputRef.current.click();
    }
  };

  const resetAll = () => {
    setActiveFeature(null);
    setStep('idle');
    setCapturedImage(null);
    setAnalysisData(null);
    setRawText('');
    setPermissionGranted(false);
    setError(null);
    setActiveStyleLevel(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    setZoomInputValue(`${Math.round(transform.scale * 100)}%`);
  }, [transform.scale]);

  const handleZoomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setZoomInputValue(e.target.value);
  };

  const handleZoomInputBlur = () => {
    let value = parseFloat(zoomInputValue.replace(/[^0-9.]/g, ''));
    if (isNaN(value)) {
      setZoomInputValue(`${Math.round(transform.scale * 100)}%`);
      return;
    }
    value = Math.max(10, Math.min(value, 500));
    setTransform(prev => ({ ...prev, scale: value / 100 }));
  };

  const handleZoomInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleZoomInputBlur();
      e.currentTarget.blur();
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) return;
    
    setIsDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    setTransform(prev => ({
      ...prev,
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (activeFeature?.id === 'mindmap') {
      const zoomSensitivity = 0.001;
      const delta = -e.deltaY * zoomSensitivity;
      const newScale = Math.min(Math.max(0.5, transform.scale + delta), 3);
      setTransform(prev => ({ ...prev, scale: newScale }));
    }
  };

  const zoomIn = () => setTransform(prev => ({ ...prev, scale: Math.min(prev.scale + 0.2, 3) }));
  const zoomOut = () => setTransform(prev => ({ ...prev, scale: Math.max(prev.scale - 0.2, 0.5) }));
  const resetZoom = () => setTransform({ x: 0, y: 0, scale: 1 });

  useEffect(() => {
    if (step === 'camera' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(console.error);
    }
    return () => {
      if (step !== 'camera' && streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, [step]);

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setCapturedImage(dataUrl);
        setStep('preview');
        if (streamRef.current) {
           streamRef.current.getTracks().forEach(track => track.stop());
           streamRef.current = null;
        }
      }
    }
  };

  const retakePhoto = async () => {
    setCapturedImage(null);
    setStep('camera');
    try {
       const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
       streamRef.current = stream;
    } catch (err) {
      setError("Could not restart camera.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedImage(reader.result as string);
        setStep('preview');
      };
      reader.readAsDataURL(file);
    } else {
      setStep('source-select');
    }
  };

  const analyzeImage = async () => {
    if (!capturedImage || !activeFeature) return;

    setStep('analyzing');
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const base64Data = capturedImage.split(',')[1];
      const mimeType = capturedImage.substring(capturedImage.indexOf(':') + 1, capturedImage.indexOf(';'));

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview', 
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType } },
            { text: activeFeature.prompt }
          ]
        },
        config: {
          responseMimeType: 'application/json' 
        }
      });

      const text = response.text || "";
      setRawText(text);

      try {
        const jsonStr = text.replace(/```json|```/g, '').trim();
        const data = JSON.parse(jsonStr);
        setAnalysisData(data);
        
        if (activeFeature.id === 'mindmap' && data.root) {
          const depth = getTreeDepth(data.root);
          setMaxDepth(depth);
          
          setMindMapStyles(prev => {
            const newStyles = { ...prev };
            for (let i = 0; i < depth; i++) {
              if (!newStyles[i]) {
                newStyles[i] = { ...DEFAULT_LEVEL_STYLES[3], fontSize: Math.max(10, 14 - (i - 3)) };
              }
            }
            return newStyles;
          });
        }
      } catch (parseError) {
        console.warn("JSON Parse failed, falling back to raw text", parseError);
        setAnalysisData(null); 
      }

      setStep('result');
    } catch (err) {
      console.error("Gemini Error:", err);
      setError("Analysis failed. Please try again.");
      setStep('preview');
    }
  };

  const captureResult = async (): Promise<HTMLCanvasElement | null> => {
    if (!captureTargetRef.current) return null;
    
    try {
      const cloneContainer = document.createElement('div');
      Object.assign(cloneContainer.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: 'auto',
        height: 'auto',
        overflow: 'visible',
        zIndex: '-9999',
        pointerEvents: 'none',
        opacity: '0',
        background: '#fff' 
      });
      document.body.appendChild(cloneContainer);

      const clone = captureTargetRef.current.cloneNode(true) as HTMLElement;
      clone.style.transform = 'none';
      clone.style.margin = '0';
      clone.style.display = 'inline-block'; 
      
      cloneContainer.appendChild(clone);

      await new Promise(r => setTimeout(r, 150));

      const canvas = await html2canvas(clone, {
        scale: 2, 
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: clone.scrollWidth + 60, 
        height: clone.scrollHeight + 60,
        windowWidth: clone.scrollWidth + 100,
        windowHeight: clone.scrollHeight + 100,
      });

      document.body.removeChild(cloneContainer);
      
      return canvas;
    } catch (err) {
      console.error("Capture failed", err);
      return null;
    }
  };

  const handleDownloadPDF = async () => {
    setExportingAction('pdf');
    await new Promise(r => setTimeout(r, 50));

    const canvas = await captureResult();
    if (!canvas) {
      setExportingAction(null);
      return;
    }

    const imgData = canvas.toDataURL('image/png'); 
    
    const orientation = canvas.width > canvas.height ? 'l' : 'p';
    
    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: 'a4'
    });

    const pdfPageWidth = pdf.internal.pageSize.getWidth();
    const pdfPageHeight = pdf.internal.pageSize.getHeight();
    
    const margin = 10;
    const availableWidth = pdfPageWidth - (margin * 2);
    const availableHeight = pdfPageHeight - (margin * 2);

    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = imgWidth / imgHeight;
    
    const imgDisplayWidth = availableWidth;
    const imgDisplayHeight = imgDisplayWidth / ratio;

    let heightLeft = imgDisplayHeight;
    let position = 0; 

    pdf.addImage(imgData, 'PNG', margin, margin, imgDisplayWidth, imgDisplayHeight);
    heightLeft -= availableHeight;

    while (heightLeft > 0) {
      position -= availableHeight; 
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', margin, margin + position, imgDisplayWidth, imgDisplayHeight);
      heightLeft -= availableHeight;
    }

    pdf.save(`${activeFeature?.id}_result.pdf`);
    setExportingAction(null);
  };

  const handleDownloadPhoto = async () => {
    setExportingAction('photo');
    await new Promise(r => setTimeout(r, 50));

    const canvas = await captureResult();
    if (!canvas) {
      setExportingAction(null);
      return;
    }

    const link = document.createElement('a');
    link.download = `${activeFeature?.id}_result.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    
    setExportingAction(null);
  };

  const updateStyle = (level: number, property: keyof LevelStyle, value: any) => {
    setMindMapStyles(prev => ({
      ...prev,
      [level]: { ...prev[level], [property]: value }
    }));
  };

  // --- Rendering Functions ---

  const renderMindMapNode = (node: any, level: number = 0) => {
    const style = mindMapStyles[level] || DEFAULT_LEVEL_STYLES[3];
    return (
      <div className="flex flex-col items-center">
        <div 
          className="px-4 py-2 rounded-lg shadow-sm border text-center max-w-[200px] relative z-10 transition-all cursor-pointer hover:shadow-md"
          style={{
            backgroundColor: style.bgColor,
            color: style.color,
            borderColor: style.borderColor,
            borderWidth: style.borderWidth,
            fontSize: `${style.fontSize}px`,
            fontWeight: level === 0 ? 'bold' : 'normal'
          }}
          onClick={(e) => {
            e.stopPropagation();
            setActiveStyleLevel(level);
          }}
        >
          {node.label}
        </div>
        {node.children && node.children.length > 0 && (
          <div className="flex items-start justify-center mt-6 relative gap-4">
             {/* Connector lines logic could go here in a more advanced svg overlay */}
             {node.children.map((child: any, idx: number) => (
               <div key={idx} className="relative flex flex-col items-center">
                 <div className="w-px h-6 bg-slate-300 -mt-6 mb-0 absolute top-0"></div>
                 {renderMindMapNode(child, level + 1)}
               </div>
             ))}
          </div>
        )}
      </div>
    );
  };

  const renderMindMap = (data: any) => {
    return (
      <div className="inline-block p-12 min-w-full">
         <div className="flex justify-center">
           {renderMindMapNode(data.root)}
         </div>
      </div>
    );
  };

  const renderTimeline = (data: any[]) => {
    return (
      <div className="p-8 max-w-2xl mx-auto bg-white min-h-[500px]">
        <h2 className="text-2xl font-bold text-center mb-8 text-slate-800 border-b pb-4">Timeline</h2>
        <div className="relative border-l-2 border-indigo-200 ml-3 space-y-8 pl-8 py-2">
           {data.map((item, idx) => (
             <div key={idx} className="relative">
               <div className="absolute -left-[41px] top-1.5 w-5 h-5 rounded-full border-4 border-white bg-indigo-600 shadow-sm"></div>
               <span className="text-sm font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded mb-1 inline-block">
                 {item.date}
               </span>
               <h3 className="text-lg font-bold text-slate-800">{item.title}</h3>
               <p className="text-slate-600 text-sm mt-1 leading-relaxed">{item.description}</p>
             </div>
           ))}
        </div>
      </div>
    );
  };

  const renderFlashcards = (data: any[]) => {
    return (
       <div className="p-8 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
         {data.map((card, idx) => (
           <div key={idx} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between min-h-[160px]">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Front</span>
                <p className="font-bold text-slate-800 text-lg mt-1">{card.front}</p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Back</span>
                <p className="text-slate-600 mt-1">{card.back}</p>
              </div>
           </div>
         ))}
       </div>
    );
  };

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col bg-slate-50 relative">
      <header className="px-8 py-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-20">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Visual Aids</h1>
          <p className="text-slate-500 mt-1">Turn notes into mind maps, timelines, and flashcards.</p>
        </div>
        {activeFeature && (
           <button onClick={resetAll} className="text-sm font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1">
             <X size={16} /> Exit Feature
           </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-8 relative">
        {step === 'idle' && (
           <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
              {FEATURES.map(feature => (
                 <button 
                   key={feature.id}
                   onClick={() => handleCardClick(feature)}
                   className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg hover:border-indigo-200 transition-all text-left group"
                 >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 ${feature.bg} ${feature.color}`}>
                       <feature.icon size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-2">{feature.title}</h3>
                    <p className="text-sm text-slate-500">{feature.description}</p>
                 </button>
              ))}
           </div>
        )}

        {step === 'source-select' && (
           <div className="max-w-md mx-auto text-center pt-10 animate-in fade-in zoom-in-95">
             <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-6 ${activeFeature?.bg} ${activeFeature?.color}`}>
                {activeFeature && <activeFeature.icon size={32} />}
             </div>
             <h2 className="text-2xl font-bold text-slate-800 mb-2">{activeFeature?.title}</h2>
             <p className="text-slate-500 mb-8">Choose how you want to provide your notes.</p>
             
             <div className="grid grid-cols-2 gap-4">
                <button onClick={() => handleSourceSelect('camera')} className="p-6 bg-white border border-slate-200 rounded-xl hover:border-indigo-500 hover:text-indigo-600 transition-all group shadow-sm">
                   <Camera size={32} className="mx-auto mb-3 text-slate-400 group-hover:text-indigo-600" />
                   <span className="font-bold">Take Photo</span>
                </button>
                <button onClick={() => handleSourceSelect('gallery')} className="p-6 bg-white border border-slate-200 rounded-xl hover:border-indigo-500 hover:text-indigo-600 transition-all group shadow-sm">
                   <Upload size={32} className="mx-auto mb-3 text-slate-400 group-hover:text-indigo-600" />
                   <span className="font-bold">Upload Image</span>
                </button>
             </div>
           </div>
        )}

        {step === 'permission-check' && (
           <div className="max-w-md mx-auto text-center pt-10 animate-in fade-in zoom-in-95">
              <div className="w-16 h-16 bg-slate-100 rounded-full mx-auto flex items-center justify-center mb-6 text-slate-500">
                {sourceType === 'camera' ? <Camera size={32} /> : <Upload size={32} />}
              </div>
              <h2 className="text-xl font-bold text-slate-800 mb-2">
                {sourceType === 'camera' ? 'Camera Access Needed' : 'Access Photos'}
              </h2>
              <p className="text-slate-500 mb-8 px-4">
                 We need permission to access your {sourceType === 'camera' ? 'camera' : 'photo library'} to analyze your notes.
              </p>
              <button 
                onClick={handlePermissionGrant}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200"
              >
                Grant Permission
              </button>
           </div>
        )}

        {step === 'camera' && (
          <div className="max-w-2xl mx-auto h-[70vh] relative bg-black rounded-2xl overflow-hidden shadow-2xl animate-in fade-in">
             <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted></video>
             <canvas ref={canvasRef} className="hidden" />
             
             <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black/80 to-transparent flex justify-center items-center gap-8">
                <button onClick={resetAll} className="p-3 rounded-full bg-white/10 text-white backdrop-blur-sm hover:bg-white/20">
                   <X size={24} />
                </button>
                <button onClick={takePhoto} className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center">
                   <div className="w-14 h-14 bg-white rounded-full active:scale-90 transition-transform"></div>
                </button>
                <div className="w-12"></div> 
             </div>
          </div>
        )}

        {step === 'preview' && capturedImage && (
           <div className="max-w-3xl mx-auto h-full flex flex-col animate-in fade-in">
              <div className="flex-1 relative bg-slate-900 rounded-xl overflow-hidden shadow-lg mb-6">
                 <img src={capturedImage} alt="Preview" className="w-full h-full object-contain" />
              </div>
              
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
                 <button onClick={retakePhoto} className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2">
                   <RefreshCw size={18} /> Retake
                 </button>
                 <button 
                   onClick={analyzeImage}
                   className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-md flex items-center gap-2"
                 >
                   <Check size={18} /> Analyze & Generate
                 </button>
              </div>
           </div>
        )}

        {step === 'analyzing' && (
           <div className="flex flex-col items-center justify-center h-[60vh] animate-in fade-in">
              <div className="w-20 h-20 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
              <h2 className="text-xl font-bold text-slate-800">Analyzing Content...</h2>
              <p className="text-slate-500 mt-2">Extracting structure for your {activeFeature?.title}</p>
           </div>
        )}

        {step === 'result' && analysisData && (
          <div className="h-full flex flex-col relative">
             <div className="flex-1 relative bg-slate-100 rounded-xl overflow-hidden shadow-inner border border-slate-200"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onWheel={handleWheel}
                  ref={resultContainerRef}
             >
                <div 
                  ref={captureTargetRef}
                  style={{ 
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                    transformOrigin: 'center center',
                    cursor: isDragging ? 'grabbing' : 'grab',
                    display: 'inline-block',
                    minWidth: '100%',
                    minHeight: '100%',
                    transition: isDragging ? 'none' : 'transform 0.1s ease-out'
                  }}
                  className="bg-white"
                >
                   {activeFeature?.id === 'mindmap' && renderMindMap(analysisData)}
                   {activeFeature?.id === 'timeline' && renderTimeline(analysisData)}
                   {activeFeature?.id === 'flashcards' && renderFlashcards(analysisData)}
                </div>

                {/* Controls Overlay */}
                <div className="absolute bottom-4 left-4 flex gap-2">
                   <div className="bg-white rounded-lg shadow-md border border-slate-200 p-1 flex items-center">
                      <button onClick={zoomOut} className="p-2 hover:bg-slate-50 rounded text-slate-600"><ZoomOut size={18}/></button>
                      <div className="w-px h-6 bg-slate-200 mx-1"></div>
                      <input 
                        type="text" 
                        value={zoomInputValue}
                        onChange={handleZoomInputChange}
                        onBlur={handleZoomInputBlur}
                        onKeyDown={handleZoomInputKeyDown}
                        className="w-12 text-center text-xs font-bold text-slate-700 outline-none"
                      />
                      <div className="w-px h-6 bg-slate-200 mx-1"></div>
                      <button onClick={zoomIn} className="p-2 hover:bg-slate-50 rounded text-slate-600"><ZoomIn size={18}/></button>
                   </div>
                   <button onClick={resetZoom} className="bg-white p-2 rounded-lg shadow-md border border-slate-200 text-slate-600 hover:text-indigo-600" title="Reset View">
                     <Maximize size={18} />
                   </button>
                </div>

                {/* Right Panel Toggle (Mind Map Only) */}
                {activeFeature?.id === 'mindmap' && (
                  <button 
                    onClick={() => setShowStylePanel(!showStylePanel)}
                    className="absolute top-4 right-4 bg-white p-2 rounded-lg shadow-md border border-slate-200 text-slate-600 hover:text-indigo-600 z-10"
                  >
                    {showStylePanel ? <PanelRightClose size={20} /> : <PanelRightOpen size={20} />}
                  </button>
                )}
             </div>
             
             {/* Bottom Action Bar */}
             <div className="mt-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-2">
                   <button onClick={() => setStep('preview')} className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 font-bold hover:bg-slate-50 text-sm">
                      Back
                   </button>
                   {error && <span className="text-red-500 text-sm font-medium px-2">{error}</span>}
                </div>
                <div className="flex gap-3">
                   <button 
                     onClick={handleDownloadPDF}
                     disabled={!!exportingAction}
                     className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 shadow-md flex items-center gap-2 text-sm disabled:opacity-70"
                   >
                     {exportingAction === 'pdf' ? <RefreshCw size={16} className="animate-spin" /> : <Printer size={16} />}
                     Save PDF
                   </button>
                   <button 
                     onClick={handleDownloadPhoto}
                     disabled={!!exportingAction}
                     className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-md flex items-center gap-2 text-sm disabled:opacity-70"
                   >
                     {exportingAction === 'photo' ? <RefreshCw size={16} className="animate-spin" /> : <Download size={16} />}
                     Save Image
                   </button>
                </div>
             </div>
          </div>
        )}

        {/* Floating Style Panel for Mind Maps */}
        {step === 'result' && activeFeature?.id === 'mindmap' && showStylePanel && (
           <div className="absolute top-8 right-8 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-right-4 z-20">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                 <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                   <Palette size={14} className="text-indigo-600" /> Style Editor
                 </h3>
                 <button onClick={() => setShowStylePanel(false)} className="text-slate-400 hover:text-slate-600"><X size={14}/></button>
              </div>
              
              <div className="p-4 overflow-y-auto max-h-[60vh]">
                 {activeStyleLevel === null ? (
                    <div className="text-center py-4 text-slate-400 text-xs">
                       <MousePointerClick size={24} className="mx-auto mb-2 opacity-50" />
                       Click on a node to edit its style level.
                    </div>
                 ) : (
                    <div className="space-y-4">
                       <div>
                          <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Level {activeStyleLevel} Color</label>
                          <div className="grid grid-cols-5 gap-2">
                             {COLOR_PALETTE.map(c => (
                                <button 
                                  key={c}
                                  onClick={() => updateStyle(activeStyleLevel, 'bgColor', c)}
                                  className={`w-8 h-8 rounded-full border border-slate-200 shadow-sm transition-transform hover:scale-110 ${mindMapStyles[activeStyleLevel].bgColor === c ? 'ring-2 ring-offset-1 ring-indigo-500' : ''}`}
                                  style={{backgroundColor: c}}
                                />
                             ))}
                          </div>
                       </div>

                       <div>
                          <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Text Color</label>
                           <div className="grid grid-cols-5 gap-2">
                             {['#ffffff', '#1e293b'].map(c => (
                                <button 
                                  key={c}
                                  onClick={() => updateStyle(activeStyleLevel, 'color', c)}
                                  className={`w-8 h-8 rounded-full border border-slate-200 shadow-sm transition-transform hover:scale-110 ${mindMapStyles[activeStyleLevel].color === c ? 'ring-2 ring-offset-1 ring-indigo-500' : ''}`}
                                  style={{backgroundColor: c}}
                                />
                             ))}
                          </div>
                       </div>

                       <div>
                          <div className="flex justify-between mb-1">
                             <label className="text-xs font-bold text-slate-500 uppercase">Font Size</label>
                             <span className="text-xs font-mono text-slate-600">{mindMapStyles[activeStyleLevel].fontSize}px</span>
                          </div>
                          <input 
                            type="range" 
                            min="10" 
                            max="36" 
                            value={mindMapStyles[activeStyleLevel].fontSize}
                            onChange={(e) => updateStyle(activeStyleLevel, 'fontSize', parseInt(e.target.value))}
                            className="w-full accent-indigo-600 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                          />
                       </div>

                       <div className="pt-2 border-t border-slate-100">
                          <button 
                            onClick={() => setActiveStyleLevel(null)}
                            className="w-full py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-50 rounded"
                          >
                            Back to Selection
                          </button>
                       </div>
                    </div>
                 )}
              </div>
           </div>
        )}

        <input 
          type="file" 
          ref={fileInputRef} 
          accept="image/*" 
          className="hidden" 
          onChange={handleFileChange} 
        />
      </div>
    </div>
  );
};

export default VisualAids;