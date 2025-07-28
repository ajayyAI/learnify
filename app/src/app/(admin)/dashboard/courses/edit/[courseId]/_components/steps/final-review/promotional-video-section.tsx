'use client';

import { VideoPlayer } from '@/components/global/video-player';
import { Button } from '@/components/ui/button';
import { Edit, Play, Video } from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const PromotionalVideoSection: React.FC = () => {
  const { form, navigateToStep } = useCourseForm();
  const formData = form.getValues();

  const handleGoToCourseInfo = () => {
    navigateToStep('course-info');
  };

  return (
    <FormSection
      title="Promotional Video"
      description="Preview video to attract students"
      icon={<Play size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleGoToCourseInfo}
          className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
        >
          <Edit size={14} className="mr-1" />
          Edit
        </Button>
      }
    >
      {formData.courseInfo.promoVideo ? (
        <div className="relative aspect-video overflow-hidden rounded-xl bg-background/30 backdrop-blur-sm">
          {formData.courseInfo.promoVideo instanceof File ? (
            <video
              src={URL.createObjectURL(formData.courseInfo.promoVideo)}
              className="h-full w-full object-cover"
              controls={false}
            >
              <track kind="captions" src="" label="English captions" />
            </video>
          ) : typeof formData.courseInfo.promoVideo === 'string' ? (
            <Image
              src={formData.courseInfo.promoVideo}
              alt="Promotional Video"
              fill
              className="object-cover"
            />
          ) : formData.courseInfo.promoVideo &&
            typeof formData.courseInfo.promoVideo === 'object' &&
            formData.courseInfo.promoVideo.muxPlaybackId ? (
            <VideoPlayer
              playbackId={formData.courseInfo.promoVideo.muxPlaybackId}
              title="Promotional Video"
              autoPlay={false}
              muted={true}
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-black/10">
              <Video size={48} className="text-muted-foreground" />
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border-2 border-border border-dashed bg-background/30 p-8 text-center backdrop-blur-sm">
          <div className="flex flex-col items-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-background/50">
              <Video size={24} className="text-muted-foreground" />
            </div>
            <div>
              <p className="mb-1 font-medium text-foreground">
                No promotional video added
              </p>
              <p className="text-muted-foreground text-sm">
                Adding a promotional video can increase course engagement by 40%
              </p>
            </div>
            <Button
              type="button"
              onClick={handleGoToCourseInfo}
              variant="outline"
              className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
            >
              <Edit size={14} className="mr-1" />
              Add Video
            </Button>
          </div>
        </div>
      )}
    </FormSection>
  );
};

export default PromotionalVideoSection;
