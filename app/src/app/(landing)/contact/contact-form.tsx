import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MailIcon, MessageIcon, UserIcon } from '@/icons/contact-icons';
import type { FC } from 'react';

const ContactForm: FC = () => {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40 md:p-8">
      <div className="relative z-10">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MessageIcon className="h-5 w-5" />
          </div>
          <h2 className="font-semibold text-2xl">Send us a message</h2>
        </div>

        <form className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="first-name" className="text-muted-foreground">
                First name
              </Label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <UserIcon className="h-4 w-4 text-muted-foreground" />
                </div>
                <Input id="first-name" placeholder="John" className="pl-10" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="last-name" className="text-muted-foreground">
                Last name
              </Label>
              <Input id="last-name" placeholder="Doe" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-muted-foreground">
              Email
            </Label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <MailIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input
                id="email"
                placeholder="john.doe@example.com"
                type="email"
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-muted-foreground">
              Message
            </Label>
            <Textarea
              className="min-h-[150px] resize-none"
              id="message"
              placeholder="Please provide as much detail as possible..."
            />
          </div>

          <Button className="w-full" type="submit">
            Send Message
          </Button>
        </form>
      </div>
      <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
      <div className="-bottom-12 -left-12 absolute h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110" />
    </div>
  );
};

export default ContactForm;
