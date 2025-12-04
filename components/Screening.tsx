import React, { useState, useRef } from 'react';
import { Upload, Check, AlertCircle, Loader2, FileText, Trash2, FileUp, X } from 'lucide-react';
import { analyzeResume } from '../services/geminiService';
import { ScreeningResult } from '../types';

const Screening: React.FC = () => {
  const [jobDesc, setJobDesc] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<ScreeningResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // File Upload State
  const [inputMode, setInputMode] = useState<'upload' | 'text'>('upload');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    setError(null);
    
    // Simple text file reading. 
    // In a production app, you'd use a backend or library for PDF/Docx.
    if (file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        setResumeText(e.target?.result as string);
      };
      reader.readAsText(file);
    } else {
      // Allow the file name to show, but warn about content extraction
      // For the purpose of this AI demo, we will warn the user.
      setResumeText(''); 
      setError(`Auto-extraction for ${file.type || 'this file type'} is not supported in this demo. Please copy-paste the text content manually if the analysis fails.`);
    }
  };

  const clearFile = () => {
    setFileName(null);
    setResumeText('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setError(null);
  };

  const handleAnalysis = async () => {
    if (!jobDesc.trim()) {
      setError("Please enter a job description.");
      return;
    }
    if (!resumeText.trim()) {
      setError("Please provide resume content (upload a text file or paste text).");
      return;
    }
    
    setIsAnalyzing(true);
    setError(null);
    try {
      const data = await analyzeResume(jobDesc, resumeText);
      setResult(data);
    } catch (err) {
      setError('Failed to analyze resume. Please check your API key and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50 ring-green-100';
    if (score >= 60) return 'text-orange-600 bg-orange-50 ring-orange-100';
    return 'text-red-600 bg-red-50 ring-red-100';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-in slide-in-from-bottom-4 duration-500 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-900">CV Screening</h1>
        <p className="text-gray-500">AI-powered fit analysis and scoring.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Left Column: Inputs */}
        <div className="lg:col-span-5 flex flex-col space-y-4 overflow-y-auto pr-2 custom-scrollbar">
          
          {/* Job Description */}
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col flex-1 min-h-[200px]">
            <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
              <FileText size={16} className="mr-2 text-brand-500" />
              Job Description
            </label>
            <textarea
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder="Paste the full job description here (responsibilities, requirements, etc.)..."
              className="w-full flex-1 p-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none text-sm transition-all bg-gray-50 focus:bg-white"
            />
          </div>

          {/* Resume Input */}
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col flex-1 min-h-[250px]">
            <div className="flex justify-between items-center mb-4">
              <label className="text-sm font-semibold text-gray-700 flex items-center">
                <FileUp size={16} className="mr-2 text-brand-500" />
                Candidate Resume
              </label>
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button 
                  onClick={() => setInputMode('upload')}
                  className={`text-xs px-3 py-1.5 rounded-md transition-all font-medium ${inputMode === 'upload' ? 'bg-white text-brand-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Upload File
                </button>
                <button 
                  onClick={() => setInputMode('text')}
                  className={`text-xs px-3 py-1.5 rounded-md transition-all font-medium ${inputMode === 'text' ? 'bg-white text-brand-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Paste Text
                </button>
              </div>
            </div>

            {inputMode === 'upload' ? (
              <div className="flex-1">
                {!fileName ? (
                  <div 
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`h-full border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-200 ${
                      isDragging ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-brand-400 hover:bg-gray-50'
                    }`}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      accept=".txt,.md"
                      className="hidden" 
                    />
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                      <Upload className="text-gray-400" size={24} />
                    </div>
                    <p className="text-sm font-medium text-gray-700">Click to upload or drag and drop</p>
                    <p className="text-xs text-gray-400 mt-1">Supported: .txt, .md (Text files)</p>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center border border-gray-200 rounded-xl bg-gray-50 p-6 text-center relative group">
                    <button 
                      onClick={clearFile}
                      className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                    >
                      <X size={16} />
                    </button>
                    <FileText size={40} className="text-brand-500 mb-3" />
                    <p className="text-sm font-medium text-gray-900 truncate max-w-full px-4">{fileName}</p>
                    <p className="text-xs text-green-600 mt-1 flex items-center">
                      <Check size={12} className="mr-1" /> Ready for analysis
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste the parsed resume text content here..."
                className="w-full flex-1 p-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none resize-none text-sm transition-all bg-gray-50 focus:bg-white font-mono"
              />
            )}
          </div>

          <div className="pt-2">
            <button
              onClick={handleAnalysis}
              disabled={isAnalyzing || !jobDesc || !resumeText}
              className={`w-full py-4 px-4 rounded-xl flex items-center justify-center space-x-2 font-semibold text-lg transition-all shadow-lg transform active:scale-[0.99] ${
                isAnalyzing || !jobDesc || !resumeText
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                  : 'bg-brand-600 text-white hover:bg-brand-700 hover:shadow-xl'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="animate-spin" size={24} />
                  <span>Analyzing Candidate Fit...</span>
                </>
              ) : (
                <>
                  <Check size={24} />
                  <span>Analyze Fit</span>
                </>
              )}
            </button>
          </div>
          
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 text-red-700 rounded-xl flex items-start space-x-3 text-sm animate-in fade-in slide-in-from-top-2">
              <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-7 h-full min-h-0 overflow-hidden">
          {result ? (
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl h-full flex flex-col animate-in fade-in zoom-in-95 duration-500 overflow-hidden">
              {/* Result Header */}
              <div className="p-6 border-b border-gray-100 bg-gradient-to-br from-gray-50 to-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{result.candidateName || 'Candidate Analysis'}</h2>
                    <div className="mt-2 flex items-center space-x-2">
                      <span className="text-sm text-gray-500">Recommendation:</span>
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold border ${
                        result.recommendedDecision === 'Interview' ? 'bg-green-50 text-green-700 border-green-200' :
                        result.recommendedDecision === 'Hold' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                        'bg-red-50 text-red-700 border-red-200'
                      }`}>
                        {result.recommendedDecision.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className={`flex flex-col items-center justify-center w-24 h-24 rounded-full ring-8 ring-opacity-30 ${getScoreColor(result.matchScore)} shadow-sm`}>
                    <span className="text-3xl font-bold">{result.matchScore}</span>
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-70">Match</span>
                  </div>
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                
                {/* Summary */}
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                  <h3 className="text-sm font-semibold text-blue-900 mb-2 flex items-center">
                    <FileText size={16} className="mr-2" />
                    Executive Summary
                  </h3>
                  <p className="text-gray-700 text-sm leading-relaxed">{result.summary}</p>
                </div>

                {/* Strengths & Weaknesses Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-green-100 bg-green-50/30 rounded-xl p-4">
                    <h4 className="text-sm font-bold text-green-800 mb-3 flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      Key Strengths
                    </h4>
                    <ul className="space-y-2">
                      {result.strengths.map((str, i) => (
                        <li key={i} className="text-sm text-gray-700 flex items-start bg-white p-2 rounded border border-green-100 shadow-sm">
                          <Check size={14} className="mt-0.5 mr-2 flex-shrink-0 text-green-600" />
                          <span className="leading-snug">{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border border-red-100 bg-red-50/30 rounded-xl p-4">
                    <h4 className="text-sm font-bold text-red-800 mb-3 flex items-center">
                      <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                      Potential Gaps
                    </h4>
                    <ul className="space-y-2">
                      {result.weaknesses.map((weak, i) => (
                        <li key={i} className="text-sm text-gray-700 flex items-start bg-white p-2 rounded border border-red-100 shadow-sm">
                          <AlertCircle size={14} className="mt-0.5 mr-2 flex-shrink-0 text-red-600" />
                          <span className="leading-snug">{weak}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                
                {/* Skills Gap Analysis */}
                {result.missingSkills && result.missingSkills.length > 0 && (
                   <div className="border border-gray-200 rounded-xl p-4">
                     <h3 className="text-sm font-semibold text-gray-900 mb-3">Missing Critical Skills</h3>
                     <div className="flex flex-wrap gap-2">
                       {result.missingSkills.map((skill, i) => (
                         <span key={i} className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-full border border-gray-200">
                           {skill}
                         </span>
                       ))}
                     </div>
                   </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 bg-white border border-gray-200 rounded-xl border-dashed p-8 text-center">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                <Loader2 size={40} className="text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Analyze</h3>
              <p className="text-sm text-gray-500 max-w-sm mx-auto">
                Provide a job description and a candidate resume to let the AI generate a comprehensive fit report and score.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Screening;
