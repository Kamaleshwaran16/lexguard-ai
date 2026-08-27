'use client';

import * as React from 'react';
import { Document } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DocumentStatus } from './document-status';
import { getSignedDownloadUrlAction, deleteDocumentAction } from '@/app/reviews/actions';
import { FileText, Download, Trash2, ShieldCheck, HardDrive, Calendar } from 'lucide-react';

export interface DocumentFileCardProps {
  document: Document;
  onDeleted?: () => void;
}

export function DocumentFileCard({ document: doc, onDeleted }: DocumentFileCardProps) {
  const [isDownloading, setIsDownloading] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const formattedSize = (doc.fileSizeBytes / (1024 * 1024)).toFixed(2) + ' MB';
  const formatBadge = doc.contentType.includes('pdf') ? 'PDF' : 'DOCX';
  const truncatedChecksum = `${doc.sha256Checksum.substring(0, 12)}...${doc.sha256Checksum.substring(doc.sha256Checksum.length - 8)}`;
  const uploadedDate = new Date(doc.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      setErrorMsg(null);

      // Trigger signed URL generation server action
      const res = await getSignedDownloadUrlAction(doc.id);
      if (res.error || !res.data?.signedUrl) {
        throw new Error(res.error || 'Failed to get signed download URL.');
      }

      // Trigger browser download via signed URL
      window.open(res.data.signedUrl, '_blank');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Download failed.';
      setErrorMsg(message);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${doc.filename}"? This will remove the private storage file and metadata.`)) {
      return;
    }

    try {
      setIsDeleting(true);
      setErrorMsg(null);

      const res = await deleteDocumentAction(doc.id, doc.reviewId);
      if (res.error) {
        throw new Error(res.error);
      }

      if (onDeleted) {
        onDeleted();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Deletion failed.';
      setErrorMsg(message);
      setIsDeleting(false);
    }
  };

  return (
    <Card className="bg-slate-900/80 border-slate-800 shadow-xl overflow-hidden">
      <CardContent className="p-5 space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0 mt-0.5">
              <FileText className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white truncate" title={doc.filename}>
                {doc.filename}
              </h3>

              <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 flex-wrap">
                <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[10px]">
                  {formatBadge}
                </span>
                <span className="flex items-center gap-1">
                  <HardDrive className="w-3 h-3 text-slate-500" />
                  {formattedSize}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  {uploadedDate}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={isDownloading || isDeleting}
              title="Secure Download via 15-Minute Signed URL"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              <span>{isDownloading ? 'Signing...' : 'Download'}</span>
            </Button>

            <Button
              variant="danger"
              size="sm"
              onClick={handleDelete}
              disabled={isDownloading || isDeleting}
              title="Delete Document"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Status Badge & Notice */}
        <DocumentStatus status={doc.processingStatus} />

        {/* SHA-256 Checksum Bar */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>SHA-256 Checksum:</span>
          </div>
          <span className="text-slate-300 truncate max-w-[220px]" title={doc.sha256Checksum}>
            {truncatedChecksum}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
