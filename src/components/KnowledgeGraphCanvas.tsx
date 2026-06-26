import React, { useEffect, useRef, useState } from 'react';

interface Node {
  id: number;
  label: string;
  type: 'module' | 'class' | 'table';
  size: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  desc: string;
}

interface Link {
  source: number;
  target: number;
  view: string[];
}

interface Particle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  speed: number;
  cx?: number;
  cy?: number;
}

interface KnowledgeGraphCanvasProps {
  view: 'flat' | 'module' | 'api' | 'data';
}

const KnowledgeGraphCanvas: React.FC<KnowledgeGraphCanvasProps> = ({ view }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [tooltip, setTooltip] = useState<{ show: boolean; label: string; desc: string; x: number; y: number }>({
    show: false,
    label: '',
    desc: '',
    x: 0,
    y: 0,
  });

  const nodesRef = useRef<Node[]>([
    { id: 1, label: 'backend/main.py', type: 'module', size: 10, x: 200, y: 100, vx: 0, vy: 0, desc: 'FastAPI Entry point loading routing systems' },
    { id: 2, label: 'backend/models.py', type: 'module', size: 9, x: 100, y: 250, vx: 0, vy: 0, desc: 'SQLAlchemy database tables definitions' },
    { id: 3, label: 'frontend/App.tsx', type: 'module', size: 10, x: 500, y: 150, vx: 0, vy: 0, desc: 'React components container for dashboard layouts' },
    { id: 4, label: 'AuthService', type: 'class', size: 8, x: 300, y: 200, vx: 0, vy: 0, desc: 'Handles JWT authorization tokens validations' },
    { id: 5, label: 'UserRouter', type: 'class', size: 8, x: 300, y: 80, vx: 0, vy: 0, desc: 'Exposes POST auth endpoints to external HTTP queries' },
    { id: 6, label: 'users_table', type: 'table', size: 7, x: 150, y: 350, vx: 0, vy: 0, desc: 'PostgreSQL storage mapping email/pass records' },
    { id: 7, label: 'WorkspaceManager', type: 'class', size: 8, x: 550, y: 300, vx: 0, vy: 0, desc: 'Reads and writes output files safely' }
  ]);

  const linksRef = useRef<Link[]>([
    { source: 1, target: 2, view: ['flat', 'module'] },
    { source: 1, target: 5, view: ['flat', 'api'] },
    { source: 5, target: 4, view: ['flat', 'api'] },
    { source: 3, target: 1, view: ['flat', 'module'] },
    { source: 2, target: 6, view: ['flat', 'data'] },
    { source: 4, target: 2, view: ['flat', 'data'] },
    { source: 3, target: 7, view: ['flat', 'module'] }
  ]);

  const particlesRef = useRef<Particle[]>([]);
  const activeNodeRef = useRef<Node | null>(null);

  // Layout target coordinate multiplier presets
  const layouts = {
    flat: [
      { id: 1, tx: 0.25, ty: 0.25 },
      { id: 2, tx: 0.15, ty: 0.55 },
      { id: 3, tx: 0.75, ty: 0.35 },
      { id: 4, tx: 0.45, ty: 0.45 },
      { id: 5, tx: 0.45, ty: 0.20 },
      { id: 6, tx: 0.20, ty: 0.80 },
      { id: 7, tx: 0.80, ty: 0.70 }
    ],
    module: [
      { id: 1, tx: 0.20, ty: 0.30 },
      { id: 2, tx: 0.20, ty: 0.70 },
      { id: 3, tx: 0.80, ty: 0.30 },
      { id: 4, tx: 0.50, ty: 0.50 }, // hidden
      { id: 5, tx: 0.50, ty: 0.50 }, // hidden
      { id: 6, tx: 0.50, ty: 0.50 }, // hidden
      { id: 7, tx: 0.80, ty: 0.70 }
    ],
    api: [
      { id: 1, tx: 0.30, ty: 0.30 },
      { id: 2, tx: 0.50, ty: 0.50 }, // hidden
      { id: 3, tx: 0.80, ty: 0.30 },
      { id: 4, tx: 0.50, ty: 0.70 },
      { id: 5, tx: 0.50, ty: 0.30 },
      { id: 6, tx: 0.50, ty: 0.50 }, // hidden
      { id: 7, tx: 0.50, ty: 0.50 }  // hidden
    ],
    data: [
      { id: 1, tx: 0.50, ty: 0.50 }, // hidden
      { id: 2, tx: 0.30, ty: 0.40 },
      { id: 3, tx: 0.50, ty: 0.50 }, // hidden
      { id: 4, tx: 0.50, ty: 0.40 },
      { id: 5, tx: 0.50, ty: 0.50 }, // hidden
      { id: 6, tx: 0.70, ty: 0.40 },
      { id: 7, tx: 0.50, ty: 0.50 }  // hidden
    ]
  };

  const isHidden = (nodeId: number, currentView: 'flat' | 'module' | 'api' | 'data') => {
    if (currentView === 'flat') return false;
    if (currentView === 'module' && [4, 5, 6].includes(nodeId)) return true;
    if (currentView === 'api' && [2, 6, 7].includes(nodeId)) return true;
    if (currentView === 'data' && [1, 3, 5, 7].includes(nodeId)) return true;
    return false;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth;
    let height = canvas.clientHeight;
    canvas.width = width;
    canvas.height = height;

    const handleResize = () => {
      if (canvas && containerRef.current) {
        width = containerRef.current.clientWidth;
        height = containerRef.current.clientHeight;
        canvas.width = width;
        canvas.height = height;
      }
    };

    window.addEventListener('resize', handleResize);

    // Initial positioning
    const initialLayout = layouts[view];
    nodesRef.current.forEach((n) => {
      const match = initialLayout.find(item => item.id === n.id);
      if (match) {
        n.x = match.tx * width;
        n.y = match.ty * height;
      }
    });

    // Generate flow particles
    const particleInterval = setInterval(() => {
      linksRef.current.forEach((l) => {
        if (l.view.includes(view)) {
          const sNode = nodesRef.current.find(n => n.id === l.source);
          const tNode = nodesRef.current.find(n => n.id === l.target);
          if (sNode && tNode && !isHidden(sNode.id, view) && !isHidden(tNode.id, view)) {
            particlesRef.current.push({
              x: sNode.x,
              y: sNode.y,
              tx: tNode.x,
              ty: tNode.y,
              progress: 0,
              speed: 0.015 + Math.random() * 0.015
            });
          }
        }
      });
    }, 1000);

    let animationId: number;

    // Draw frame loop
    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Position Physics Easing
      const currentLayout = layouts[view];
      nodesRef.current.forEach((n) => {
        const match = currentLayout.find(item => item.id === n.id);
        if (match) {
          const targetX = match.tx * width;
          const targetY = match.ty * height;
          n.x += (targetX - n.x) * 0.08;
          n.y += (targetY - n.y) * 0.08;
        }
      });

      // 2. Draw connections/links
      linksRef.current.forEach((l) => {
        if (!l.view.includes(view)) return;
        const sNode = nodesRef.current.find(n => n.id === l.source);
        const tNode = nodesRef.current.find(n => n.id === l.target);

        if (sNode && tNode && !isHidden(sNode.id, view) && !isHidden(tNode.id, view)) {
          const activeNode = activeNodeRef.current;
          const isActive = activeNode && (activeNode.id === l.source || activeNode.id === l.target);

          ctx.beginPath();
          ctx.moveTo(sNode.x, sNode.y);
          ctx.lineTo(tNode.x, tNode.y);

          if (isActive) {
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.7)';
            ctx.lineWidth = 2;
          } else {
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.15)';
            ctx.lineWidth = 1;
          }
          ctx.stroke();
        }
      });

      // 3. Draw particles
      particlesRef.current.forEach((p, idx) => {
        p.progress += p.speed;
        p.cx = p.x + (p.tx - p.x) * p.progress;
        p.cy = p.y + (p.ty - p.y) * p.progress;

        ctx.beginPath();
        ctx.arc(p.cx, p.cy, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.8)';
        ctx.shadowBlur = 4;
        ctx.shadowColor = '#06B6D4';
        ctx.fill();
        ctx.shadowBlur = 0; // reset

        if (p.progress >= 1) {
          particlesRef.current.splice(idx, 1);
        }
      });

      // 4. Draw nodes
      nodesRef.current.forEach((n) => {
        if (isHidden(n.id, view)) return;

        const activeNode = activeNodeRef.current;
        const isHovered = activeNode && activeNode.id === n.id;
        const isNeighbor = activeNode && linksRef.current.some(l =>
          l.view.includes(view) &&
          ((l.source === activeNode.id && l.target === n.id) || (l.target === activeNode.id && l.source === n.id))
        );

        const currentSize = isHovered ? n.size + 4 : n.size;

        ctx.beginPath();
        ctx.arc(n.x, n.y, currentSize, 0, Math.PI * 2);

        let fill = '#A855F7'; // purple
        if (n.type === 'module') fill = '#6366F1'; // indigo
        if (n.type === 'class') fill = '#06B6D4'; // cyan
        if (n.type === 'table') fill = '#EF4444'; // red

        ctx.fillStyle = fill;

        if (isHovered || isNeighbor) {
          ctx.shadowBlur = 12;
          ctx.shadowColor = fill;
        } else {
          ctx.shadowBlur = 4;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
        }
        ctx.fill();
        ctx.shadowBlur = 0; // reset

        // Border ring
        ctx.beginPath();
        ctx.arc(n.x, n.y, currentSize + 3, 0, Math.PI * 2);
        ctx.strokeStyle = isHovered ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Node labels
        ctx.fillStyle = isHovered ? '#FFFFFF' : '#9CA3AF';
        ctx.font = isHovered ? 'bold 9px Fira Code' : '9px Fira Code';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, n.y - (currentSize + 8));
      });

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      clearInterval(particleInterval);
      cancelAnimationFrame(animationId);
    };
  }, [view]);

  // Mouse interactivity
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let hoveredNode: Node | null = null;
    nodesRef.current.forEach((n) => {
      if (isHidden(n.id, view)) return;

      const dist = Math.hypot(n.x - mx, n.y - my);
      if (dist < n.size + 8) {
        hoveredNode = n;
      }
    });

    activeNodeRef.current = hoveredNode;

    if (hoveredNode) {
      setTooltip({
        show: true,
        label: (hoveredNode as Node).label,
        desc: (hoveredNode as Node).desc,
        x: mx + 15,
        y: my + 15,
      });
    } else {
      setTooltip(prev => ({ ...prev, show: false }));
    }
  };

  return (
    <div className="canvas-wrapper" ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {tooltip.show && (
        <div
          className="canvas-tooltip"
          style={{
            position: 'absolute',
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            display: 'block',
            pointerEvents: 'none',
          }}
        >
          <strong>{tooltip.label}</strong>
          <br />
          {tooltip.desc}
        </div>
      )}
    </div>
  );
};

export default KnowledgeGraphCanvas;
