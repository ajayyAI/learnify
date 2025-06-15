interface FAQItem {
  value: string;
  question: string;
  answer: string;
}

export const faqData: FAQItem[] = [
  {
    value: 'enroll',
    question: 'How do I enroll in a course?',
    answer:
      "Browse our course catalog, select a course, and click the 'Enroll' button. Follow the prompts to complete your registration and payment.",
  },
  {
    value: 'prerequisites',
    question: 'Are there any prerequisites for courses?',
    answer:
      'Prerequisites vary by course. Check the course description for specific requirements before enrolling.',
  },
  {
    value: 'payment',
    question: 'What payment methods do you accept?',
    answer:
      'We accept all major credit cards, PayPal, and bank transfers for course payments.',
  },
  {
    value: 'refund',
    question: "Can I get a refund if I'm not satisfied?",
    answer:
      "Yes, we offer a 30-day money-back guarantee if you're not completely satisfied with your course.",
  },
];
