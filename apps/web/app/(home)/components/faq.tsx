import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@learnify/design-system/components/ui/accordion';

export const FAQ = () => {
  const faqs = [
    {
      question: 'How do the courses work?',
      answer:
        'Our courses are self-paced and include video lectures, hands-on projects, quizzes, and assignments. Youll have lifetime access to all course materials and can learn at your own pace.',
    },
    {
      question: 'Do I get a certificate upon completion?',
      answer:
        'Yes! Upon completing a course, youll receive a verified certificate that you can share on LinkedIn or with potential employers.',
    },
    {
      question: 'What kind of support is available?',
      answer:
        'We offer 24/7 support through our community forums, live mentoring sessions, and dedicated teaching assistants who can help you with technical questions.',
    },
    {
      question: 'Can I switch between different courses?',
      answer:
        'Absolutely! Our subscription model gives you access to our entire course library, allowing you to switch between courses or take multiple courses simultaneously.',
    },
    {
      question: 'Are there any prerequisites for the courses?',
      answer:
        'Prerequisites vary by course. Each course page clearly lists any required background knowledge. We also offer beginner-friendly courses with no prerequisites.',
    },
  ];

  return (
    <section className="w-full bg-background py-12 md:py-24 lg:py-32">
      <div className="container px-4 md:px-6">
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <div className="space-y-2">
            <h2 className="font-bold text-3xl tracking-tighter sm:text-5xl">
              Frequently Asked Questions
            </h2>
            <p className="max-w-[900px] text-gray-400 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Everything you need to know about our platform and courses
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-3xl space-y-4 pt-12">
          <Accordion type="single" collapsible>
            {faqs.map((faq, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-gray-400">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};
