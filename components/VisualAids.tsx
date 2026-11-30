import React, { useState, useRef, useEffect } from 'react';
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
  Printer, 
  Palette, 
  Download, 
  PanelRightOpen, 
  PanelRightClose, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  MousePointerClick,
  Trash2,
  Edit3,
  Info,
  FolderOpen
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { ConceptMapNode, SavedConceptMap } from '../types';
import { getDefaultDemoConceptMaps } from '../utils/demoSeed';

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
    description: 'Visualize relationships between concepts from your notes.',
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
  0: { fontSize: 22, color: '#ffffff', bgColor: '#4f46e5', borderColor: '#4338ca', borderWidth: 2 }, // Root
  1: { fontSize: 16, color: '#1e293b', bgColor: '#f1f5f9', borderColor: '#cbd5e1', borderWidth: 1 }, // Level 1
  2: { fontSize: 14, color: '#475569', bgColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1 }, // Level 2
  3: { fontSize: 13, color: '#64748b', bgColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1 }, // Level 3+
};

const COLOR_PALETTE = [
  '#4f46e5', // Indigo
  '#2563eb', // Blue
  '#059669', // Emerald
  '#ea580c', // Orange
  '#db2777', // Pink
  '#7c3aed', // Violet
  '#1e293b', // Slate
  '#f1f5f9', // Light Slate
  '#ffffff', // White
];

// --- Tree Helpers ---

