import { Card } from '@learnify/design-system/components/ui/card';
import { Star } from 'lucide-react';
import Image from 'next/image';

export const Testimonials = () => {
  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'Software Developer',
      company: 'Tech Corp',
      image: '/testimonials/michael.jpg',
      content:
        'The courses on Learnify helped me transition from a junior to a senior developer role. The hands-on projects and mentor support made all the difference.',
    },
    {
      name: 'Michael Chen',
      role: 'Data Scientist',
      company: 'Data Analytics Inc',
      image: '/testimonials/michael.jpg',
      content:
        'I completed the Data Science track and landed my dream job. The curriculum is current and the instructors are top-notch professionals in their fields.',
    },
    {
      name: 'Emily Rodriguez',
      role: 'UX Designer',
      company: 'Creative Studio',
      image: '/testimonials/michael.jpg',
      content:
        'The UX/UI design courses provided practical knowledge that I use daily in my work. The community support was invaluable during my learning journey.',
    },
  ];

  return (
    <section className="w-full bg-background/50 py-12 md:py-24 lg:py-32">
      <div className="container px-4 md:px-6">
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <div className="space-y-2">
            <h2 className="font-bold text-3xl tracking-tighter sm:text-5xl">
              What Our Students Say
            </h2>
            <p className="max-w-[900px] text-gray-400 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Hear from our successful students who have transformed their
              careers through our platform
            </p>
          </div>
        </div>
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 pt-12 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <Card
              key={testimonial.name}
              className="flex flex-col items-start space-y-3 p-6"
            >
              <div className="flex items-center space-x-2">
                {[...new Array(5)].map((_, i) => (
                  <Star
                    // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
                    key={i}
                    className="h-5 w-5 fill-orange-500 text-orange-500"
                  />
                ))}
              </div>
              <p className="text-gray-400">{testimonial.content}</p>
              <div className="flex items-center space-x-4">
                <Image
                  src={testimonial.image}
                  alt={testimonial.name}
                  width={40}
                  height={40}
                  className="rounded-full"
                />
                <div>
                  <h3 className="font-semibold">{testimonial.name}</h3>
                  <p className="text-gray-400 text-sm">
                    {testimonial.role} at {testimonial.company}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
