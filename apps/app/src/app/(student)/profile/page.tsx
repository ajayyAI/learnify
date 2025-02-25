import ProfileEditForm from '@/components/forms/profile';

const ProfileEditPage = () => {
  return (
    <div className="container mx-auto p-4 sm:p-8">
      <div className="mb-6 lg:px-64">
        <h1 className="mb-6 font-bold text-3xl text-themeTextWhite">
          Edit Profile
        </h1>
        <ProfileEditForm />
      </div>
    </div>
  );
};

export default ProfileEditPage;
