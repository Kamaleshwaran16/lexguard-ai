'use client';

import * as React from 'react';
import { UploadCloud, FileText, AlertTriangle, CheckCircle2, X, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { REVIEW_CONFIG } from '@/config/review';
import { uploadDocumentAction } from '@/app/reviews/actions';
import { Document } from '@/types';

export interface DocumentUploadProps {
  reviewId: string;
  onUploadSuccess?: (doc: Document) => void;
}

export function DocumentUpload({ reviewId, onUploadSuccess }: DocumentUploadProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadSuccess, setUploadSuccess] = React.useState(false);

  const handleFileSelect = (file: File) => {
    setValidationError(null);
    setUploadSuccess(false);

    // 1. Non-empty check
    if (file.size === 0) {
      setValidationError('Selected file is empty (0 bytes).');
      setSelectedFile(null);
      return;
    }

    // 2. Extension check
    const filename = file.name.toLowerCase();
    const isPdf = filename.endsWith('.pdf');
    const isDocx = filename.endsWith('.docx');

    if (!isPdf && !isDocx) {
      setValidationError(`Unsupported file extension for "${file.name}". Only .pdf and .docx files are allowed.`);
      setSelectedFile(null);
      return;
    }

    // 3. File size check (10MB)
    if (file.size > REVIEW_CONFIG.supportedFileTypes.maxFileSizeBytes) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      setValidationError(`File size (${sizeMB}MB) exceeds the maximum allowed limit of 10MB.`);
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile || isUploading) return;

    try {
      setIsUploading(true);
      setValidationError(null);

      const formData = new FormData();
      formData.append('reviewId', reviewId);
      formData.append('file', selectedFile);

      const result = await uploadDocumentAction(null, formData);

      if (result.error) {
        setValidationError(result.error);
        setIsUploading(false);
        return;
      }

      setUploadSuccess(true);
      setIsUploading(false);

      if (onUploadSuccess && result.data) {
        onUploadSuccess(result.data as Document);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Upload failed due to a server error.';
      setValidationError(message);
      setIsUploading(false);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setValidationError(null);
    setUploadSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={handleInputChange}
        id="contract-file-upload"
      />

      {/* Validation Error Alert */}
      {validationError && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2 animate-in fade-in duration-200">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">{validationError}</div>
        </div>
      )}

      {/* Success Banner */}
      {uploadSuccess && (
        <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Document uploaded successfully and queued for analysis!</span>
        </div>
      )}

      {/* Dropzone Container */}
      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center transition-all cursor-pointer ${
            isDragOver
              ? 'border-blue-500 bg-blue-500/10'
              : 'border-slate-800 hover:border-slate-700 bg-slate-950/40 hover:bg-slate-900/40'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>

          <p className="text-xs font-semibold text-slate-200">
            Drag & drop your contract PDF or DOCX file here
          </p>

          <p className="text-[11px] text-slate-500 mt-1">
            or click to browse local files from your device
          </p>

          <div className="flex items-center gap-2 mt-4 text-[10px] text-slate-400">
            <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono">PDF</span>
            <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono">DOCX</span>
            <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono">Max 10MB</span>
            <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono">Max 50 Pages</span>
          </div>
        </div>
      ) : (
        /* Selected File Preview Card */
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
              <FileText className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate" title={selectedFile.name}>
                {selectedFile.name}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                <span className="uppercase font-mono text-[10px]">
                  {selectedFile.name.endsWith('.pdf') ? 'PDF' : 'DOCX'}
                </span>
                <span>•</span>
                <span>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="sm"
              onClick={handleUploadSubmit}
              disabled={isUploading}
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <span>Upload Contract</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </>
              )}
            </Button>

            <button
              onClick={clearSelection}
              disabled={isUploading}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Remove selected file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
