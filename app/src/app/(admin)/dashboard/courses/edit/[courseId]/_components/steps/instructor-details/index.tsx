'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useCourseFormStore, type InstructorDetails } from '../../../store/course-form-store';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Users, Plus, X, UserCheck, ExternalLink, Award } from 'lucide-react';

import FormSection from '../../forms/form-section';

// Validation schema
const instructorSchema = z.object({
  primaryInstructor: z.string().min(1, 'Primary instructor is required'),
  collaborators: z.array(z.string()),
  instructorBio: z.string().min(50, 'Bio must be at least 50 characters'),
  credentials: z.array(z.string()),
  socialLinks: z.record(z.string().url().optional()),
});

const InstructorStep: React.FC = () => {
  const { 
    instructor, 
    updateInstructor,
    setStepValid,
    setStepCompleted 
  } = useCourseFormStore();

  const [newCredential, setNewCredential] = useState('');
  const [newCollaborator, setNewCollaborator] = useState('');
  const [socialPlatform, setSocialPlatform] = useState('');
  const [socialUrl, setSocialUrl] = useState('');

  const {
    register,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<InstructorDetails>({
    resolver: zodResolver(instructorSchema),
    mode: 'onChange',
    defaultValues: instructor,
  });

  const watchedValues = watch();

  // Update store when form values change
  useEffect(() => {
    updateInstructor(watchedValues);
  }, [watchedValues, updateInstructor]);

  // Update step validation status
  useEffect(() => {
    setStepValid(5, isValid);
    if (isValid) {
      setStepCompleted(5, true);
    }
  }, [isValid, setStepValid, setStepCompleted]);

  const addCredential = () => {
    if (newCredential.trim()) {
      const currentCredentials = watchedValues.credentials || [];
      setValue('credentials', [...currentCredentials, newCredential.trim()]);
      setNewCredential('');
    }
  };

  const removeCredential = (index: number) => {
    const currentCredentials = watchedValues.credentials || [];
    setValue('credentials', currentCredentials.filter((_, i) => i !== index));
  };

  const addCollaborator = () => {
    if (newCollaborator.trim()) {
      const currentCollaborators = watchedValues.collaborators || [];
      setValue('collaborators', [...currentCollaborators, newCollaborator.trim()]);
      setNewCollaborator('');
    }
  };

  const removeCollaborator = (index: number) => {
    const currentCollaborators = watchedValues.collaborators || [];
    setValue('collaborators', currentCollaborators.filter((_, i) => i !== index));
  };

  const addSocialLink = () => {
    if (socialPlatform.trim() && socialUrl.trim()) {
      const currentLinks = watchedValues.socialLinks || {};
      setValue('socialLinks', {
        ...currentLinks,
        [socialPlatform.trim()]: socialUrl.trim()
      });
      setSocialPlatform('');
      setSocialUrl('');
    }
  };

  const removeSocialLink = (platform: string) => {
    const currentLinks = watchedValues.socialLinks || {};
    const { [platform]: removed, ...rest } = currentLinks;
    setValue('socialLinks', rest);
  };

  const socialPlatforms = [
    { value: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/yourprofile' },
    { value: 'twitter', label: 'Twitter', placeholder: 'https://twitter.com/yourusername' },
    { value: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/c/yourchannel' },
    { value: 'website', label: 'Website', placeholder: 'https://yourwebsite.com' },
    { value: 'github', label: 'GitHub', placeholder: 'https://github.com/yourusername' },
  ];

  const handleKeyPress = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Primary Instructor */}
          <FormSection
            title="Primary Instructor"
            description="Main instructor information and bio"
            icon={<UserCheck size={20} />}
          >
            <div className="space-y-6">
              <div>
                <Label htmlFor="primaryInstructor">Instructor Name *</Label>
                <Input
                  id="primaryInstructor"
                  {...register('primaryInstructor')}
                  placeholder="John Doe"
                />
                {errors.primaryInstructor && (
                  <p className="text-destructive text-sm mt-1">{errors.primaryInstructor.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="instructorBio">Instructor Bio *</Label>
                <Textarea
                  id="instructorBio"
                  {...register('instructorBio')}
                  placeholder="Tell students about your background, experience, and expertise. This helps build trust and credibility."
                  rows={5}
                  className="resize-none"
                />
                {errors.instructorBio && (
                  <p className="text-destructive text-sm mt-1">{errors.instructorBio.message}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {watchedValues.instructorBio?.length || 0} characters (minimum 50)
                </p>
              </div>
            </div>
          </FormSection>

          {/* Credentials */}
          <FormSection
            title="Credentials & Qualifications"
            description="Add your professional credentials, certifications, and qualifications"
            icon={<Award size={20} />}
          >
            <div className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  value={newCredential}
                  onChange={(e) => setNewCredential(e.target.value)}
                  placeholder="e.g., PhD in Computer Science, AWS Certified Developer"
                  onKeyDown={(e) => handleKeyPress(e, addCredential)}
                  className="flex-1"
                />
                <Button type="button" onClick={addCredential}>
                  <Plus size={16} className="mr-2" />
                  Add
                </Button>
              </div>

              {watchedValues.credentials && watchedValues.credentials.length > 0 && (
                <div className="space-y-2">
                  {watchedValues.credentials.map((credential, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <span className="text-sm">{credential}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCredential(index)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <X size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </FormSection>

          {/* Collaborators */}
          <FormSection
            title="Collaborators"
            description="Add co-instructors or teaching assistants"
            icon={<Users size={20} />}
          >
            <div className="space-y-4">
              <div className="flex space-x-2">
                <Input
                  value={newCollaborator}
                  onChange={(e) => setNewCollaborator(e.target.value)}
                  placeholder="e.g., Jane Smith (Co-instructor), Mike Johnson (TA)"
                  onKeyDown={(e) => handleKeyPress(e, addCollaborator)}
                  className="flex-1"
                />
                <Button type="button" onClick={addCollaborator}>
                  <Plus size={16} className="mr-2" />
                  Add
                </Button>
              </div>

              {watchedValues.collaborators && watchedValues.collaborators.length > 0 && (
                <div className="space-y-2">
                  {watchedValues.collaborators.map((collaborator, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <span className="text-sm">{collaborator}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCollaborator(index)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <X size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </FormSection>

          {/* Social Links */}
          <FormSection
            title="Social Links"
            description="Add links to your professional profiles and websites"
            icon={<ExternalLink size={20} />}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <select
                  value={socialPlatform}
                  onChange={(e) => setSocialPlatform(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">Select platform</option>
                  {socialPlatforms.map(platform => (
                    <option key={platform.value} value={platform.value}>
                      {platform.label}
                    </option>
                  ))}
                </select>
                
                <Input
                  value={socialUrl}
                  onChange={(e) => setSocialUrl(e.target.value)}
                  placeholder={socialPlatforms.find(p => p.value === socialPlatform)?.placeholder || 'Enter URL'}
                  onKeyDown={(e) => handleKeyPress(e, addSocialLink)}
                  className="md:col-span-2"
                />
                
                <Button 
                  type="button" 
                  onClick={addSocialLink}
                  className="md:col-start-3"
                >
                  <Plus size={16} className="mr-2" />
                  Add Link
                </Button>
              </div>

              {watchedValues.socialLinks && Object.keys(watchedValues.socialLinks).length > 0 && (
                <div className="space-y-2">
                  {Object.entries(watchedValues.socialLinks).map(([platform, url]) => (
                    <div key={platform} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Badge variant="outline" className="capitalize">
                          {platform}
                        </Badge>
                        <a 
                          href={url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline truncate max-w-xs"
                        >
                          {url}
                        </a>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSocialLink(platform)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <X size={16} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </FormSection>
        </div>

        {/* Sidebar - Instructor Preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <FormSection
              title="Instructor Preview"
              icon={<UserCheck size={18} />}
              className="bg-muted/50"
            >
              <div className="bg-background rounded-lg border p-4">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
                    <UserCheck size={32} className="text-primary-foreground" />
                  </div>
                  <h3 className="font-semibold text-lg">
                    {watchedValues.primaryInstructor || 'Instructor Name'}
                  </h3>
                </div>

                {watchedValues.instructorBio && (
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground line-clamp-4">
                      {watchedValues.instructorBio}
                    </p>
                  </div>
                )}

                {watchedValues.credentials && watchedValues.credentials.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium text-sm mb-2">Credentials</h4>
                    <div className="space-y-1">
                      {watchedValues.credentials.slice(0, 3).map((credential, index) => (
                        <div key={index} className="text-xs bg-muted p-2 rounded">
                          {credential}
                        </div>
                      ))}
                      {watchedValues.credentials.length > 3 && (
                        <div className="text-xs text-muted-foreground">
                          +{watchedValues.credentials.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {watchedValues.collaborators && watchedValues.collaborators.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium text-sm mb-2">Collaborators</h4>
                    <div className="space-y-1">
                      {watchedValues.collaborators.slice(0, 2).map((collaborator, index) => (
                        <div key={index} className="text-xs text-muted-foreground">
                          {collaborator}
                        </div>
                      ))}
                      {watchedValues.collaborators.length > 2 && (
                        <div className="text-xs text-muted-foreground">
                          +{watchedValues.collaborators.length - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {watchedValues.socialLinks && Object.keys(watchedValues.socialLinks).length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">Connect</h4>
                    <div className="flex flex-wrap gap-2">
                      {Object.keys(watchedValues.socialLinks).slice(0, 4).map((platform) => (
                        <Badge key={platform} variant="outline" className="text-xs capitalize">
                          {platform}
                        </Badge>
                      ))}
                      {Object.keys(watchedValues.socialLinks).length > 4 && (
                        <Badge variant="outline" className="text-xs">
                          +{Object.keys(watchedValues.socialLinks).length - 4}
                        </Badge>
                      )}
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

export default InstructorStep;
