import type { ProfileFormData } from '@/components/forms/profile';
import { useState } from 'react';

export interface Profile {
  firstName: string;
  lastName: string;
  headline?: string;
  bio?: string;
  image?: string;
}

const uploadImageToS3 = async (file: File): Promise<string> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(`https://s3-bucket-url.com/${file.name}`);
    }, 1000);
  });
};

export const useProfile = () => {
  const [profile, setProfile] = useState<Profile>({
    firstName: 'John',
    lastName: 'Doe',
    headline: 'Software Developer',
    bio: '<p>This is my bio</p>',
    image: 'https://dummyimage.com/300',
  });
  const [isPending, setIsPending] = useState(false);

  const updateProfile = async (data: ProfileFormData) => {
    setIsPending(true);
    try {
      let imageUrl = profile.image;
      if (data.image && data.image.length > 0) {
        const file = data.image[0];
        imageUrl = await uploadImageToS3(file);
      }
      setTimeout(() => {
        setProfile({
          firstName: data.firstName,
          lastName: data.lastName,
          headline: data.headline,
          bio: data.bio,
          image: imageUrl,
        });
        setIsPending(false);
      }, 1000);
    } catch (_error) {
      setIsPending(false);
    }
  };

  return { profile, updateProfile, isPending };
};
