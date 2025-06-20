'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useCourseFormStore, type ContentUpload } from '../../../store/course-form-store';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { UploadCloud, Video, File, Trash2, Play, Download } from 'lucide-react';

import FormSection from '../../forms/form-section';

// Validation schema
const contentUploadSchema = z.object({
  promoVideo: z.any().optional(),
  resources: z.array(z.any()).optional(),
  lessonContents: z.record(z.any()).optional(),
});

const ContentUploadStep: React.FC = () => {
  const { 
    content, 
    updateContent,
    setStepValid,
    setStepCompleted,
    curriculum
  } = useCourseFormStore();

  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const {
    watch,
    setValue,
    formState: { isValid },
  } = useForm<ContentUpload>({
    resolver: zodResolver(contentUploadSchema),
    mode: 'onChange',
    defaultValues: content,
  });

  const watchedValues = watch();

  // Update store when form values change
  useEffect(() => {
    updateContent(watchedValues);
  }, [watchedValues, updateContent]);

  // Update step validation status
  useEffect(() => {
    const hasRequiredContent = curriculum.chapters.some(chapter => 
      chapter.lessons.some(lesson => lesson.contentType === 'VIDEO')
    );
    const hasUploadedContent = Object.keys(content.lessonContents).length > 0 || !!content.promoVideo;
    
    setStepValid(4, hasRequiredContent ? hasUploadedContent : true);
    if (hasUploadedContent || !hasRequiredContent) {
      setStepCompleted(4, true);
    }
  }, [content, curriculum, setStepValid, setStepCompleted]);

  const handlePromoVideoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith('video/')) {
      alert('Please select a video file');
      return;
    }

    setIsUploading(true);
    setUploadProgress({ promoVideo: 0 });

    // Simulate upload progress
    const uploadSimulation = setInterval(() => {
      setUploadProgress(prev => {
        const current = prev.promoVideo || 0;
        if (current >= 100) {
          clearInterval(uploadSimulation);
          setIsUploading(false);
          updateContent({ 
            promoVideo: file,
            promoVideoPreview: URL.createObjectURL(file)
          });
          return prev;
        }
        return { ...prev, promoVideo: current + 10 };
      });
    }, 200);

    // Mock API call
    console.log(`🎥 API CALL: POST /api/courses/upload-assets - Promo Video: ${file.name}`);
  };

  const handleResourceUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newResources = Array.from(files).map((file, index) => ({
      id: `resource-${Date.now()}-${index}`,
      name: file.name,
      type: file.type,
      size: formatFileSize(file.size),
      uploadDate: new Date().toISOString(),
    }));

    updateContent({
      resources: [...content.resources, ...newResources]
    });

    // Mock API call
    console.log(`📁 API CALL: POST /api/courses/upload-assets - Resources:`, newResources);
  };

  const handleLessonContentUpload = async (lessonId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    setIsUploading(true);
    setUploadProgress({ [lessonId]: 0 });

    // Simulate upload progress
    const uploadSimulation = setInterval(() => {
      setUploadProgress(prev => {
        const current = prev[lessonId] || 0;
        if (current >= 100) {
          clearInterval(uploadSimulation);
          setIsUploading(false);
          updateContent({
            lessonContents: {
              ...content.lessonContents,
              [lessonId]: file
            }
          });
          return prev;
        }
        return { ...prev, [lessonId]: current + 15 };
      });
    }, 300);

    // Mock API call
    console.log(`📹 API CALL: POST /api/courses/upload-assets - Lesson ${lessonId}: ${file.name}`);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const removeResource = (resourceId: string) => {
    updateContent({
      resources: content.resources.filter(r => r.id !== resourceId)
    });
  };

  const removeLessonContent = (lessonId: string) => {
    const newLessonContents = { ...content.lessonContents };
    delete newLessonContents[lessonId];
    updateContent({ lessonContents: newLessonContents });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent, type: 'promo' | 'resources') => {
    e.preventDefault();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (type === 'promo') {
      handlePromoVideoUpload(files);
    } else {
      handleResourceUpload(files);
    }
  };

  const videoLessons = curriculum.chapters.flatMap(chapter =>
    chapter.lessons.filter(lesson => lesson.contentType === 'VIDEO')
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Promo Video */}
          <FormSection
            title="Course Promo Video"
            description="Upload an engaging preview video for your course"
            icon={<Video size={20} />}
          >
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, 'promo')}
            >
              {content.promoVideo ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-center space-x-3">
                    <Video size={24} className="text-primary" />
                    <span className="font-medium">
                      {content.promoVideo.name || 'Promo Video'}
                    </span>
                  </div>
                  
                  {content.promoVideoPreview && (
                    <video
                      src={content.promoVideoPreview}
                      controls
                      className="mx-auto max-w-md rounded-lg"
                      style={{ maxHeight: '200px' }}
                    />
                  )}
                  
                  <div className="flex justify-center space-x-2">
                    <Button 
                      variant="outline" 
                      onClick={() => updateContent({ promoVideo: undefined, promoVideoPreview: undefined })}
                    >
                      <Trash2 size={16} className="mr-2" />
                      Remove
                    </Button>
                  </div>
                </div>
              ) : uploadProgress.promoVideo !== undefined ? (
                <div className="space-y-4">
                  <div className="w-8 h-8 mx-auto animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  <p>Uploading video...</p>
                  <Progress value={uploadProgress.promoVideo} className="w-full max-w-md mx-auto" />
                </div>
              ) : (
                <div className="space-y-4">
                  <UploadCloud size={48} className="mx-auto text-muted-foreground" />
                  <div>
                    <p className="text-lg font-medium">Drop your promo video here</p>
                    <p className="text-muted-foreground">or click to browse</p>
                  </div>
                  <Input
                    type="file"
                    accept="video/*"
                    onChange={(e) => handlePromoVideoUpload(e.target.files)}
                    className="hidden"
                    id="promo-video-upload"
                  />
                  <Button asChild variant="outline">
                    <label htmlFor="promo-video-upload" className="cursor-pointer">
                      Choose Video File
                    </label>
                  </Button>
                </div>
              )}
            </div>
          </FormSection>

          {/* Course Resources */}
          <FormSection
            title="Course Resources"
            description="Upload additional materials, PDFs, slides, or other resources"
            icon={<File size={20} />}
          >
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                dragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, 'resources')}
            >
              <File size={32} className="mx-auto text-muted-foreground mb-4" />
              <p className="font-medium mb-2">Drop files here or click to browse</p>
              <p className="text-muted-foreground text-sm mb-4">
                PDF, DOC, PPT, ZIP files are supported
              </p>
              <Input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.txt"
                onChange={(e) => handleResourceUpload(e.target.files)}
                className="hidden"
                id="resources-upload"
              />
              <Button asChild variant="outline">
                <label htmlFor="resources-upload" className="cursor-pointer">
                  <UploadCloud size={16} className="mr-2" />
                  Choose Files
                </label>
              </Button>
            </div>

            {/* Uploaded Resources */}
            {content.resources.length > 0 && (
              <div className="mt-6 space-y-3">
                <h4 className="font-medium">Uploaded Resources</h4>
                {content.resources.map((resource) => (
                  <div key={resource.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center space-x-3">
                      <File size={16} className="text-muted-foreground" />
                      <div>
                        <p className="font-medium text-sm">{resource.name}</p>
                        <p className="text-xs text-muted-foreground">{resource.size}</p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removeResource(resource.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </FormSection>

          {/* Lesson Content Uploads */}
          {videoLessons.length > 0 && (
            <FormSection
              title="Lesson Videos"
              description="Upload video content for each lesson"
              icon={<Play size={20} />}
            >
              <div className="space-y-4">
                {curriculum.chapters.map((chapter) => (
                  <div key={chapter.id}>
                    {chapter.lessons.filter(lesson => lesson.contentType === 'VIDEO').length > 0 && (
                      <div className="space-y-4">
                        <h4 className="font-medium text-lg">{chapter.title}</h4>
                        {chapter.lessons
                          .filter(lesson => lesson.contentType === 'VIDEO')
                          .map((lesson) => (
                            <div key={lesson.id} className="border rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <h5 className="font-medium">{lesson.title}</h5>
                                  <p className="text-sm text-muted-foreground">{lesson.description}</p>
                                </div>
                                <div className="flex items-center space-x-2">
                                  {content.lessonContents[lesson.id] ? (
                                    <span className="text-sm text-green-600 font-medium">Uploaded</span>
                                  ) : (
                                    <span className="text-sm text-muted-foreground">Not uploaded</span>
                                  )}
                                </div>
                              </div>

                              {content.lessonContents[lesson.id] ? (
                                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                  <div className="flex items-center space-x-3">
                                    <Play size={16} className="text-green-600" />
                                    <span className="text-sm font-medium">
                                      {content.lessonContents[lesson.id].name}
                                    </span>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => removeLessonContent(lesson.id)}
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Trash2 size={16} />
                                  </Button>
                                </div>
                              ) : uploadProgress[lesson.id] !== undefined ? (
                                <div className="space-y-2">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-4 h-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                    <span className="text-sm">Uploading...</span>
                                  </div>
                                  <Progress value={uploadProgress[lesson.id]} />
                                </div>
                              ) : (
                                <div className="text-center py-4">
                                  <Input
                                    type="file"
                                    accept="video/*"
                                    onChange={(e) => handleLessonContentUpload(lesson.id, e.target.files)}
                                    className="hidden"
                                    id={`lesson-${lesson.id}-upload`}
                                  />
                                  <Button asChild variant="outline" size="sm">
                                    <label htmlFor={`lesson-${lesson.id}-upload`} className="cursor-pointer">
                                      <UploadCloud size={16} className="mr-2" />
                                      Upload Video
                                    </label>
                                  </Button>
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </FormSection>
          )}
        </div>

        {/* Sidebar - Upload Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <FormSection
              title="Upload Summary"
              icon={<UploadCloud size={18} />}
              className="bg-muted/50"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="bg-background rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-foreground">
                      {content.promoVideo ? 1 : 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Promo Video</div>
                  </div>
                  
                  <div className="bg-background rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-foreground">
                      {content.resources.length}
                    </div>
                    <div className="text-xs text-muted-foreground">Resources</div>
                  </div>
                  
                  <div className="bg-background rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-foreground">
                      {Object.keys(content.lessonContents).length}/{videoLessons.length}
                    </div>
                    <div className="text-xs text-muted-foreground">Lesson Videos</div>
                  </div>
                </div>

                {videoLessons.length > 0 && (
                  <div className="mt-6">
                    <div className="bg-background rounded-lg p-3">
                      <div className="text-sm font-medium mb-2">Upload Progress</div>
                      <Progress 
                        value={(Object.keys(content.lessonContents).length / videoLessons.length) * 100}
                        className="h-2"
                      />
                      <div className="text-xs text-muted-foreground mt-1">
                        {Object.keys(content.lessonContents).length} of {videoLessons.length} videos uploaded
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </FormSection>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentUploadStep;
