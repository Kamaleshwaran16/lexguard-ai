'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DocumentUpload } from '@/components/documents/document-upload';
import { createReviewAction } from '@/app/reviews/actions';
import { REVIEW_CONFIG } from '@/config/review';
import { FileText, AlertTriangle, ArrowRight, CheckCircle2, Shield } from 'lucide-react';

export default function NewReviewPage() {
  const router = useRouter();

  const [title, setTitle] = React.useState('Vendor Service Agreement (Sample)');
  const [createdReviewId, setCreatedReviewId] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const formData = new FormData();
      formData.append('title', title.trim());

      const res = await createReviewAction(null, formData);

      if (res.error || !res.data?.reviewId) {
        setErrorMessage(res.error || 'Failed to create review session.');
        setIsSubmitting(false);
        return;
      }

      setCreatedReviewId(res.data.reviewId);
      setIsSubmitting(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred while creating the review.';
      setErrorMessage(message);
      setIsSubmitting(false);
    }
  };

  const handleUploadSuccess = () => {
    if (createdReviewId) {
      router.push(`/reviews/${createdReviewId}`);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Reviews', href: '/reviews' },
          { label: 'New Review' },
        ]}
        title="Start a Contract Review"
        description="Create a review session, upload your vendor service agreement, and queue the document for AI risk analysis."
      />

      {/* Step Progress Bar */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className={`p-3 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
          !createdReviewId
            ? 'bg-blue-600/10 border-blue-500/30 text-blue-400'
            : 'bg-slate-900/60 border-slate-800 text-emerald-400'
        }`}>
          <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
            !createdReviewId ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-slate-950'
          }`}>
            {createdReviewId ? <CheckCircle2 className="w-3.5 h-3.5" /> : '1'}
          </span>
          <span>1. Review Details</span>
        </div>

        <div className={`p-3 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
          createdReviewId
            ? 'bg-blue-600/10 border-blue-500/30 text-blue-400'
            : 'bg-slate-900 border-slate-800 text-slate-400 opacity-60'
        }`}>
          <span className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
            createdReviewId ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
          }`}>
            2
          </span>
          <span>2. Upload Contract</span>
        </div>

        <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-400 flex items-center gap-2 opacity-60">
          <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 text-[11px] flex items-center justify-center">
            3
          </span>
          <span>3. Analysis Workspace</span>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Step 1: Review Parameters Form */}
      {!createdReviewId ? (
        <form onSubmit={handleCreateReview}>
          <Card className="bg-slate-900/80 border-slate-800 shadow-xl">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <span>Step 1: Review Session Parameters</span>
              </CardTitle>
              <CardDescription>
                Define the review title and scope before uploading the contract document.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300" htmlFor="review-title">
                  Contract Title / Name <span className="text-rose-400">*</span>
                </label>
                <Input
                  id="review-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Acme Corp Vendor SLA Agreement 2026"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Contract Type</label>
                  <Select defaultValue="VENDOR_AGREEMENT">
                    <option value="VENDOR_AGREEMENT">{REVIEW_CONFIG.primaryScope.contractType} (MVP Default)</option>
                    <option value="NDA">Non-Disclosure Agreement (NDA)</option>
                    <option value="DPA">Data Processing Addendum (DPA)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Review Profile</label>
                  <Select defaultValue="PROFILE_01">
                    <option value="PROFILE_01">{REVIEW_CONFIG.primaryScope.reviewProfile} (v1.0)</option>
                  </Select>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex justify-end gap-3 border-t border-slate-800">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push('/reviews')}
              >
                Cancel
              </Button>

              <Button type="submit" variant="primary" size="sm" disabled={isSubmitting || !title.trim()}>
                <span>{isSubmitting ? 'Creating Review...' : 'Proceed to Document Upload'}</span>
                {!isSubmitting && <ArrowRight className="w-4 h-4 ml-1" />}
              </Button>
            </CardFooter>
          </Card>
        </form>
      ) : (
        /* Step 2: Contract File Upload Dropzone */
        <Card className="bg-slate-900/80 border-slate-800 shadow-xl">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>Step 2: Upload Contract File for Review</span>
            </CardTitle>
            <CardDescription>
              Review session created. Select and upload your vendor agreement PDF or DOCX file to queue it for analysis.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <DocumentUpload
              reviewId={createdReviewId}
              onUploadSuccess={handleUploadSuccess}
            />

            <div className="p-3.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed text-[11px]">
                <strong className="font-semibold">Private & Encrypted Storage:</strong> Uploaded contract files are securely stored in tenant-scoped private object storage with SHA-256 integrity verification.
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex justify-between border-t border-slate-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/reviews/${createdReviewId}`)}
            >
              Skip Upload & View Review Workspace
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