const createNodeId = () => `node-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const ensureNodeIds = (node: any): ConceptMapNode => ({
  id: node?.id || createNodeId(),
  label: typeof node?.label === 'string' ? node.label : 'Concept',
  children: Array.isArray(node?.children) ? node.children.map(ensureNodeIds) : undefined,
});

const getTreeDepth = (node: ConceptMapNode | null | undefined): number => {
  if (!node || !node.children || node.children.length === 0) {
    return 1;
  }
  return 1 + Math.max(...node.children.map((child) => getTreeDepth(child)));
};

const countNodes = (node: ConceptMapNode | null | undefined): number => {
  if (!node) return 0;
  return 1 + (node.children || []).reduce((acc, child) => acc + countNodes(child), 0);
};

const findNodeById = (node: ConceptMapNode, id: string): ConceptMapNode | null => {
  if (node.id === id) return node;
  if (!node.children) return null;
  for (const child of node.children) {
    const found = findNodeById(child, id);
    if (found) return found;
  }
  return null;
};

const updateNodeLabelInTree = (node: ConceptMapNode, id: string, label: string): ConceptMapNode => {
  if (node.id === id) {
    return { ...node, label };
  }
  if (!node.children) return node;
  return {
    ...node,
    children: node.children.map(child => updateNodeLabelInTree(child, id, label)),
  };
};

const addChildNodeInTree = (node: ConceptMapNode, parentId: string, newNode: ConceptMapNode): ConceptMapNode => {
  if (node.id === parentId) {
    return {
      ...node,
      children: [...(node.children || []), newNode],
    };
  }
  if (!node.children) return node;
  return {
    ...node,
    children: node.children.map(child => addChildNodeInTree(child, parentId, newNode)),
  };
};

const deleteNodeInTree = (node: ConceptMapNode, targetId: string): ConceptMapNode => {
  if (!node.children) return node;
  return {
    ...node,
    children: node.children
      .filter(child => child.id !== targetId)
      .map(child => deleteNodeInTree(child, targetId)),
  };
};

const VisualAids: React.FC = () => {
  const [savedMaps, setSavedMaps] = useState<SavedConceptMap[]>(() => {
    try {
      const saved = localStorage.getItem('ek_concept_maps');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return getDefaultDemoConceptMaps();
  });

  useEffect(() => {
    localStorage.setItem('ek_concept_maps', JSON.stringify(savedMaps));
  }, [savedMaps]);

  const [activeFeature, setActiveFeature] = useState<FeatureConfig | null>(null);
  const [activeMapId, setActiveMapId] = useState<string | null>(null);
  const [step, setStep] = useState<'idle' | 'source-select' | 'permission-check' | 'camera' | 'preview' | 'analyzing' | 'result'>('idle');
  const [sourceType, setSourceType] = useState<'camera' | 'gallery' | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null); 
  const [analysisData, setAnalysisData] = useState<any>(null); 
  const [rawText, setRawText] = useState<string>(''); 
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  
  const [exportingAction, setExportingAction] = useState<'pdf' | 'photo' | null>(null);

  const [showStylePanel, setShowStylePanel] = useState(true); 
  const [mindMapStyles, setMindMapStyles] = useState<Record<number, LevelStyle>>(DEFAULT_LEVEL_STYLES);
  const [maxDepth, setMaxDepth] = useState(3);
  const [activeStyleLevel, setActiveStyleLevel] = useState<number | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [zoomInputValue, setZoomInputValue] = useState("100%");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const resultContainerRef = useRef<HTMLDivElement>(null); 
  const captureTargetRef = useRef<HTMLDivElement>(null);  

  const activeSavedMap = savedMaps.find(m => m.id === activeMapId) || null;
  const selectedNode = analysisData?.root && selectedNodeId ? findNodeById(analysisData.root, selectedNodeId) : null;
  
  const handleCardClick = (feature: FeatureConfig) => {
    setActiveFeature(feature);
    setActiveMapId(null);
    setStep('source-select');
    setError(null);
    setAiNotice(null);
    setAnalysisData(null);
    setRawText('');
    setMindMapStyles(DEFAULT_LEVEL_STYLES); 
    setShowStylePanel(true);
    setActiveStyleLevel(null);
    setSelectedNodeId(null);
    setTransform({ x: 0, y: 0, scale: 1 }); 
  };

  const openSavedConceptMap = (map: SavedConceptMap) => {
    const mindmapFeature = FEATURES.find(f => f.id === 'mindmap')!;
    const rootWithIds = ensureNodeIds(map.root);
    const depth = getTreeDepth(rootWithIds);

    setActiveFeature(mindmapFeature);
    setActiveMapId(map.id);
    setAnalysisData({ root: rootWithIds });
    setMaxDepth(depth);
    setMindMapStyles(prev => {
      const next = { ...DEFAULT_LEVEL_STYLES, ...prev };
      for (let i = 0; i < depth; i++) {
        if (!next[i]) next[i] = { ...DEFAULT_LEVEL_STYLES[3], fontSize: Math.max(11, 14 - (i - 3)) };
      }
      return next;
    });
    setSelectedNodeId(rootWithIds.id);
    setActiveStyleLevel(0);
    setShowStylePanel(true);
    setTransform({ x: 0, y: 0, scale: 1 });
    setError(null);
    setAiNotice(null);
    setStep('result');
  };

  const createBlankConceptMap = () => {
    const newMap: SavedConceptMap = {
      id: `map-${Date.now()}`,
      title: 'Untitled Concept Map',
      courseLabel: 'GENERAL',
      updatedAt: new Date().toISOString(),
      root: {
        id: createNodeId(),
        label: 'Central Topic',
        children: [
          { id: createNodeId(), label: 'Key Concept 1' },
          { id: createNodeId(), label: 'Key Concept 2' },
        ],
      },
    };
    setSavedMaps(prev => [newMap, ...prev]);
    openSavedConceptMap(newMap);
  };

  const deleteSavedConceptMap = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSavedMaps(prev => prev.filter(m => m.id !== id));
    if (activeMapId === id) {
      resetAll();
    }
  };

  const persistRootUpdate = (nextRoot: ConceptMapNode) => {
    setAnalysisData({ root: nextRoot });
    const depth = getTreeDepth(nextRoot);
    setMaxDepth(depth);
    setMindMapStyles(prev => {
      const next = { ...prev };
      for (let i = 0; i < depth; i++) {
        if (!next[i]) next[i] = { ...DEFAULT_LEVEL_STYLES[3], fontSize: Math.max(11, 14 - (i - 3)) };
      }
      return next;
    });

    if (activeMapId) {
      setSavedMaps(prev => prev.map(m => (
        m.id === activeMapId
          ? { ...m, root: nextRoot, updatedAt: new Date().toISOString() }
          : m
      )));
    }
  };

  const handleUpdateSelectedNodeLabel = (newLabel: string) => {
    if (!analysisData?.root || !selectedNodeId) return;
    const nextRoot = updateNodeLabelInTree(analysisData.root, selectedNodeId, newLabel);
    persistRootUpdate(nextRoot);
  };

  const handleAddChildToSelected = () => {
    if (!analysisData?.root || !selectedNodeId) return;
    const childNode: ConceptMapNode = {
      id: createNodeId(),
      label: 'New Subtopic',
    };
    const nextRoot = addChildNodeInTree(analysisData.root, selectedNodeId, childNode);
    persistRootUpdate(nextRoot);
    setSelectedNodeId(childNode.id);
    setActiveStyleLevel(prev => (prev !== null ? prev + 1 : 1));
  };

  const handleDeleteSelectedNode = () => {
    if (!analysisData?.root || !selectedNodeId || analysisData.root.id === selectedNodeId) return;
    const nextRoot = deleteNodeInTree(analysisData.root, selectedNodeId);
    persistRootUpdate(nextRoot);
    setSelectedNodeId(nextRoot.id);
    setActiveStyleLevel(0);
  };

  const handleUpdateMapMeta = (field: 'title' | 'courseLabel', value: string) => {
    if (!activeMapId) return;
    setSavedMaps(prev => prev.map(m => (
      m.id === activeMapId
        ? { ...m, [field]: value, updatedAt: new Date().toISOString() }
        : m
    )));
  };

  const handleSourceSelect = (type: 'camera' | 'gallery') => {
    setSourceType(type);
    setAiNotice(null);
    setError(null);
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
    setActiveMapId(null);
    setStep('idle');
    setCapturedImage(null);
    setAnalysisData(null);
    setRawText('');
    setPermissionGranted(false);
    setError(null);
    setAiNotice(null);
    setActiveStyleLevel(null);
    setSelectedNodeId(null);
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
    setAiNotice(null);
    setError(null);
    if (sourceType === 'gallery') {
      setStep('source-select');
      return;
    }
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
        setAiNotice(null);
        setError(null);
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
    setAiNotice(null);

    try {
      const base64Data = capturedImage.split(',')[1];
      const mimeType = capturedImage.substring(capturedImage.indexOf(':') + 1, capturedImage.indexOf(';'));

      const response = await fetch('/api/ai/generate-visual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType,
          prompt: activeFeature.prompt,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        setAiNotice(
          payload?.error ||
            'AI visual generation is currently unavailable because no API key is configured. You can still edit any saved Concept Map or build a new one manually.'
        );
        setStep('preview');
        return;
      }

      const text = payload.text || "";
      setRawText(text);

      try {
        const jsonStr = text.replace(/```json|```/g, '').trim();
        const data = JSON.parse(jsonStr);

        if (activeFeature.id === 'mindmap' && data.root) {
          const rootWithIds = ensureNodeIds(data.root);
          const newMap: SavedConceptMap = {
            id: `map-${Date.now()}`,
            title: rootWithIds.label || 'Generated Concept Map',
            courseLabel: 'AI NOTES',
            updatedAt: new Date().toISOString(),
            root: rootWithIds,
          };
          setSavedMaps(prev => [newMap, ...prev]);
          setActiveMapId(newMap.id);
          setAnalysisData({ root: rootWithIds });
          setSelectedNodeId(rootWithIds.id);
          setActiveStyleLevel(0);

          const depth = getTreeDepth(rootWithIds);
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
        } else {
          setAnalysisData(data);
        }
      } catch (parseError) {
        console.warn("JSON Parse failed, falling back to raw text", parseError);
        setAnalysisData(null); 
      }

      setStep('result');
    } catch (err) {
      console.error("Visual Generation Error:", err);
      setAiNotice("AI visual generation could not be completed right now. You can still open and edit any saved Concept Map offline.");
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

    pdf.save(`${activeSavedMap?.title || activeFeature?.id || 'visual'}_result.pdf`);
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
    link.download = `${activeSavedMap?.title || activeFeature?.id || 'visual'}_result.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    
    setExportingAction(null);
  };

  const updateStyle = (level: number, property: keyof LevelStyle, value: any) => {
    setMindMapStyles(prev => ({
      ...prev,
      [level]: { ...(prev[level] || DEFAULT_LEVEL_STYLES[3]), [property]: value }
    }));
  };

  // --- Rendering Functions ---

  const renderMindMapNode = (node: ConceptMapNode, level: number = 0) => {
    const style = mindMapStyles[level] || DEFAULT_LEVEL_STYLES[3];
    const isSelected = selectedNodeId === node.id;

    return (
      <div className="flex flex-col items-center">
        <div 
          className={`px-4 py-2 rounded-lg shadow-sm border text-center max-w-[220px] relative z-10 transition-all cursor-pointer hover:shadow-md ${
            isSelected ? 'ring-2 ring-indigo-500 ring-offset-2' : ''
          }`}
          style={{
            backgroundColor: style.bgColor,
            color: style.color,
            borderColor: style.borderColor,
            borderWidth: style.borderWidth,
            fontSize: `${style.fontSize}px`,
            fontWeight: level === 0 ? 'bold' : level === 1 ? '600' : 'normal'
          }}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedNodeId(node.id);
            setActiveStyleLevel(level);
            setShowStylePanel(true);
          }}
        >
          {node.label || 'Untitled'}
        </div>
        {node.children && node.children.length > 0 && (
          <div className="flex items-start justify-center mt-6 relative gap-5">
             {node.children.map((child) => (
               <div key={child.id} className="relative flex flex-col items-center">
                 <div className="w-px h-6 bg-slate-300 -mt-6 mb-0 absolute top-0"></div>
                 {renderMindMapNode(child, level + 1)}
               </div>
             ))}
          </div>
        )}
      </div>
    );
  };

  const renderMindMap = (data: { root: ConceptMapNode }) => {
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
          <p className="text-slate-500 mt-1">Build editable concept maps or turn notes into timelines and flashcards.</p>
        </div>
        <div className="flex items-center gap-3">
          {step === 'idle' && (
            <button
              onClick={createBlankConceptMap}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 font-medium text-sm shadow-sm transition-colors active:scale-95"
            >
              <Plus size={18} />
              <span>New Concept Map</span>
            </button>
          )}
          {activeFeature && (
             <button onClick={resetAll} className="text-sm font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors">
               <X size={16} /> Exit Feature
             </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-8 relative">
        {step === 'idle' && (
           <div className="max-w-5xl mx-auto space-y-10 pb-6">
              {/* Saved & Editable Concept Maps Library */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <FolderOpen size={18} className="text-indigo-600" />
                      Editable Concept Maps
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Click any concept map to edit nodes, add branches, customize styles, or export to PDF/PNG.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {savedMaps.map((map) => (
                    <div
                      key={map.id}
                      onClick={() => openSavedConceptMap(map)}
                      className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group flex flex-col justify-between min-h-[156px]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                            {map.courseLabel}
                          </span>
                          <button
                            onClick={(e) => deleteSavedConceptMap(e, map.id)}
                            className="p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                            title="Delete concept map"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-slate-800 group-hover:text-indigo-700 transition-colors line-clamp-2">
                          {map.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1.5">
                          Root: <span className="font-medium text-slate-700">{map.root.label}</span>
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                        <span>{countNodes(map.root)} nodes</span>
                        <span className="font-semibold text-indigo-600 flex items-center gap-1">
                          <Edit3 size={12} /> Open Editor
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* AI Photo-to-Visual Generators */}
              <section>
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-slate-800">Generate from Notes (AI)</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Scan textbook pages or lecture slides to automatically create study visuals.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
              </section>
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
              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-medium">
                  {error}
                </div>
              )}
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
              {aiNotice && (
                <div className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-2.5 text-xs leading-relaxed font-medium">
                    <Info size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                    <span>{aiNotice}</span>
                  </div>
                  {savedMaps.length > 0 && (
                    <button
                      onClick={() => openSavedConceptMap(savedMaps[0])}
                      className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition-colors"
                    >
                      Open Sample Map
                    </button>
                  )}
                </div>
              )}

              <div className="flex-1 relative bg-slate-900 rounded-xl overflow-hidden shadow-lg mb-6 min-h-[260px]">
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

        {step === 'result' && (analysisData || rawText) && (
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
                   {activeFeature?.id === 'mindmap' && analysisData?.root && renderMindMap(analysisData)}
                   {activeFeature?.id === 'timeline' && Array.isArray(analysisData) && renderTimeline(analysisData)}
                   {activeFeature?.id === 'flashcards' && Array.isArray(analysisData) && renderFlashcards(analysisData)}
                   {!analysisData && rawText && (
                     <div className="p-8 max-w-3xl mx-auto whitespace-pre-wrap text-sm text-slate-700">
                       {rawText}
                     </div>
                   )}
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
                   <button
                     onClick={() => (capturedImage && !activeMapId ? setStep('preview') : resetAll())}
                     className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 font-bold hover:bg-slate-50 text-sm"
                   >
                      Back
                   </button>
                   {activeSavedMap && (
                     <span className="text-xs text-slate-400 font-medium hidden sm:inline px-2">
                       Changes auto-saved locally
                     </span>
                   )}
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

        {/* Floating Node & Style Editor Panel for Mind Maps */}
        {step === 'result' && activeFeature?.id === 'mindmap' && showStylePanel && (
           <div className="absolute top-8 right-8 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-right-4 z-20">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                 <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                   <Palette size={14} className="text-indigo-600" /> Concept Map Editor
                 </h3>
                 <button onClick={() => setShowStylePanel(false)} className="text-slate-400 hover:text-slate-600"><X size={14}/></button>
              </div>
              
              <div className="p-4 overflow-y-auto max-h-[65vh] space-y-5">
                 {/* Map Title & Course */}
                 {activeSavedMap && (
                   <div className="space-y-2 pb-4 border-b border-slate-100">
                     <div>
                       <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Map Title</label>
                       <input
                         type="text"
                         value={activeSavedMap.title}
                         onChange={(e) => handleUpdateMapMeta('title', e.target.value)}
                         className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                       />
                     </div>
                     <div>
                       <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Course</label>
                       <input
                         type="text"
                         value={activeSavedMap.courseLabel}
                         onChange={(e) => handleUpdateMapMeta('courseLabel', e.target.value)}
                         className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                       />
                     </div>
                   </div>
                 )}

                 {activeStyleLevel === null || !selectedNode ? (
                    <div className="text-center py-4 text-slate-400 text-xs">
                       <MousePointerClick size={24} className="mx-auto mb-2 opacity-50" />
                       Click any node on the canvas to edit its label, add branches, or adjust its style.
                    </div>
                 ) : (
                    <div className="space-y-4">
                       {/* Node Content Controls */}
                       <div className="space-y-2 pb-4 border-b border-slate-100">
                          <label className="text-[11px] font-bold text-slate-500 uppercase block">Selected Node Text</label>
                          <input
                            type="text"
                            value={selectedNode.label}
                            onChange={(e) => handleUpdateSelectedNodeLabel(e.target.value)}
                            className="w-full px-3 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            placeholder="Node label..."
                          />
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={handleAddChildToSelected}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                            >
                              <Plus size={14} /> Add Child
                            </button>
                            {analysisData?.root?.id !== selectedNode.id && (
                              <button
                                onClick={handleDeleteSelectedNode}
                                className="py-1.5 px-2.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                                title="Delete selected node"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                       </div>

                       {/* Style Controls */}
                       <div>
                          <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Level {activeStyleLevel} Color</label>
                          <div className="grid grid-cols-5 gap-2">
                             {COLOR_PALETTE.map(c => (
                                <button 
                                  key={c}
                                  onClick={() => updateStyle(activeStyleLevel, 'bgColor', c)}
                                  className={`w-8 h-8 rounded-full border border-slate-200 shadow-sm transition-transform hover:scale-110 ${(mindMapStyles[activeStyleLevel] || DEFAULT_LEVEL_STYLES[3]).bgColor === c ? 'ring-2 ring-offset-1 ring-indigo-500' : ''}`}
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
                                  className={`w-8 h-8 rounded-full border border-slate-200 shadow-sm transition-transform hover:scale-110 ${(mindMapStyles[activeStyleLevel] || DEFAULT_LEVEL_STYLES[3]).color === c ? 'ring-2 ring-offset-1 ring-indigo-500' : ''}`}
                                  style={{backgroundColor: c}}
                                />
                             ))}
                          </div>
                       </div>

                       <div>
                          <div className="flex justify-between mb-1">
                             <label className="text-xs font-bold text-slate-500 uppercase">Font Size</label>
                             <span className="text-xs font-mono text-slate-600">{(mindMapStyles[activeStyleLevel] || DEFAULT_LEVEL_STYLES[3]).fontSize}px</span>
                          </div>
                          <input 
                            type="range" 
                            min="10" 
                            max="36" 
                            value={(mindMapStyles[activeStyleLevel] || DEFAULT_LEVEL_STYLES[3]).fontSize}
                            onChange={(e) => updateStyle(activeStyleLevel, 'fontSize', parseInt(e.target.value))}
                            className="w-full accent-indigo-600 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                          />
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