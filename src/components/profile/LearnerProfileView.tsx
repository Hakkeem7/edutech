import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Sparkles,
  Save,
  Briefcase,
  GraduationCap,
  MapPin,
  Clock,
  ExternalLink,
  Loader2,
  Info,
  ClipboardCopy,
  FileType,
  FileCheck,
  Award,
  FolderGit2,
  Check,
} from 'lucide-react';
import { useLearner } from '../../context/LearnerContext';
import { api } from '../../services/api';
import { SkillItem, SkillLevel } from '../../types';

export const LearnerProfileView: React.FC = () => {
  const { profile, updateProfile, targetRoles, activeTargetRole, setActiveTargetRole } = useLearner();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Local form state
  const [formData, setFormData] = useState({
    fullName: profile.fullName,
    email: profile.email,
    title: profile.title,
    organization: profile.organization,
    location: profile.location,
    targetRole: profile.targetRole,
    careerGoals: profile.careerGoals,
    preferredLearningStyle: profile.preferredLearningStyle,
    hoursPerWeek: profile.hoursPerWeek,
  });

  const [skillsList, setSkillsList] = useState<SkillItem[]>(profile.skills);
  const [projectsList, setProjectsList] = useState(profile.projects);
  const [certsList, setCertsList] = useState(profile.certifications);
  const [expList, setExpList] = useState(profile.workExperience);

  // Quick add states for projects and certifications
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectTech, setNewProjectTech] = useState('');
  const [projectError, setProjectError] = useState<string | null>(null);

  const [showAddCert, setShowAddCert] = useState(false);
  const [newCertName, setNewCertName] = useState('');
  const [newCertIssuer, setNewCertIssuer] = useState('');
  const [newCertYear, setNewCertYear] = useState(new Date().getFullYear().toString());
  const [certError, setCertError] = useState<string | null>(null);

  // Resume upload & parsing state
  const [resumeMode, setResumeMode] = useState<'upload' | 'paste'>('upload');
  const [pastedResumeText, setPastedResumeText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState(profile.resumeMetadata?.fileName || '');
  const [uploadProgressText, setUploadProgressText] = useState('Extracting text & parsing skills...');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [extractedModalOpen, setExtractedModalOpen] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [extractedSource, setExtractedSource] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // New skill input state
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<SkillLevel>('Intermediate');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'hoursPerWeek' ? parseInt(value, 10) || 10 : value,
    }));
  };

  const handleAddSkill = () => {
    if (!newSkillName.trim()) return;
    const scoreMap: Record<SkillLevel, number> = {
      'Not Assessed': 0,
      'Beginner': 45,
      'Intermediate': 70,
      'Advanced': 85,
      'Expert': 95,
    };
    const newSkill: SkillItem = {
      id: `sk-${Date.now()}`,
      name: newSkillName.trim(),
      category: 'ai_ml',
      currentLevel: newSkillLevel,
      currentScore: scoreMap[newSkillLevel],
      requiredLevel: 'Advanced',
      requiredScore: 85,
      evidenceSource: 'learner_confirmed',
      lastAssessedDate: new Date().toISOString().split('T')[0],
      isInferred: false,
    };
    setSkillsList((prev) => [...prev, newSkill]);
    setNewSkillName('');
  };

  const handleRemoveSkill = (id: string) => {
    setSkillsList((prev) => prev.filter((s) => s.id !== id));
  };

  const handleAddProject = () => {
    if (!newProjectTitle.trim()) {
      setProjectError('Please enter a project title');
      return;
    }
    const norm = newProjectTitle.trim().toLowerCase();
    if (projectsList.some((p) => p.title.trim().toLowerCase() === norm)) {
      setProjectError('A project with this title already exists.');
      return;
    }
    const techArr = newProjectTech.split(',').map((t) => t.trim()).filter(Boolean);
    const newProj = {
      id: `proj-${Date.now()}`,
      title: newProjectTitle.trim(),
      description: newProjectDesc.trim() || 'Technical project contribution.',
      technologies: techArr.length > 0 ? techArr : ['Python', 'SQL'],
    };
    const updated = [newProj, ...projectsList];
    setProjectsList(updated);
    updateProfile({ projects: updated });
    setNewProjectTitle('');
    setNewProjectDesc('');
    setNewProjectTech('');
    setProjectError(null);
    setShowAddProject(false);
  };

  const handleRemoveProject = (id: string) => {
    const updated = projectsList.filter((p) => p.id !== id);
    setProjectsList(updated);
    updateProfile({ projects: updated });
  };

  const handleAddCert = () => {
    if (!newCertName.trim()) {
      setCertError('Please enter a certification name');
      return;
    }
    const norm = newCertName.trim().toLowerCase();
    if (certsList.some((c) => c.name.trim().toLowerCase() === norm)) {
      setCertError('This certification already exists.');
      return;
    }
    const newCert = {
      id: `cert-${Date.now()}`,
      name: newCertName.trim(),
      issuer: newCertIssuer.trim() || 'Accredited Issuer',
      year: newCertYear.trim() || new Date().getFullYear().toString(),
    };
    const updated = [newCert, ...certsList];
    setCertsList(updated);
    updateProfile({ certifications: updated });
    setNewCertName('');
    setNewCertIssuer('');
    setNewCertYear(new Date().getFullYear().toString());
    setCertError(null);
    setShowAddCert(false);
  };

  const handleRemoveCert = (id: string) => {
    const updated = certsList.filter((c) => c.id !== id);
    setCertsList(updated);
    updateProfile({ certifications: updated });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      ...formData,
      skills: skillsList,
      projects: projectsList,
      certifications: certsList,
      workExperience: expList,
    });
    if (formData.targetRole !== activeTargetRole) {
      setActiveTargetRole(formData.targetRole);
    }
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  // Process single file (PDF, TXT, DOCX, MD)
  const processUploadedFile = async (file: File) => {
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isPdf = lowerName.endsWith('.pdf') || file.type.includes('pdf');
    const isText = lowerName.endsWith('.txt') || lowerName.endsWith('.md') || lowerName.endsWith('.rtf') || file.type.startsWith('text/');
    const isDoc = lowerName.endsWith('.docx') || lowerName.endsWith('.doc');

    if (!isPdf && !isText && !isDoc) {
      setUploadError('Supported resume formats: PDF, TXT, Markdown, or Word (.docx). You can also paste your resume text directly below.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadProgressText(`Reading ${file.name}...`);
    setUploadedFileName(file.name);

    try {
      if (isText) {
        // Direct plain text reading
        const reader = new FileReader();
        reader.onload = async () => {
          const textContent = (reader.result as string) || '';
          setUploadProgressText('Extracting skills with AI...');
          try {
            const res = await api.parseResume({
              rawText: textContent,
              fileName: file.name,
            });
            setExtractedData(res.data);
            setExtractedSource(res.source);
            setExtractedModalOpen(true);
          } catch (err: any) {
            setUploadError(err.message || 'Failed to extract resume content');
          } finally {
            setUploading(false);
          }
        };
        reader.onerror = () => {
          setUploadError('Error reading text file.');
          setUploading(false);
        };
        reader.readAsText(file);
      } else {
        // PDF or binary document
        const reader = new FileReader();
        reader.onload = async () => {
          const base64Data = (reader.result as string) || '';
          setUploadProgressText('Extracting skills with AI...');
          try {
            const res = await api.parseResume({
              base64Pdf: base64Data,
              fileName: file.name,
            });
            setExtractedData(res.data);
            setExtractedSource(res.source);
            setExtractedModalOpen(true);
          } catch (err: any) {
            setUploadError(err.message || 'Failed to extract resume content. Tip: You can also copy your resume text and use the "Paste Resume Text" tab.');
          } finally {
            setUploading(false);
          }
        };
        reader.onerror = () => {
          setUploadError('Error reading uploaded file.');
          setUploading(false);
        };
        reader.readAsDataURL(file);
      }
    } catch (err: any) {
      setUploadError(err.message || 'Upload error');
      setUploading(false);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  const handleAnalyzePastedResume = async () => {
    if (!pastedResumeText.trim() || pastedResumeText.trim().length < 20) {
      setUploadError('Please paste at least a few sentences from your resume (skills, experience, or summary).');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadProgressText('Analyzing pasted resume text with AI...');
    setUploadedFileName('Pasted_Resume.txt');

    try {
      const res = await api.parseResume({
        rawText: pastedResumeText.trim(),
        fileName: 'Pasted_Resume.txt',
      });
      setExtractedData(res.data);
      setExtractedSource(res.source);
      setExtractedModalOpen(true);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to analyze resume text.');
    } finally {
      setUploading(false);
    }
  };

  const handleLoadSampleResume = () => {
    const sample = `Alex Rivera
Senior AI Engineer & Full-Stack Developer
alex.rivera@example.com | (555) 349-2041 | San Francisco, CA

PROFESSIONAL SUMMARY
Dynamic AI Engineer with 4+ years of hands-on experience designing, training, and deploying machine learning models, retrieval-augmented generation (RAG) pipelines, and cloud-native applications. Proficient in Python, PyTorch, Vector Databases, PostgreSQL, and React.

TECHNICAL PROFICIENCIES
- Core Languages: Python, SQL, TypeScript, JavaScript
- AI & Machine Learning: PyTorch, Generative AI, LLMs, RAG, Vector Databases, Statistics, LangChain, Transformers, Model Deployment
- Web & Cloud Engineering: React, FastAPI, Node.js, PostgreSQL, Docker, Redis, AWS, Git, CI/CD

KEY PROJECTS
- Enterprise Multimodal RAG Platform: Designed an end-to-end vector retrieval system using pgvector and Gemini 3.8. Reduced semantic retrieval latency by 42%.
- Customer Churn Predictive Pipeline: Developed automated feature engineering and XGBoost ensembles with 92% ROC-AUC.
- Real-Time Edge Analytics Engine: Built stream processing pipeline utilizing Redis and FastAPI microservices.

CERTIFICATIONS
- AWS Certified Machine Learning - Specialty (Amazon Web Services, 2025)
- DeepLearning.AI Generative AI with LLMs (DeepLearning.AI, 2024)
- Google Cloud Professional Data Engineer (Google Cloud, 2024)

PROFESSIONAL EXPERIENCE
Senior AI Engineer | Apex Digital Labs (2022 - Present)
- Architected enterprise LLM tool-calling agents and structured generation pipelines.
- Spearheaded containerized deployment of inference microservices using Docker on AWS Cloud.`;

    setPastedResumeText(sample);
    setResumeMode('paste');
    setUploadError(null);
  };

  // Confirm extracted resume information & save immediately to profile
  const handleConfirmExtractedData = () => {
    if (!extractedData) return;

    let updatedFullName = formData.fullName;
    let updatedTitle = formData.title;
    let updatedSummary = formData.careerGoals;

    // Update candidate basic info if available
    if (extractedData.fullName && extractedData.fullName !== 'Extracted Candidate') {
      updatedFullName = extractedData.fullName;
      updatedTitle = extractedData.title || formData.title;
      updatedSummary = extractedData.summary || formData.careerGoals;
      setFormData((prev) => ({
        ...prev,
        fullName: updatedFullName,
        title: updatedTitle,
        careerGoals: updatedSummary,
      }));
    }

    // Append newly inferred skills labeled strictly as "isInferred: true"
    const existingNames = new Set(skillsList.map((s) => s.name.toLowerCase()));
    const newSkillsToAdd: SkillItem[] = [];

    if (extractedData.inferredSkills && Array.isArray(extractedData.inferredSkills)) {
      for (const raw of extractedData.inferredSkills) {
        if (!existingNames.has(raw.name.toLowerCase())) {
          newSkillsToAdd.push({
            id: `sk-inferred-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            name: raw.name,
            category: (raw.category as any) || 'ai_ml',
            currentLevel: (raw.inferredLevel as SkillLevel) || 'Intermediate',
            currentScore: raw.inferredLevel === 'Advanced' ? 80 : raw.inferredLevel === 'Expert' ? 90 : 65,
            requiredLevel: 'Advanced',
            requiredScore: 85,
            evidenceSource: 'resume_inferred',
            confidenceScore: raw.confidenceScore != null ? Math.round(raw.confidenceScore <= 1 ? raw.confidenceScore * 100 : raw.confidenceScore) : 80,
            isInferred: true,
          });
        }
      }
    }

    const updatedSkills = [...skillsList, ...newSkillsToAdd];
    setSkillsList(updatedSkills);

    // Deduplicate and merge projects without duplicates
    const seenProjectTitles = new Set<string>();
    const updatedProjects: typeof projectsList = [];

    // 1. Fresh extracted projects from resume
    if (extractedData.projects && Array.isArray(extractedData.projects) && extractedData.projects.length > 0) {
      for (const p of extractedData.projects) {
        const rawTitle = (p.title || '').trim();
        const norm = rawTitle.toLowerCase();
        if (norm && !seenProjectTitles.has(norm)) {
          seenProjectTitles.add(norm);
          updatedProjects.push({
            id: `proj-ext-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            title: rawTitle,
            description: p.description || 'Technical project extracted from uploaded document.',
            technologies: Array.isArray(p.technologies) && p.technologies.length > 0 ? p.technologies : ['Python', 'SQL'],
          });
        }
      }
    }

    // 2. Existing projects that do not duplicate extracted projects
    for (const p of projectsList) {
      const rawTitle = (p.title || '').trim();
      const norm = rawTitle.toLowerCase();
      if (norm && !seenProjectTitles.has(norm)) {
        seenProjectTitles.add(norm);
        updatedProjects.push(p);
      }
    }
    setProjectsList(updatedProjects);

    // Deduplicate and merge certifications without duplicates
    const seenCertNames = new Set<string>();
    const updatedCerts: typeof certsList = [];

    // 1. Fresh extracted certifications from resume
    if (extractedData.certifications && Array.isArray(extractedData.certifications) && extractedData.certifications.length > 0) {
      for (const c of extractedData.certifications) {
        const rawName = (c.name || '').trim();
        const norm = rawName.toLowerCase();
        if (norm && !seenCertNames.has(norm)) {
          seenCertNames.add(norm);
          updatedCerts.push({
            id: `cert-ext-${Date.now()}-${Math.random().toString(36).substring(7)}`,
            name: rawName,
            issuer: c.issuer || 'Accredited Issuer',
            year: c.year ? String(c.year) : new Date().getFullYear().toString(),
          });
        }
      }
    }

    // 2. Existing certifications that do not duplicate extracted ones
    for (const c of certsList) {
      const rawName = (c.name || '').trim();
      const norm = rawName.toLowerCase();
      if (norm && !seenCertNames.has(norm)) {
        seenCertNames.add(norm);
        updatedCerts.push(c);
      }
    }
    setCertsList(updatedCerts);

    // Add work experience
    let updatedWork = [...expList];
    if (extractedData.workExperience && Array.isArray(extractedData.workExperience) && extractedData.workExperience.length > 0) {
      const newExp = extractedData.workExperience.map((w: any, idx: number) => ({
        id: `exp-ext-${Date.now()}-${idx}`,
        role: w.role || 'Software Engineer',
        company: w.company || 'Technology Company',
        duration: w.duration || '2023 - Present',
        highlights: Array.isArray(w.highlights) ? w.highlights : ['Technical responsibilities and contributions.'],
      }));
      updatedWork = [...newExp, ...expList.slice(0, 1)];
      setExpList(updatedWork);
    }

    const newResumeMeta = {
      fileName: uploadedFileName || 'Candidate_Resume.pdf',
      extractedAt: new Date().toISOString(),
      summary: extractedData.summary || `Extracted profile with ${newSkillsToAdd.length} inferred skills, ${extractedData.projects?.length || 0} projects, and ${extractedData.certifications?.length || 0} certifications.`,
    };

    // Save directly to persistent profile context
    updateProfile({
      ...formData,
      fullName: updatedFullName,
      title: updatedTitle,
      careerGoals: updatedSummary,
      skills: updatedSkills,
      projects: updatedProjects,
      certifications: updatedCerts,
      workExperience: updatedWork,
      resumeMetadata: newResumeMeta,
    });

    setExtractedModalOpen(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Header & Save Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Learner Identity & Competency Profile</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Learner Profile</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your personal background, verified skills, and resume metadata.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {saveSuccess && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Saved Successfully!</span>
            </span>
          )}
          <button
            onClick={handleSaveProfile}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile</span>
          </button>
        </div>
      </div>

      {/* AI Resume Parser & Inferred Competencies Section */}
      <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-slate-50 border border-blue-200/90 rounded-2xl p-6 shadow-xs space-y-4">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-sm">AI-Powered Resume Skill Extractor</h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                Gemini 3.8
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Upload your resume or paste text to automatically extract verified skills, experiences, and role fit into your competency profile.
            </p>
          </div>

        </div>

        {/* Tab Toggle: Upload File vs Paste Text */}
        <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => { setResumeMode('upload'); setUploadError(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              resumeMode === 'upload'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload Document</span>
          </button>
          <button
            type="button"
            onClick={() => { setResumeMode('paste'); setUploadError(null); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              resumeMode === 'paste'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Paste Resume Text</span>
          </button>
        </div>

        {/* Upload Mode */}
        {resumeMode === 'upload' && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) processUploadedFile(file);
            }}
            className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl transition-all ${
              isDragging
                ? 'border-blue-600 bg-blue-100/40 scale-[1.005]'
                : 'border-blue-300 hover:border-blue-500 bg-white/80'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,.txt,text/plain,.docx,.doc,text/markdown,.md"
              className="hidden"
              id="resume-file-input"
              disabled={uploading}
              onChange={handleFileUpload}
            />

            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-blue-100/70 text-blue-600 flex items-center justify-center shadow-2xs">
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                ) : (
                  <UploadCloud className="w-6 h-6" />
                )}
              </div>

              <div>
                <label
                  htmlFor="resume-file-input"
                  className="text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer underline decoration-blue-300 underline-offset-2"
                >
                  {uploading ? uploadProgressText : 'Click to choose resume file'}
                </label>
                <span className="text-xs text-slate-600"> or drag and drop here</span>
              </div>

              <p className="text-[11px] text-slate-500">
                Supports <strong>PDF (.pdf)</strong>, <strong>Word (.docx)</strong>, <strong>Text (.txt)</strong>, and <strong>Markdown (.md)</strong> up to 25MB
              </p>
            </div>
          </div>
        )}

        {/* Paste Text Mode */}
        {resumeMode === 'paste' && (
          <div className="space-y-3 bg-white p-4 rounded-xl border border-blue-200/70">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Paste your resume, CV, or LinkedIn experience summary:
              </label>
              <span className="text-[11px] text-slate-400">
                {pastedResumeText.length} characters
              </span>
            </div>

            <textarea
              rows={6}
              value={pastedResumeText}
              onChange={(e) => setPastedResumeText(e.target.value)}
              placeholder="Paste raw resume text, education, technical skills, and job history here..."
              className="w-full p-3 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono bg-slate-50/50"
              disabled={uploading}
            />

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleLoadSampleResume}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
              >
                Insert sample text
              </button>

              <button
                type="button"
                disabled={uploading || !pastedResumeText.trim()}
                onClick={handleAnalyzePastedResume}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Extract Skills with AI</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Upload Error Banner */}
        {uploadError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">{uploadError}</p>
              <p className="text-[11px] text-rose-600">
                Tip: You can switch to the <strong>Paste Resume Text</strong> tab above or click <strong>Try Sample Resume</strong> to test parsing.
              </p>
            </div>
          </div>
        )}

        {/* Existing Resume Metadata Banner */}
        {profile.resumeMetadata && !uploading && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-100 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Active Resume: <strong className="text-slate-800">{profile.resumeMetadata.fileName}</strong></span>
              <span className="text-slate-400">•</span>
              <span>Processed {new Date(profile.resumeMetadata.extractedAt).toLocaleDateString()}</span>
            </div>
            {profile.resumeMetadata.summary && (
              <span className="text-slate-600 truncate max-w-md italic">
                "{profile.resumeMetadata.summary}"
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card: Personal & Career Goals */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
              <Briefcase className="w-4 h-4 text-blue-600" />
              <span>Personal & Career Target</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Education / Job Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Organization / College</label>
                <input
                  type="text"
                  name="organization"
                  value={formData.organization}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Location</label>
                <div className="relative">
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Job Role</label>
                <select
                  name="targetRole"
                  value={formData.targetRole}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white font-medium text-slate-800"
                >
                  {targetRoles.map((r) => (
                    <option key={r.roleId} value={r.roleName}>
                      {r.roleName}
                    </option>
                  ))}
                  <option value="Custom Role">Custom Role...</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Career Goals & Aspirations</label>
              <textarea
                name="careerGoals"
                rows={3}
                value={formData.careerGoals}
                onChange={handleInputChange}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                placeholder="Describe what roles and skills you want to attain..."
              />
            </div>
          </div>

          {/* Card: Learning Preferences & Time Allocation */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
              <Clock className="w-4 h-4 text-teal-600" />
              <span>Learning Preferences & Commitments</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred Learning Style
              </label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {(['Hands-on Projects', 'Video & Visual', 'Deep Theory & Papers', 'Interactive Quizzes'] as const).map(
                  (style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, preferredLearningStyle: style }))}
                      className={`p-3 rounded-xl border text-xs font-medium text-left transition-all ${
                        formData.preferredLearningStyle === style
                          ? 'border-blue-600 bg-blue-50/70 text-blue-900 font-bold shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      {style}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Available Learning Hours / Week</label>
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                  {formData.hoursPerWeek} hrs / week
                </span>
              </div>
              <input
                type="range"
                min="4"
                max="40"
                step="2"
                name="hoursPerWeek"
                value={formData.hoursPerWeek}
                onChange={handleInputChange}
                className="w-full accent-blue-600 h-2 bg-slate-100 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>4 hrs (Casual)</span>
                <span>12 hrs (Recommended)</span>
                <span>30+ hrs (Bootcamp Pace)</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <Info className="w-3.5 h-3.5 text-blue-600" />
                <span>Verification Policy Notice</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Skills derived from resumes or self-declaration are labeled <strong className="text-slate-700">"Inferred"</strong>.
                Proficiencies are only considered fully verified after completing MCQ diagnostics or AI mock interviews.
              </p>
            </div>
          </div>
        </div>

        {/* Card: Confirmed & Inferred Skills Table */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Skills & Proficiency Portfolio</h3>
              <p className="text-xs text-slate-500">
                Skills are evaluated against {formData.targetRole} benchmark requirements.
              </p>
            </div>

            {/* Quick Add Skill Form */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Add skill (e.g. PyTorch)..."
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <select
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(e.target.value as SkillLevel)}
                className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>
              <button
                type="button"
                onClick={handleAddSkill}
                className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-bold">Skill Name</th>
                  <th className="py-2.5 px-3 font-bold">Current Proficiency</th>
                  <th className="py-2.5 px-3 font-bold">Score</th>
                  <th className="py-2.5 px-3 font-bold">Verification Evidence</th>
                  <th className="py-2.5 px-3 font-bold">Status Badge</th>
                  <th className="py-2.5 px-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {skillsList.map((skill) => (
                  <tr key={skill.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-800">{skill.name}</td>
                    <td className="py-3 px-3 text-slate-600">
                      <span className="font-medium">{skill.currentLevel}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full ${
                              skill.currentScore >= 75 ? 'bg-emerald-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${skill.currentScore}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-700">{skill.currentScore}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-500 capitalize">
                      {skill.evidenceSource.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-3">
                      {skill.isInferred ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          <Info className="w-3 h-3" /> Inferred (Unassessed)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Confirmed
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill.id)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        title="Remove skill"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Card: Projects & Certifications */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Box 1: Projects */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            {(() => {
              const dedupedProjects = projectsList.filter(
                (p, idx, self) =>
                  idx === self.findIndex((t) => t.title.trim().toLowerCase() === p.title.trim().toLowerCase())
              );

              return (
                <>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className="w-4 h-4 text-blue-600" />
                      <h3 className="font-bold text-slate-900 text-sm">Projects</h3>
                      <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200/60">
                        {dedupedProjects.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowAddProject(!showAddProject);
                        setProjectError(null);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddProject ? 'Cancel' : 'Add Project'}</span>
                    </button>
                  </div>

                  {/* Add Project Form */}
                  {showAddProject && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Project Title</label>
                        <input
                          type="text"
                          value={newProjectTitle}
                          onChange={(e) => setNewProjectTitle(e.target.value)}
                          placeholder="e.g. Distributed Vector Retrieval Pipeline"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Description</label>
                        <textarea
                          rows={2}
                          value={newProjectDesc}
                          onChange={(e) => setNewProjectDesc(e.target.value)}
                          placeholder="Short summary of architecture, impact, or outcomes..."
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Technologies (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={newProjectTech}
                          onChange={(e) => setNewProjectTech(e.target.value)}
                          placeholder="Python, PyTorch, Docker, PostgreSQL"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      {projectError && <p className="text-[11px] text-rose-600 font-semibold">{projectError}</p>}

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddProject(false)}
                          className="px-2.5 py-1 rounded-lg text-slate-500 hover:bg-slate-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleAddProject}
                          className="px-3 py-1 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
                        >
                          Save Project
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Projects List */}
                  {dedupedProjects.length === 0 ? (
                    <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center space-y-1.5 bg-slate-50/40">
                      <FolderGit2 className="w-7 h-7 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">No projects listed</p>
                      <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                        Upload your resume or PDF above to automatically display your extracted engineering projects here without duplicates.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {dedupedProjects.map((p) => {
                        const isExtracted = p.id.includes('ext');
                        return (
                          <div
                            key={p.id}
                            className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-1.5 relative group"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-bold text-xs text-slate-900">{p.title}</h4>
                                {isExtracted && (
                                  <span className="text-[9px] font-bold text-blue-700 bg-blue-100/70 border border-blue-200 px-1.5 py-0.2 rounded-md">
                                    From Resume
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveProject(p.id)}
                                title="Remove project"
                                className="text-slate-400 hover:text-rose-600 transition-colors p-1 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <p className="text-[11px] text-slate-600 leading-relaxed">{p.description}</p>

                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {p.technologies.map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] font-medium bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-700"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Box 2: Certifications */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            {(() => {
              const dedupedCerts = certsList.filter(
                (c, idx, self) =>
                  idx === self.findIndex((t) => t.name.trim().toLowerCase() === c.name.trim().toLowerCase())
              );

              return (
                <>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-600" />
                      <h3 className="font-bold text-slate-900 text-sm">Certifications</h3>
                      <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200/60">
                        {dedupedCerts.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowAddCert(!showAddCert);
                        setCertError(null);
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddCert ? 'Cancel' : 'Add Certification'}</span>
                    </button>
                  </div>

                  {/* Add Cert Form */}
                  {showAddCert && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                          Certification Name
                        </label>
                        <input
                          type="text"
                          value={newCertName}
                          onChange={(e) => setNewCertName(e.target.value)}
                          placeholder="e.g. AWS Certified Machine Learning - Specialty"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Issuer</label>
                          <input
                            type="text"
                            value={newCertIssuer}
                            onChange={(e) => setNewCertIssuer(e.target.value)}
                            placeholder="Amazon Web Services"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Year</label>
                          <input
                            type="text"
                            value={newCertYear}
                            onChange={(e) => setNewCertYear(e.target.value)}
                            placeholder="2025"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      {certError && <p className="text-[11px] text-rose-600 font-semibold">{certError}</p>}

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddCert(false)}
                          className="px-2.5 py-1 rounded-lg text-slate-500 hover:bg-slate-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleAddCert}
                          className="px-3 py-1 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700"
                        >
                          Save Certification
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Certifications List */}
                  {dedupedCerts.length === 0 ? (
                    <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center space-y-1.5 bg-slate-50/40">
                      <Award className="w-7 h-7 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">No certifications listed</p>
                      <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                        Upload your resume or PDF above to automatically display your extracted credentials here without duplicates.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {dedupedCerts.map((c) => {
                        const isExtracted = c.id.includes('ext');
                        return (
                          <div
                            key={c.id}
                            className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 flex items-center justify-between transition-colors gap-3"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-bold text-xs text-slate-900 truncate">{c.name}</h4>
                                {isExtracted && (
                                  <span className="text-[9px] font-bold text-amber-700 bg-amber-100/70 border border-amber-200 px-1.5 py-0.2 rounded-md">
                                    From Resume
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-500 block">{c.issuer}</span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                                {c.year}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCert(c.id)}
                                title="Remove certification"
                                className="text-slate-400 hover:text-rose-600 transition-colors p-1 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </form>

      {/* Structured Resume Review Modal */}
      {extractedModalOpen && extractedData && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-base text-slate-900">Review AI-Extracted Resume Details</h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                {extractedSource === 'gemini-live' ? 'Gemini 3.8 Live Parsing' : 'Parsed Fallback'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4 text-xs text-slate-700">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11px]">
                  <strong>De-duplication Notice:</strong> Any projects or certifications that match existing items in your profile will be merged seamlessly without keeping duplicates.
                </p>
              </div>

              {extractedData.summary && (
                <div>
                  <h4 className="font-bold text-slate-800 mb-1">Candidate Summary:</h4>
                  <p className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 italic">
                    "{extractedData.summary}"
                  </p>
                </div>
              )}

              {/* Extracted Projects in Modal */}
              {extractedData.projects && extractedData.projects.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Extracted Projects ({extractedData.projects.length})</span>
                  </h4>
                  <div className="space-y-2">
                    {extractedData.projects.map((p: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                        <div className="font-bold text-slate-800">{p.title}</div>
                        {p.description && <p className="text-[11px] text-slate-600">{p.description}</p>}
                        {p.technologies && (
                          <div className="flex flex-wrap gap-1">
                            {p.technologies.map((t: string) => (
                              <span key={t} className="text-[9px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Certifications in Modal */}
              {extractedData.certifications && extractedData.certifications.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-600" />
                    <span>Extracted Certifications ({extractedData.certifications.length})</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {extractedData.certifications.map((c: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-800">{c.name}</div>
                          <span className="text-[10px] text-slate-500">{c.issuer}</span>
                        </div>
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          {c.year}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Skills */}
              <div>
                <h4 className="font-bold text-slate-800 mb-1.5">
                  Extracted Skills ({extractedData.inferredSkills?.length || 0})
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {extractedData.inferredSkills?.map((s: any, idx: number) => (
                    <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800 block">{s.name}</span>
                        <span className="text-[10px] text-slate-500">Inferred: {s.inferredLevel}</span>
                      </div>
                      <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        {s.confidenceScore != null ? Math.round(s.confidenceScore <= 1 ? s.confidenceScore * 100 : s.confidenceScore) : 80}% conf.
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setExtractedModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExtractedData}
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Import to Profile</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
