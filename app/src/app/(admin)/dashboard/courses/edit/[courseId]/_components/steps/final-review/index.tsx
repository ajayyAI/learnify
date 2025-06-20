'use client';

import { useEffect, useState } from 'react';
import { useCourseFormStore } from '../../../store/course-form-store';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, Eye, Edit, Rocket, Clock, Users, DollarSign, FileText, LayoutList } from 'lucide-react';

import FormSection from '../../forms/form-section';
import ToggleSwitch from '../../forms/toggle-switch';

const FinalReviewStep: React.FC = () => {
  const { 
    courseInfo,
    pricing,
    curriculum,
    content,
    instructor,
    publish,
    updatePublish,
    setStepValid,
    setStepCompleted,
    publishCourse,
    isSaving,
    steps
  } = useCourseFormStore();

  const [isPublishing, setIsPublishing] = useState(false);

  // Update step validation status
  useEffect(() => {
    const allStepsValid = steps.slice(0, -1).every(step => step.isValid);
    setStepValid(6, allStepsValid);
    if (allStepsValid) {
      setStepCompleted(6, true);
    }
  }, [steps, setStepValid, setStepCompleted]);

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      await publishCourse();
      // Redirect or show success message
    } catch (error) {
      console.error('Failed to publish course:', error);
    } finally {
      setIsPublishing(false);
    }
  };

  const getCompletionProgress = () => {
    const completedSteps = steps.filter(step => step.isCompleted).length;
    return Math.round((completedSteps / steps.length) * 100);
  };

  const formatPrice = (price: number, currency: string) => {
    const symbols = { USD: '$', EUR: '€', GBP: '£' };
    return `${symbols[currency as keyof typeof symbols] || '$'}${price.toFixed(2)}`;
  };

  const getTotalDuration = () => {
    return curriculum.chapters.reduce((total, chapter) => {
      return total + chapter.lessons.reduce((chapterTotal, lesson) => {
        if (lesson.duration) {
          const [minutes, seconds] = lesson.duration.split(':').map(Number);
          return chapterTotal + minutes * 60 + seconds;
        }
        return chapterTotal;
      }, 0);
    }, 0);
  };

  const formatDuration = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getTotalLessons = () => {
    return curriculum.chapters.reduce((total, chapter) => total + chapter.lessons.length, 0);
  };

  const getVideoLessons = () => {
    return curriculum.chapters.reduce((total, chapter) => {
      return total + chapter.lessons.filter(lesson => lesson.contentType === 'VIDEO').length;
    }, 0);
  };

  const getUploadedVideos = () => {
    return Object.keys(content.lessonContents).length;
  };

  const validationIssues = [
    ...(courseInfo.title.length < 10 ? ['Course title is too short'] : []),
    ...(courseInfo.description.length < 100 ? ['Course description is too short'] : []),
    ...(curriculum.chapters.length === 0 ? ['No chapters added'] : []),
    ...(getTotalLessons() === 0 ? ['No lessons added'] : []),
    ...(getVideoLessons() > 0 && getUploadedVideos() === 0 ? ['No videos uploaded for video lessons'] : []),
    ...(instructor.primaryInstructor.length === 0 ? ['Primary instructor not specified'] : []),
    ...(instructor.instructorBio.length < 50 ? ['Instructor bio is too short'] : []),
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Course Summary */}
          <FormSection
            title="Course Summary"
            description="Review all course details before publishing"
            icon={<Eye size={20} />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-lg mb-2">{courseInfo.title}</h4>
                  <p className="text-muted-foreground text-sm">{courseInfo.subtitle}</p>
                  <div className="flex items-center space-x-2 mt-2">
                    <Badge variant="outline">{courseInfo.level}</Badge>
                    <Badge variant="outline">{courseInfo.language}</Badge>
                    <Badge variant="outline">{courseInfo.category}</Badge>
                  </div>
                </div>
                
                <div className="text-sm text-muted-foreground">
                  <p className="line-clamp-3">{courseInfo.description}</p>
                </div>

                {courseInfo.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {courseInfo.tags.slice(0, 5).map((tag, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                    {courseInfo.tags.length > 5 && (
                      <Badge variant="secondary" className="text-xs">
                        +{courseInfo.tags.length - 5} more
                      </Badge>
                    )}
                  </div>
                )}
              </div>

              {/* Course Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <LayoutList size={24} className="mx-auto text-primary mb-2" />
                  <div className="text-lg font-bold">{curriculum.chapters.length}</div>
                  <div className="text-xs text-muted-foreground">Chapters</div>
                </div>
                
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <FileText size={24} className="mx-auto text-primary mb-2" />
                  <div className="text-lg font-bold">{getTotalLessons()}</div>
                  <div className="text-xs text-muted-foreground">Lessons</div>
                </div>
                
                {getTotalDuration() > 0 && (
                  <div className="bg-muted/50 rounded-lg p-4 text-center">
                    <Clock size={24} className="mx-auto text-primary mb-2" />
                    <div className="text-lg font-bold">{formatDuration(getTotalDuration())}</div>
                    <div className="text-xs text-muted-foreground">Duration</div>
                  </div>
                )}
                
                <div className="bg-muted/50 rounded-lg p-4 text-center">
                  <DollarSign size={24} className="mx-auto text-primary mb-2" />
                  <div className="text-lg font-bold">
                    {pricing.isFree ? 'FREE' : formatPrice(pricing.basePrice, pricing.currency)}
                  </div>
                  <div className="text-xs text-muted-foreground">Price</div>
                </div>
              </div>
            </div>
          </FormSection>

          {/* Learning Objectives & Prerequisites */}
          <FormSection
            title="Learning Path"
            icon={<CheckCircle size={20} />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3">What students will learn:</h4>
                <ul className="space-y-2">
                  {courseInfo.learningObjectives.filter(obj => obj.trim()).map((objective, index) => (
                    <li key={index} className="flex items-start space-x-2 text-sm">
                      <CheckCircle size={16} className="text-green-600 mt-0.5 flex-shrink-0" />
                      <span>{objective}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              {courseInfo.prerequisites.filter(req => req.trim()).length > 0 && (
                <div>
                  <h4 className="font-medium mb-3">Prerequisites:</h4>
                  <ul className="space-y-2">
                    {courseInfo.prerequisites.filter(req => req.trim()).map((prerequisite, index) => (
                      <li key={index} className="flex items-start space-x-2 text-sm">
                        <AlertCircle size={16} className="text-yellow-600 mt-0.5 flex-shrink-0" />
                        <span>{prerequisite}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </FormSection>

          {/* Instructor Summary */}
          <FormSection
            title="Instructor Information"
            icon={<Users size={20} />}
          >
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold">{instructor.primaryInstructor}</h4>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-3">
                  {instructor.instructorBio}
                </p>
              </div>
              
              {instructor.credentials.length > 0 && (
                <div>
                  <h5 className="font-medium text-sm mb-2">Credentials:</h5>
                  <div className="flex flex-wrap gap-2">
                    {instructor.credentials.slice(0, 3).map((credential, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {credential}
                      </Badge>
                    ))}
                    {instructor.credentials.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{instructor.credentials.length - 3} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </FormSection>

          {/* Publishing Settings */}
          <FormSection
            title="Publishing Settings"
            icon={<Rocket size={20} />}
          >
            <div className="space-y-4">
              <ToggleSwitch
                label="Schedule Publishing"
                description="Publish the course at a specific date and time"
                checked={publish.schedulePublish}
                onChange={(checked) => updatePublish({ schedulePublish: checked })}
              />

              {publish.schedulePublish && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-6">
                  <div>
                    <label className="text-sm font-medium">Publish Date</label>
                    <input
                      type="date"
                      value={publish.publishDate}
                      onChange={(e) => updatePublish({ publishDate: e.target.value })}
                      className="w-full mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Publish Time</label>
                    <input
                      type="time"
                      value={publish.publishTime}
                      onChange={(e) => updatePublish({ publishTime: e.target.value })}
                      className="w-full mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">SEO Description</label>
                  <textarea
                    value={publish.metaDescription}
                    onChange={(e) => updatePublish({ metaDescription: e.target.value })}
                    placeholder="Brief description for search engines and social media"
                    rows={3}
                    className="w-full mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                  />
                </div>
              </div>
            </div>
          </FormSection>
        </div>

        {/* Sidebar - Validation & Actions */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-6">
            
            {/* Validation Status */}
            <FormSection
              title="Validation Status"
              icon={validationIssues.length === 0 ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
              className={validationIssues.length === 0 ? "bg-green-50 border-green-200" : "bg-yellow-50 border-yellow-200"}
            >
              {validationIssues.length === 0 ? (
                <div className="text-center">
                  <CheckCircle size={32} className="mx-auto text-green-600 mb-3" />
                  <h3 className="font-semibold text-green-800 mb-2">Ready to Publish!</h3>
                  <p className="text-green-700 text-sm">
                    All validation checks passed. Your course is ready to go live.
                  </p>
                </div>
              ) : (
                <div>
                  <h3 className="font-semibold text-yellow-800 mb-3">Issues to Address:</h3>
                  <ul className="space-y-2">
                    {validationIssues.map((issue, index) => (
                      <li key={index} className="flex items-start space-x-2 text-sm text-yellow-700">
                        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                        <span>{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </FormSection>

            {/* Course Progress */}
            <FormSection
              title="Course Progress"
              icon={<CheckCircle size={18} />}
              className="bg-muted/50"
            >
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary mb-1">
                    {getCompletionProgress()}%
                  </div>
                  <div className="text-sm text-muted-foreground">Complete</div>
                </div>

                <div className="space-y-2">
                  {steps.map((step) => (
                    <div key={step.id} className="flex items-center justify-between text-sm">
                      <span className={step.isCompleted ? "text-green-600" : "text-muted-foreground"}>
                        {step.label}
                      </span>
                      {step.isCompleted ? (
                        <CheckCircle size={16} className="text-green-600" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </FormSection>

            {/* Publishing Actions */}
            <div className="space-y-3">
              <Button
                onClick={handlePublish}
                disabled={validationIssues.length > 0 || isPublishing || isSaving}
                className="w-full"
                size="lg"
              >
                {isPublishing ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Rocket size={20} className="mr-2" />
                    {publish.schedulePublish ? 'Schedule Course' : 'Publish Course'}
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => updatePublish({ publishStatus: 'draft' })}
              >
                <Edit size={16} className="mr-2" />
                Save as Draft
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinalReviewStep;
