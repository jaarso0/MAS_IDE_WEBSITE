import React, { useState, useEffect, useRef } from 'react';
import KnowledgeGraphCanvas from './components/KnowledgeGraphCanvas';

// Types for simulation
interface ChatMessage {
  agentClass: 'planner' | 'architect' | 'backend' | 'frontend' | 'reviewer' | 'qa';
  agentName: string;
  text: string;
}

interface MiniNode {
  id: string;
  label: string;
  type: 'module' | 'class';
  x: number;
  y: number;
}

const App: React.FC = () => {
  // Navigation menu & pricing
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingYearly, setBillingYearly] = useState(true);
  
  // Dashboard Window Tabs
  const [activeWindowTab, setActiveWindowTab] = useState<'editor' | 'graph'>('editor');
  
  // Graph visualizer views (mini SVG inside hero)
  const [miniGraphView, setMiniGraphView] = useState<'flat' | 'module' | 'service' | 'api' | 'data'>('flat');
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);
  const [miniGraphInfo, setMiniGraphInfo] = useState({ title: 'Codebase Graph', desc: 'Hover over nodes to trace semantic call graphs and dependencies analyzed by Tree-sitter AST queries.' });
  
  // Canvas Graph view (static compiler section)
  const [canvasGraphView, setCanvasGraphView] = useState<'flat' | 'module' | 'api' | 'data'>('flat');
  
  // Simulation states
  const [isSimulating, setIsSimulating] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [currentFile, setCurrentFile] = useState('backend/main.py');
  const [currentFileLang, setCurrentFileLang] = useState('Python');
  const [editorCode, setEditorCode] = useState<string>('# Code will write dynamically during simulation...');
  const [typedInputText] = useState('Create a secure FastAPI server with database models and React login form.');
  
  // File tree status
  const [fileTreeStates, setFileTreeStates] = useState<{ [key: string]: 'disabled' | 'active-file' | 'new-written' }>({
    main: 'disabled',
    models: 'disabled',
    app: 'disabled',
    readme: 'disabled',
  });

  const [pipelineVisible, setPipelineVisible] = useState(false);
  const [demoLoaded, setDemoLoaded] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const pipelineRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll chat messages
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  // Trigger pipeline entrance animation on scroll
  useEffect(() => {
    const el = pipelineRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setPipelineVisible(true); },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mini-graph node positions based on selected view preset
  const getMiniNodePositions = () => {
    // Canvas dimensions: width=400, height=300
    const w = 400;
    const h = 300;
    const baseNodes: MiniNode[] = [
      { id: 'main', label: 'main.py', type: 'module', x: w * 0.45, y: h * 0.25 },
      { id: 'models', label: 'models.py', type: 'module', x: w * 0.2, y: h * 0.5 },
      { id: 'app', label: 'App.tsx', type: 'module', x: w * 0.8, y: h * 0.5 },
      { id: 'router', label: 'UserRouter', type: 'class', x: w * 0.5, y: h * 0.55 },
      { id: 'auth', label: 'AuthService', type: 'class', x: w * 0.5, y: h * 0.85 }
    ];

    let multiplierX = 1;
    let multiplierY = 1;

    if (miniGraphView === 'module') { multiplierX = 0.8; multiplierY = 0.9; }
    else if (miniGraphView === 'service') { multiplierX = 1.1; multiplierY = 0.7; }
    else if (miniGraphView === 'api') { multiplierX = 0.7; multiplierY = 1.2; }
    else if (miniGraphView === 'data') { multiplierX = 1.2; multiplierY = 1.1; }

    return baseNodes.map(n => {
      const targetX = Math.min(w - 40, Math.max(40, n.x * multiplierX));
      const targetY = Math.min(h - 40, Math.max(40, n.y * multiplierY));
      return { ...n, x: targetX, y: targetY };
    });
  };

  const miniLinks = [
    { source: 'main', target: 'models' },
    { source: 'app', target: 'main' },
    { source: 'main', target: 'router' },
    { source: 'router', target: 'auth' }
  ];

  const simulationSnippets = {
    modelsPy: `from sqlalchemy import Column, Integer, String, Boolean
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_active = Column(Boolean, default=True)
`,
    mainPy: `from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import models, schemas, auth

app = FastAPI(title="MASAI Secure Backend")

# Rate limit safe connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/login")
async def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = auth.authenticate(db, payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid keys")
    return {"token": auth.create_access_token(user.id)}
`,
    appTsx: `import React, { useState } from 'react';
import { loginUser } from './services/api';

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = await loginUser({ email, password });
    if (token) setSuccess(true);
  };

  return (
    <div className="login-box">
      <h2>MASAI Platform Authorization</h2>
      {success ? <p>Welcome Authenticated user!</p> : (
         <form onSubmit={handleSubmit}>
           <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email"/>
           <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password"/>
           <button type="submit">Sign In</button>
         </form>
      )}
    </div>
  );
}`
  };

  const handleRunSimulation = async () => {
    if (isSimulating) return;
    setIsSimulating(true);
    setChatMessages([]);
    setEditorCode('# Waiting for pipeline initiation...');
    setFileTreeStates({ main: 'disabled', models: 'disabled', app: 'disabled', readme: 'disabled' });

    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

    const typeCodeText = async (codeText: string, speed: number) => {
      let currentLen = 0;
      const step = 5;
      while (currentLen < codeText.length) {
        currentLen += step;
        setEditorCode(codeText.substring(0, currentLen));
        await sleep(speed);
      }
      setEditorCode(codeText);
    };

    // Step 1: Planner
    setChatMessages(prev => [...prev, {
      agentClass: 'planner',
      agentName: 'Planner Agent',
      text: 'Creating task dependency graph: [Architect] -> [Backend & Frontend specialists in parallel] -> [Reviewer audit] -> [QA verifying validation].'
    }]);
    await sleep(2200);

    // Step 2: Architect
    setChatMessages(prev => [...prev, {
      agentClass: 'architect',
      agentName: 'Architect Agent',
      text: 'Generating REST layouts and schemas. Creating directory paths. Init target codebase workspace files.'
    }]);
    setFileTreeStates({ main: 'active-file', models: 'active-file', app: 'active-file', readme: 'active-file' });
    await sleep(2000);

    // Step 3: Backend writes models.py
    setChatMessages(prev => [...prev, {
      agentClass: 'backend',
      agentName: 'Backend Agent',
      text: 'Writing SQLAlchemy models to backend/models.py.'
    }]);
    setCurrentFile('backend/models.py');
    setCurrentFileLang('Python');
    setFileTreeStates(prev => ({ ...prev, models: 'active-file' }));
    await typeCodeText(simulationSnippets.modelsPy, 15);
    setFileTreeStates(prev => ({ ...prev, models: 'new-written' }));
    await sleep(1500);

    // Step 3b: Backend writes main.py
    setChatMessages(prev => [...prev, {
      agentClass: 'backend',
      agentName: 'Backend Agent',
      text: 'Writing FastAPI routing endpoints with token session generation to backend/main.py.'
    }]);
    setCurrentFile('backend/main.py');
    setCurrentFileLang('Python');
    setFileTreeStates(prev => ({ ...prev, main: 'active-file' }));
    await typeCodeText(simulationSnippets.mainPy, 10);
    setFileTreeStates(prev => ({ ...prev, main: 'new-written' }));
    await sleep(1500);

    // Step 4: Frontend writes App.tsx
    setChatMessages(prev => [...prev, {
      agentClass: 'frontend',
      agentName: 'Frontend Agent',
      text: 'Designing authorization login forms and component handlers inside frontend/App.tsx.'
    }]);
    setCurrentFile('frontend/App.tsx');
    setCurrentFileLang('TypeScript');
    setFileTreeStates(prev => ({ ...prev, app: 'active-file' }));
    await typeCodeText(simulationSnippets.appTsx, 8);
    setFileTreeStates(prev => ({ ...prev, app: 'new-written' }));
    await sleep(2000);

    // Step 5: Reviewer
    setChatMessages(prev => [...prev, {
      agentClass: 'reviewer',
      agentName: 'Code Reviewer Agent',
      text: 'Auditing files. Verified CORS configurations. Sanitized SQL model index fields. Security pass: Success.'
    }]);
    await sleep(1800);

    // Step 6: QA
    setChatMessages(prev => [...prev, {
      agentClass: 'qa',
      agentName: 'QA Specialist Agent',
      text: 'Compiling modules. Running pytest suites. Output: 5/5 unit tests passed. Successfully generated project directory!'
    }]);
    setFileTreeStates(prev => ({ ...prev, readme: 'new-written' }));

    setIsSimulating(false);
  };

  const renderHighlightedCode = (text: string) => {
    // Simple syntax highlighter for display
    const html = text
      .replace(/class\s+(\w+)/g, '<span className="code-keyword">class</span> <span className="code-function">$1</span>')
      .replace(/(from|import|def|class|return|async|await|if|not|raise|pass)\b/g, '<span className="code-keyword">$1</span>')
      .replace(/(".*?"|'.*?')/g, '<span className="code-string">$1</span>')
      .replace(/(#.*)/g, '<span className="code-comment">$1</span>');

    return <span dangerouslySetInnerHTML={{ __html: html }} />;
  };

  const miniNodes = getMiniNodePositions();

  return (
    <>
      {/* Background Gradients */}
      <div className="glow-bg glow-purple"></div>
      <div className="glow-bg glow-cyan"></div>

      {/* Header */}
      <header className="header">
        <div className="container header-container">
          <a href="#" className="logo">
            <svg className="logo-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect width="16" height="16" x="4" y="4" rx="2" />
              <path d="M9 22V12h10" />
              <path d="m9 16 4-4-4-4" />
            </svg>
            <span className="logo-text">MAS<span className="gradient-text">_IDE</span></span>
          </a>

          <nav className={`nav ${mobileMenuOpen ? 'active-menu' : ''}`}>
            <ul className="nav-list">
              <li><a href="#features" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Features</a></li>
              <li><a href="#comparison" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Orchestration</a></li>
              <li><a href="#architecture" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Architecture</a></li>
              <li><a href="#visualizer" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Visualizer</a></li>
              <li><a href="#pricing" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Pricing</a></li>
            </ul>
          </nav>

          <div className="header-actions">
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="github-btn" aria-label="GitHub Repository">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
              <span className="github-stars">14.3K</span>
            </a>
            <a href="#pricing" className="btn btn-primary btn-glow">Try Desktop App</a>

            <button 
              className={`mobile-toggle ${mobileMenuOpen ? 'active' : ''}`} 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              aria-label="Toggle menu"
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-container">
          <div className="hero-content">
            <div className="badge">React Powered Developer Workspace</div>
            <h1>Orchestrate Your AI <br/><span className="gradient-text font-display">Software Engineering</span> Workforce</h1>
            <p className="hero-subtitle">
              MAS_IDE is a local desktop environment that coordinates specialized autonomous developer agents to plan, architect, develop, test, and document production-ready codebases.
            </p>
            <div className="hero-actions-group">
              <a href="#pricing" className="btn btn-primary btn-lg btn-glow">Download MAS_IDE</a>
              <a href="#architecture" className="btn btn-secondary btn-lg">Explore Architecture</a>
            </div>
            <div className="hero-meta">
              <span className="meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                100% Local & Secure
              </span>
              <span className="meta-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
                Rate-Limit Resilience Built-In
              </span>
            </div>
          </div>

          {/* Hero Dashboard Simulator */}
          <div className="hero-dashboard-container">
            <div className="dashboard-window glass-card">
              <div className="dashboard-header">
                <div className="traffic-lights">
                  <span className="dot dot-red"></span>
                  <span className="dot dot-yellow"></span>
                  <span className="dot dot-green"></span>
                </div>
                <div className="window-tabs">
                  <button 
                    className={`window-tab ${activeWindowTab === 'editor' ? 'active' : ''}`}
                    onClick={() => setActiveWindowTab('editor')}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                    Workspace Editor
                  </button>
                  <button 
                    className={`window-tab ${activeWindowTab === 'graph' ? 'active' : ''}`}
                    onClick={() => setActiveWindowTab('graph')}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                    Semantic Visualizer
                  </button>
                </div>
                <div className="project-path">
                  <span>~/projects/generated-app</span>
                </div>
              </div>

              {/* View 1: Code Editor layout */}
              {activeWindowTab === 'editor' ? (
                <div className="dashboard-content">
                  {/* File tree */}
                  <div className="dashboard-sidebar">
                    <div className="sidebar-title">WORKSPACE</div>
                    <ul className="file-tree">
                      <li className="folder open">
                        <div className="folder-label">
                          <span className="icon">📁</span> backend
                        </div>
                        <ul>
                          <li className={`file ${fileTreeStates.main === 'disabled' ? 'disabled' : ''} ${fileTreeStates.main === 'active-file' ? 'active-file' : ''} ${fileTreeStates.main === 'new-written' ? 'new-written' : ''}`}>main.py</li>
                          <li className={`file ${fileTreeStates.models === 'disabled' ? 'disabled' : ''} ${fileTreeStates.models === 'active-file' ? 'active-file' : ''} ${fileTreeStates.models === 'new-written' ? 'new-written' : ''}`}>models.py</li>
                        </ul>
                      </li>
                      <li className="folder open">
                        <div className="folder-label">
                          <span className="icon">📁</span> frontend
                        </div>
                        <ul>
                          <li className={`file ${fileTreeStates.app === 'disabled' ? 'disabled' : ''} ${fileTreeStates.app === 'active-file' ? 'active-file' : ''} ${fileTreeStates.app === 'new-written' ? 'new-written' : ''}`}>App.tsx</li>
                        </ul>
                      </li>
                      <li className={`file ${fileTreeStates.readme === 'disabled' ? 'disabled' : ''} ${fileTreeStates.readme === 'new-written' ? 'new-written' : ''}`}>README.md</li>
                    </ul>
                  </div>

                  {/* Code editor */}
                  <div className="dashboard-editor">
                    <div className="editor-header">
                      <span className="editor-file-title">{currentFile}</span>
                      <span className="editor-lang-badge">{currentFileLang}</span>
                    </div>
                    <pre className="code-editor-pre">
                      <code className="code-font">{renderHighlightedCode(editorCode)}</code>
                    </pre>
                  </div>

                  {/* Chat Panel */}
                  <div className="dashboard-chat-panel">
                    <div className="panel-header">AGENT PIPELINE ORCHESTRATION</div>
                    <div className="chat-messages">
                      {chatMessages.length === 0 ? (
                        <div className="chat-placeholder">
                          <p>Click "Run Simulation" below to see MAS_IDE orchestrate autonomous specialists to write code.</p>
                        </div>
                      ) : (
                        chatMessages.map((msg, index) => (
                          <div className={`chat-message ${msg.agentClass}`} key={index}>
                            <div className={`agent-tag ${msg.agentClass}`}>[{msg.agentName}]</div>
                            <div>{msg.text}</div>
                          </div>
                        ))
                      )}
                      <div ref={chatEndRef} />
                    </div>
                    <div className="terminal-footer">
                      <div className="terminal-prompt">
                        <span className="prompt-arrow">&gt;</span>
                        <span>{typedInputText}</span>
                      </div>
                      <button 
                        className="btn btn-primary btn-sm" 
                        onClick={handleRunSimulation} 
                        disabled={isSimulating}
                      >
                        {isSimulating ? 'Running...' : 'Run Simulation'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* View 2: Semantic Visualizer layout */
                <div className="dashboard-content" style={{ gridTemplateColumns: '1fr' }}>
                  <div className="graph-visualizer-panel">
                    <div className="visualizer-sidebar">
                      <div className="sidebar-title">VISUAL VIEWS</div>
                      <button className={`graph-view-btn ${miniGraphView === 'flat' ? 'active' : ''}`} onClick={() => setMiniGraphView('flat')}>Flat View</button>
                      <button className={`graph-view-btn ${miniGraphView === 'module' ? 'active' : ''}`} onClick={() => setMiniGraphView('module')}>Module View</button>
                      <button className={`graph-view-btn ${miniGraphView === 'service' ? 'active' : ''}`} onClick={() => setMiniGraphView('service')}>Service View</button>
                      <button className={`graph-view-btn ${miniGraphView === 'api' ? 'active' : ''}`} onClick={() => setMiniGraphView('api')}>API Endpoint View</button>
                      <button className={`graph-view-btn ${miniGraphView === 'data' ? 'active' : ''}`} onClick={() => setMiniGraphView('data')}>Database Schema View</button>
                      <div className="graph-info-card">
                        <h4>{miniGraphInfo.title}</h4>
                        <p style={{ whiteSpace: 'pre-line' }}>{miniGraphInfo.desc}</p>
                      </div>
                    </div>
                    <div className="graph-display-container">
                      <svg width="100%" height="100%">
                        {/* Links */}
                        {miniLinks.map((link, idx) => {
                          const sNode = miniNodes.find(n => n.id === link.source);
                          const tNode = miniNodes.find(n => n.id === link.target);
                          if (!sNode || !tNode) return null;
                          const isActive = hoverNodeId === link.source || hoverNodeId === link.target;
                          return (
                            <line
                              key={idx}
                              x1={sNode.x}
                              y1={sNode.y}
                              x2={tNode.x}
                              y2={tNode.y}
                              stroke={isActive ? '#06B6D4' : 'rgba(99, 102, 241, 0.2)'}
                              strokeWidth={isActive ? '2.5' : '1.5'}
                              className="graph-link"
                            />
                          );
                        })}
                        {/* Nodes */}
                        {miniNodes.map((node) => {
                          let color = '#A855F7';
                          if (node.type === 'module') color = '#6366F1';
                          
                          const isHovered = hoverNodeId === node.id;
                          return (
                            <g key={node.id}>
                              <circle
                                cx={node.x}
                                cy={node.y}
                                r={isHovered ? 11 : 8}
                                fill={color}
                                className="graph-node"
                                style={{ filter: 'drop-shadow(0px 0px 6px rgba(99,102,241,0.5))' }}
                                onMouseEnter={() => {
                                  setHoverNodeId(node.id);
                                  setMiniGraphInfo({
                                    title: node.label,
                                    desc: `Type: ${node.type.toUpperCase()}\nAnalyzed by AST compiler.\nPosition: x=${Math.round(node.x)}, y=${Math.round(node.y)}`
                                  });
                                }}
                                onMouseLeave={() => {
                                  setHoverNodeId(null);
                                }}
                              />
                              <text
                                x={node.x + 12}
                                y={node.y + 4}
                                fill="#9CA3AF"
                                fontSize="10px"
                                fontFamily="Fira Code"
                              >
                                {node.label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live Interactive Demo Section */}
      <section className="section live-demo-section" id="live-demo">
        <div className="container">
          <div className="text-center section-header">
            <div className="badge mx-auto">Live Interactive Demo</div>
            <h2>Try MAS_IDE Right in Your Browser</h2>
            <p className="section-subtitle">
              No installation required — connect your API key and start orchestrating autonomous agents immediately.
            </p>
          </div>

          <div className="demo-action-row">
            <a href="#pricing" className="btn-demo-dl btn-glow">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <rect x="2" y="2" width="9" height="9" rx="1.5"/><rect x="13" y="2" width="9" height="9" rx="1.5"/>
                <rect x="2" y="13" width="9" height="9" rx="1.5"/><rect x="13" y="13" width="9" height="9" rx="1.5"/>
              </svg>
              Download IDE
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            </a>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="btn-demo-dl">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <rect x="2" y="2" width="9" height="9" rx="1.5"/><rect x="13" y="2" width="9" height="9" rx="1.5"/>
                <rect x="2" y="13" width="9" height="9" rx="1.5"/><rect x="13" y="13" width="9" height="9" rx="1.5"/>
              </svg>
              Download CLI
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            </a>
            <a href="#live-demo" className="demo-watch-link">Watch demo &rsaquo;</a>
          </div>

          <div className="demo-stage">
            <div className="demo-iframe-wrapper">
              {!demoLoaded && (
                <div className="demo-iframe-fallback">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{color:'rgba(255,255,255,0.2)',marginBottom:'1rem'}}>
                    <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                  </svg>
                  <p>Loading live demo…</p>
                  <p style={{fontSize:'0.8rem',marginTop:'0.5rem',opacity:0.6}}>If it doesn't appear, the server may be waking up.</p>
                  <a href="https://multiagentsystem-2tw5.onrender.com/" target="_blank" rel="noopener noreferrer" className="demo-open-link">
                    Open in new tab &rsaquo;
                  </a>
                </div>
              )}
              <iframe
                src="https://multiagentsystem-2tw5.onrender.com/"
                title="MAS_IDE Live Demo"
                className="demo-live-iframe"
                allow="clipboard-read; clipboard-write"
                loading="lazy"
                onLoad={() => setDemoLoaded(true)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack Banner */}
      <section className="tech-stack-section">
        <div className="container">
          <p className="section-tagline text-center">BUILT WITH INDUSTRY LEADING TECHNOLOGIES</p>
          <div className="tech-grid">
            <div className="tech-logo"><span>Google Gemini API</span></div>
            <div className="tech-logo"><span>FastAPI</span></div>
            <div className="tech-logo"><span>Electron Shell</span></div>
            <div className="tech-logo"><span>Tree-sitter AST</span></div>
            <div className="tech-logo"><span>React</span></div>
            <div className="tech-logo"><span>D3 Graph Engine</span></div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="section" id="features">
        <div className="container">
          <div className="text-center section-header">
            <div className="badge mx-auto">High-Performance Core</div>
            <h2>Designed for Complex Software Development</h2>
            <p className="section-subtitle">
              MAS_IDE provides a specialized pipeline built specifically to handle large contexts, code merges, and static analysis on local repositories.
            </p>
          </div>

          <div className="grid grid-3">
            <div className="feature-card glass-card">
              <div className="feature-icon icon-purple">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
              </div>
              <h3>Rate-Limit Resilience</h3>
              <p>
                Avoids API rate limits (HTTP 429) when running concurrent agent processes. Leverages serial request locks and auto-retries with exponential backoffs.
              </p>
            </div>

            <div className="feature-card glass-card">
              <div className="feature-icon icon-cyan">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
                </svg>
              </div>
              <h3>AST & Regex Indexing</h3>
              <p>
                Extracts classes, interfaces, React components, and imports natively using Python AST and customized regex models for Javascript and HTML structures.
              </p>
            </div>

            <div className="feature-card glass-card">
              <div className="feature-icon icon-green">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/>
                </svg>
              </div>
              <h3>Isolated Workspace Managers</h3>
              <p>
                Generates and runs projects safely in a separate output workspace directory, shielding your computer's system settings and files from execution scripts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison: Single vs Multi-Agent */}
      <section className="section bg-card" id="comparison">
        <div className="container">
          <div className="text-center section-header">
            <div className="badge mx-auto">Orchestrator Architecture</div>
            <h2>Single Prompt AI vs. Collaborative Multi-Agent System</h2>
            <p className="section-subtitle">
              Why specialized agent networks deliver superior results for large, structured software codebases.
            </p>
          </div>

          <div className="comparison-container">
            <div className="comparison-column glass-card border-red">
              <div className="column-header">
                <h3>Standard Chatbot API</h3>
                <p>Single conversational model</p>
              </div>
              <ul className="comparison-list">
                <li className="fail">
                  <span className="icon">✕</span>
                  <strong>No Specialization:</strong> Single agent writes code, handles design, tests, and reviews, causing mental drift and coding hallucination.
                </li>
                <li className="fail">
                  <span className="icon">✕</span>
                  <strong>No Code Verification:</strong> Code is written without local tests or compile check runs; bugs are passed directly to user.
                </li>
                <li className="fail">
                  <span className="icon">✕</span>
                  <strong>Manual Context Slicing:</strong> Developer must manually copy/paste files to provide code context, hitting rate limits.
                </li>
                <li className="fail">
                  <span className="icon">✕</span>
                  <strong>Flat File Outputs:</strong> Generates code snippets in single Markdown blocks rather than writing nested package paths.
                </li>
              </ul>
            </div>

            <div className="comparison-column glass-card border-green glow-green-border">
              <div className="column-header">
                <h3>MAS_IDE Orchestrator</h3>
                <p>11 Specialized Collaboration Agents</p>
              </div>
              <ul className="comparison-list">
                <li className="success">
                  <span className="icon">✓</span>
                  <strong>Pipeline Specialization:</strong> Planner, Architect, FE/BE Specialists, Reviewer, and QA collaborate asynchronously.
                </li>
                <li className="success">
                  <span className="icon">✓</span>
                  <strong>Auto-Validation & QA:</strong> Runs local syntax analyzers and automated tests to correct errors before delivery.
                </li>
                <li className="success">
                  <span className="icon">✓</span>
                  <strong>MASAI-KG Context Retrieve:</strong> BFS neighborhood queries retrieve code context recursively without bloating prompts.
                </li>
                <li className="success">
                  <span className="icon">✓</span>
                  <strong>Direct File Writing:</strong> Writes production-ready code directly into actual nested folder structures.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Agent Orchestration Lifecycle */}
      <section className="section bg-card" id="orchestration-arch">
        <div className="container">
          <div className="text-center section-header">
            <div className="badge mx-auto">Pipeline Architecture</div>
            <h2>The Multi-Agent Orchestration Lifecycle</h2>
            <p className="section-subtitle">
              MAS_IDE structures agent collaboration into four sequential phases, ensuring robust planning, development, audits, and compilation.
            </p>
          </div>

          <div ref={pipelineRef} className={`orchestration-pipeline-flow${pipelineVisible ? ' pipeline-animate' : ''}`}>
            {/* Phase 1 */}
            <div className="pipeline-phase-card glass-card">
              <div className="phase-header">
                <span className="phase-badge">Phase 1</span>
                <h3>Strategic Planning</h3>
              </div>
              <div className="phase-agents">
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-purple"></span>
                  <div>
                    <strong>Planner Agent</strong>
                    <p>Creates task graphs (DAG) outlining development dependencies.</p>
                  </div>
                </div>
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-purple"></span>
                  <div>
                    <strong>Architect Agent</strong>
                    <p>Declares workspace folders structure and endpoint specs.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="pipeline-flow-arrow">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            </div>

            {/* Phase 2 */}
            <div className="pipeline-phase-card glass-card">
              <div className="phase-header">
                <span className="phase-badge">Phase 2</span>
                <h3>Parallel Code Specialists</h3>
              </div>
              <div className="phase-agents">
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-cyan"></span>
                  <div>
                    <strong>Backend Specialist</strong>
                    <p>Writes FastAPI endpoints, routing models, and business logic.</p>
                  </div>
                </div>
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-yellow"></span>
                  <div>
                    <strong>Frontend Specialist</strong>
                    <p>Generates active React views, pages, and components layouts.</p>
                  </div>
                </div>
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-red"></span>
                  <div>
                    <strong>Database Agent</strong>
                    <p>Designs SQL database tables maps and migration plans.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="pipeline-flow-arrow">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            </div>

            {/* Phase 3 */}
            <div className="pipeline-phase-card glass-card">
              <div className="phase-header">
                <span className="phase-badge">Phase 3</span>
                <h3>Audits & Code Merges</h3>
              </div>
              <div className="phase-agents">
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-purple"></span>
                  <div>
                    <strong>Reviewer Agent</strong>
                    <p>Audits code style conventions and analyzes security bugs.</p>
                  </div>
                </div>
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-cyan"></span>
                  <div>
                    <strong>Code Merge Agent</strong>
                    <p>Combines code blocks and reduces file redundancies.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="pipeline-flow-arrow">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            </div>

            {/* Phase 4 */}
            <div className="pipeline-phase-card glass-card">
              <div className="phase-header">
                <span className="phase-badge">Phase 4</span>
                <h3>Verify & Document</h3>
              </div>
              <div className="phase-agents">
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-green"></span>
                  <div>
                    <strong>QA Agent</strong>
                    <p>Compiles project packages and executes local unit test suites.</p>
                  </div>
                </div>
                <div className="phase-agent-item">
                  <span className="agent-dot-indicator color-green"></span>
                  <div>
                    <strong>Writer Agent</strong>
                    <p>Compiles README.md files to outline local setups and boot guides.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MASAI-KG Architecture Section with Interactive Canvas */}
      <section className="section" id="architecture">
        <div className="container">
          <div className="grid grid-2-equal">
            <div className="flex-column justify-center">
              <div className="badge">Static Compiler Pipeline</div>
              <h2>MASAI Knowledge Graph (MASAI-KG) Analysis Engine</h2>
              <p>
                MAS_IDE's unique retrieval service acts as a static analysis compiler. By scanning codebases with Tree-sitter, it constructs a semantic network mapping imports, calls, database schemas, and endpoints.
              </p>
              <div className="pipeline-steps">
                <div className="pipeline-step">
                  <div className="step-num">1</div>
                  <div>
                    <h4>Walk & AST Parse</h4>
                    <p>Traverses files obeying <code>.gitignore</code> and extracts Tree-sitter syntax trees.</p>
                  </div>
                </div>
                <div className="pipeline-step">
                  <div className="step-num">2</div>
                  <div>
                    <h4>Semantic Fact Extraction</h4>
                    <p>Matches declarative patterns to capture routing, interfaces, controllers, and schemas.</p>
                  </div>
                </div>
                <div className="pipeline-step">
                  <div className="step-num">3</div>
                  <div>
                    <h4>Symbol Registry Indexing</h4>
                    <p>Indexes functions, classes, and scopes with unique identifiers for lightning fast lookups.</p>
                  </div>
                </div>
                <div className="pipeline-step">
                  <div className="step-num">4</div>
                  <div>
                    <h4>Reference & Call Resolution</h4>
                    <p>Resolves internal scope chains and tracks imports to solve call relationships.</p>
                  </div>
                </div>
                <div className="pipeline-step">
                  <div className="step-num">5</div>
                  <div>
                    <h4>Derived Property Graph</h4>
                    <p>Exposes directed properties (owns, call, inherits) for local LLM BFS queries.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="visualizer-mockup-wrapper">
              <div className="visualizer-header-mock glass-card">
                <div className="traffic-lights">
                  <span className="dot dot-red"></span>
                  <span className="dot dot-yellow"></span>
                  <span className="dot dot-green"></span>
                </div>
                <span className="title">MASAI-KG Analysis Dashboard</span>
              </div>
              
              <div className="visualizer-demo-body glass-card" id="visualizer">
                <div className="demo-controls">
                  <button className={`view-btn ${canvasGraphView === 'flat' ? 'active' : ''}`} onClick={() => setCanvasGraphView('flat')}>Flat</button>
                  <button className={`view-btn ${canvasGraphView === 'module' ? 'active' : ''}`} onClick={() => setCanvasGraphView('module')}>Module</button>
                  <button className={`view-btn ${canvasGraphView === 'api' ? 'active' : ''}`} onClick={() => setCanvasGraphView('api')}>API</button>
                  <button className={`view-btn ${canvasGraphView === 'data' ? 'active' : ''}`} onClick={() => setCanvasGraphView('data')}>Database</button>
                </div>
                
                {/* 60fps React Canvas Graph component */}
                <KnowledgeGraphCanvas view={canvasGraphView} />

                <div className="graph-legend">
                  <span className="legend-item"><span className="legend-dot color-purple"></span> File / Module</span>
                  <span className="legend-item"><span className="legend-dot color-cyan"></span> Class / Service</span>
                  <span className="legend-item"><span className="legend-dot color-green"></span> Route / API</span>
                  <span className="legend-item"><span className="legend-dot color-red"></span> SQL Table</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Tiers */}
      <section className="section" id="pricing">
        <div className="container">
          <div className="text-center section-header">
            <div className="badge mx-auto">Plans & License</div>
            <h2>Flexible Execution Options</h2>
            <p className="section-subtitle">
              MAS_IDE is fully open source. Run it locally using your own keys, or choose a hosted team server.
            </p>

            <div className="billing-toggle-container">
              <span className={`toggle-label ${!billingYearly ? 'active' : 'text-muted'}`}>Monthly</span>
              <button 
                className={`billing-toggle-btn ${billingYearly ? 'yearly-active' : ''}`} 
                onClick={() => setBillingYearly(!billingYearly)}
                aria-label="Toggle billing duration"
              >
                <span className="toggle-dot"></span>
              </button>
              <span className={`toggle-label ${billingYearly ? 'active' : 'text-muted'}`}>
                Yearly <span className="discount-badge">Save 20%</span>
              </span>
            </div>
          </div>

          <div className="grid grid-3">
            <div className="pricing-card glass-card">
              <div className="card-header">
                <h3>Community</h3>
                <p>100% Free Forever</p>
                <div className="price-display">
                  <span className="price-currency">$</span>
                  <span className="price-amount">0</span>
                  <span className="price-period">/ forever</span>
                </div>
                <p className="card-desc">Run MAS_IDE on your local desktop machine with full workspace folders access.</p>
              </div>
              <div className="card-divider"></div>
              <ul className="pricing-features">
                <li>✓ Local Electron Desktop App</li>
                <li>✓ Connect your own Gemini / LLM keys</li>
                <li>✓ Unlimited generated-projects</li>
                <li>✓ Full MASAI-KG analysis server</li>
                <li>✓ 11 Specialist Agents pipeline</li>
                <li>✓ Community forum support</li>
              </ul>
              <a href="https://github.com" className="btn btn-secondary btn-full">Clone from GitHub</a>
            </div>

            <div className="pricing-card glass-card pro-card glowing-indigo-border">
              <div className="popular-badge">RECOMMENDED</div>
              <div className="card-header">
                <h3>Professional</h3>
                <p>For independent developers</p>
                <div className="price-display">
                  <span className="price-currency">$</span>
                  <span className="price-amount">{billingYearly ? '24' : '29'}</span>
                  <span className="price-period">{billingYearly ? '/ mo (billed yearly)' : '/ month'}</span>
                </div>
                <p className="card-desc">Gain access to advanced cloud agents, shared sandbox workspace servers, and faster API limits.</p>
              </div>
              <div className="card-divider"></div>
              <ul className="pricing-features">
                <li>✓ Everything in Community</li>
                <li>✓ Cloud-hosted runtime sandboxes</li>
                <li>✓ Managed High-Speed LLM gateway</li>
                <li>✓ Git branches PR automatic reviews</li>
                <li>✓ Custom specialist workflow editor</li>
                <li>✓ Email & chat support (24h)</li>
              </ul>
              <button className="btn btn-primary btn-glow btn-full">Get Professional</button>
            </div>

            <div className="pricing-card glass-card">
              <div className="card-header">
                <h3>Enterprise</h3>
                <p>For engineering departments</p>
                <div className="price-display">
                  <span className="price-amount">Custom</span>
                </div>
                <p className="card-desc">Deploy private agent clusters on virtual private clouds (VPC) with compliance guards.</p>
              </div>
              <div className="card-divider"></div>
              <ul className="pricing-features">
                <li>✓ Everything in Professional</li>
                <li>✓ Single Sign-On (SAML / OIDC)</li>
                <li>✓ Private VPC deployments</li>
                <li>✓ Fine-tuned custom organization agents</li>
                <li>✓ Dedicated agent manager node</li>
                <li>✓ 99.9% uptime service SLA</li>
              </ul>
              <button className="btn btn-secondary btn-full">Contact Sales</button>
            </div>
          </div>
        </div>
      </section>

      {/* Onboarding */}
      <section className="section onboarding-section">
        <div className="container text-center">
          <h2 className="gradient-text font-display">Ready to scale your software engineering?</h2>
          <p className="mx-auto" style={{ maxWidth: '600px', marginBottom: '2rem' }}>
            Clone the repository, boot up the FastAPI analysis backend, launch the Electron client, and start orchestrating your agent workforce today.
          </p>
          <div className="onboarding-code glass-card code-font">
            <span className="code-comment"># Clone and install the system</span>
            <br/>git clone https://github.com/masai-org/mas_ide.git
            <br/>cd mas_ide
            <br/><span className="code-comment"># Run setup scripts</span>
            <br/>./setup.sh
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-container">
          <div className="footer-info">
            <a href="#" className="logo">
              <svg className="logo-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect width="16" height="16" x="4" y="4" rx="2" />
                <path d="M9 22V12h10" />
                <path d="m9 16 4-4-4-4" />
              </svg>
              <span className="logo-text">MAS<span className="gradient-text">_IDE</span></span>
            </a>
            <p className="footer-desc">
              Building the future of cooperative AI multi-agent software engineering IDEs. 100% open source.
            </p>
          </div>

          <div className="footer-links-group">
            <div>
              <h4>Product</h4>
              <ul className="footer-links">
                <li><a href="#features">Features</a></li>
                <li><a href="#comparison">Orchestrator</a></li>
                <li><a href="#architecture">MASAI-KG Parser</a></li>
                <li><a href="#pricing">Plans</a></li>
              </ul>
            </div>

            <div>
              <h4>Developers</h4>
              <ul className="footer-links">
                <li><a href="https://github.com" target="_blank" rel="noopener noreferrer">GitHub</a></li>
                <li><a href="#architecture">Documentation</a></li>
                <li><a href="https://github.com" target="_blank" rel="noopener noreferrer">Issues</a></li>
                <li><a href="https://github.com" target="_blank" rel="noopener noreferrer">Pull Requests</a></li>
              </ul>
            </div>

            <div>
              <h4>Project License</h4>
              <ul className="footer-links">
                <li><a href="#">Apache 2.0</a></li>
                <li><a href="#">Security Policy</a></li>
                <li><a href="#">Telemetry Terms</a></li>
                <li><a href="#">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="container footer-bottom">
          <p>&copy; 2026 MASAI-Org. All rights reserved. Open source contributions licensed under Apache 2.0.</p>
        </div>
      </footer>
    </>
  );
};

export default App;
