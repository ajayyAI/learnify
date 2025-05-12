import BackdropGradient from '@/components/global/backdrop-gradient';
import GradientText from '@/components/global/gradient-text';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Card } from '@learnify/design-system/components/ui/card';
import { Separator } from '@learnify/design-system/components/ui/separator';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';

export const metadata: Metadata = createMetadata({
  title: 'About Us',
  description:
    'Learn about learnify and our mission to provide AI-powered learning',
  openGraph: {
    images: [
      {
        url: '/og-image-1.png',
        width: 1200,
        height: 630,
        alt: 'About learnify',
      },
    ],
  },
});

const AboutPage = () => {
  return (
    <>
      <BackdropGradient
        container="fixed inset-0 overflow-hidden -z-10"
        className="mt-10 ml-10 h-[420px] w-[420px] opacity-30"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-16 flex flex-col items-center">
          <GradientText
            className="mb-6 font-semibold text-5xl leading-none md:text-7xl lg:text-[90px]"
            element="H1"
          >
            About Learnify
          </GradientText>
          <p className="mt-4 max-w-3xl text-center text-lg text-muted-foreground">
            Empowering learners with high-quality courses and a supportive
            community
          </p>
        </div>

        <Tabs defaultValue="mission" className="w-full">
          <TabsList className="mb-8 grid w-full grid-cols-3">
            <TabsTrigger value="mission">Our Mission</TabsTrigger>
            <TabsTrigger value="team">Our Team</TabsTrigger>
            <TabsTrigger value="values">Our Values</TabsTrigger>
          </TabsList>

          <TabsContent value="mission" className="space-y-8">
            <Card className="border-muted bg-card/50 p-6 backdrop-blur-sm md:p-8">
              <h2 className="mb-4 font-semibold text-2xl md:text-3xl">
                Our Mission
              </h2>
              <p className="mb-6 text-muted-foreground">
                At Learnify, we believe that education should be accessible,
                engaging, and effective. Our mission is to create a platform
                where learners can develop practical skills through high-quality
                courses designed by industry experts.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="flex flex-col items-center p-4 text-center">
                  <div className="mb-4 rounded-full bg-primary/10 p-4">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-8 w-8 text-primary"
                    >
                      <title>Expert-Led Courses</title>
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                  </div>
                  <h3 className="mb-2 font-medium text-xl">
                    Expert-Led Courses
                  </h3>
                  <p className="text-muted-foreground">
                    Courses created by industry professionals with real-world
                    experience
                  </p>
                </div>
                <div className="flex flex-col items-center p-4 text-center">
                  <div className="mb-4 rounded-full bg-primary/10 p-4">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-8 w-8 text-primary"
                    >
                      <title>Community Learning</title>
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  </div>
                  <h3 className="mb-2 font-medium text-xl">
                    Community Learning
                  </h3>
                  <p className="text-muted-foreground">
                    Connect with peers and mentors in a supportive learning
                    environment
                  </p>
                </div>
                <div className="flex flex-col items-center p-4 text-center">
                  <div className="mb-4 rounded-full bg-primary/10 p-4">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-8 w-8 text-primary"
                    >
                      <title>Practical Skills</title>
                      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                    </svg>
                  </div>
                  <h3 className="mb-2 font-medium text-xl">Practical Skills</h3>
                  <p className="text-muted-foreground">
                    Focus on applicable knowledge that translates directly to
                    career growth
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="team" className="space-y-8">
            <Card className="border-muted bg-card/50 p-6 backdrop-blur-sm md:p-8">
              <h2 className="mb-4 font-semibold text-2xl md:text-3xl">
                Meet Our Team
              </h2>
              <p className="mb-6 text-muted-foreground">
                Our team consists of passionate educators, industry experts, and
                technology enthusiasts dedicated to creating the best learning
                experience possible.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    name: 'Sarah Johnson',
                    role: 'Founder & CEO',
                    bio: 'Former tech executive with a passion for education and accessibility',
                    avatar: 'SJ',
                  },
                  {
                    name: 'Michael Chen',
                    role: 'Head of Curriculum',
                    bio: 'PhD in Education with 15+ years experience in course development',
                    avatar: 'MC',
                  },
                  {
                    name: 'Priya Patel',
                    role: 'Lead Developer',
                    bio: 'Full-stack engineer focused on creating intuitive learning experiences',
                    avatar: 'PP',
                  },
                ].map((member, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center rounded-lg border border-border bg-background p-6 text-center"
                  >
                    <Avatar className="mb-4 h-24 w-24">
                      <AvatarImage src="" alt={member.name} />
                      <AvatarFallback className="bg-primary/20 text-primary text-xl">
                        {member.avatar}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="font-medium text-xl">{member.name}</h3>
                    <Badge variant="secondary" className="mt-1 mb-3">
                      {member.role}
                    </Badge>
                    <p className="text-muted-foreground">{member.bio}</p>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="values" className="space-y-8">
            <Card className="border-muted bg-card/50 p-6 backdrop-blur-sm md:p-8">
              <h2 className="mb-4 font-semibold text-2xl md:text-3xl">
                Our Core Values
              </h2>
              <p className="mb-6 text-muted-foreground">
                These principles guide everything we do at Learnify, from
                course development to community engagement.
              </p>
              <div className="mt-8 space-y-6">
                {[
                  {
                    value: 'Excellence',
                    description:
                      'We strive for the highest quality in our courses, platform, and support.',
                  },
                  {
                    value: 'Accessibility',
                    description:
                      'We believe education should be available to everyone, regardless of background or circumstances.',
                  },
                  {
                    value: 'Innovation',
                    description:
                      'We continuously explore new teaching methods and technologies to enhance learning.',
                  },
                  {
                    value: 'Community',
                    description:
                      'We foster a supportive environment where learners can connect, collaborate, and grow together.',
                  },
                ].map((item, index) => (
                  <div
                    key={index}
                    className="border-primary border-l-4 bg-primary/5 p-4"
                  >
                    <h3 className="mb-2 font-medium text-xl">{item.value}</h3>
                    <p className="text-muted-foreground">{item.description}</p>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        <Separator className="my-16" />

        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className="mb-4 font-semibold text-2xl md:text-3xl">
              Our Story
            </h2>
            <p className="mb-4 text-muted-foreground">
              Learnify began in 2023 with a simple idea: create a learning
              platform that combines high-quality content with an engaging
              community experience.
            </p>
            <p className="mb-4 text-muted-foreground">
              What started as a small collection of courses has grown into a
              comprehensive platform serving thousands of learners worldwide.
              Our focus on practical skills and industry-relevant content has
              helped countless students advance their careers and pursue their
              passions.
            </p>
            <p className="text-muted-foreground">
              Today, we continue to expand our course offerings while
              maintaining our commitment to excellence, accessibility, and
              community.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 p-8">
            <h3 className="mb-4 font-medium text-xl">
              Learnify By The Numbers
            </h3>
            <div className="grid grid-cols-2 gap-6">
              <div className="p-4 text-center">
                <p className="font-bold text-4xl text-primary">50+</p>
                <p className="mt-2 text-muted-foreground text-sm">
                  Expert Instructors
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="font-bold text-4xl text-primary">100+</p>
                <p className="mt-2 text-muted-foreground text-sm">
                  Courses Available
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="font-bold text-4xl text-primary">10k+</p>
                <p className="mt-2 text-muted-foreground text-sm">
                  Active Students
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="font-bold text-4xl text-primary">95%</p>
                <p className="mt-2 text-muted-foreground text-sm">
                  Satisfaction Rate
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AboutPage;
